// The one writer. Everything that changes the Word file goes through SuperDoc, here and nowhere else.
// SuperDoc's Document API is typed `any` on purpose: its types are very large and we use a handful of calls.
import { ref, shallowRef } from 'vue';
import type { Blank, Place } from './engine/types';

/** The live SuperDoc instance, once the document is open. */
export const superdoc = shallowRef<any>(null);
/** True once every blank is a field in the document. */
export const marked = ref(false);
/** Plain-words problem, if marking the blanks did not go as expected. */
export const writerProblem = ref('');
/** Which place each field in the document stands for, by SuperDoc's id of the field. Filled when the blanks are marked. */
const placeOfField = new Map<string, Place>();

/** What to do once a document is open. The store sets this; it keeps this file free of app state. */
let whenReady: () => Promise<void> = async () => {};
export const setWhenReady = (fn: () => Promise<void>) => (whenReady = fn);

export async function onDocumentReady(sd: any) {
  superdoc.value = sd;
  marked.value = false;
  if (import.meta.env.DEV) (window as any).__sd = sd; // for poking at it from the browser console
  await whenReady();
}

const api = () => superdoc.value.activeEditor.doc;

/** The field's name inside the Word file: the catalog code when there is one. */
export const tagOf = (blank: Blank) => blank.catalogCode ?? `blank_${blank.id}`;

/** How SuperDoc addresses the body, a header or a footer. */
const storyOf = (place: Pick<Place, 'refId'>) =>
  place.refId ? { kind: 'story', storyType: 'headerFooterPart', refId: place.refId } : { kind: 'story', storyType: 'body' };

/** SuperDoc's id of every paragraph of one part, in document order (table cells included), like RawPart.paragraphs. */
async function paragraphIds(place: Pick<Place, 'refId'>): Promise<string[]> {
  const found = await api().find({ select: { type: 'node', nodeType: 'paragraph' }, ...(place.refId ? { in: storyOf(place) } : {}) });
  return found.items.map((item: any) => item.address.nodeId);
}

/**
 * Turns every place of every blank into a Word field (content control) in the open document.
 * The engine found each place as paragraph + character range in the raw file; SuperDoc counts the same way
 * (checked in the first-hour test), so a place is addressed directly, with no text search.
 * Afterwards each field is read back and compared with the text the engine expected there.
 */
export async function markBlanks(blanks: Blank[], docIndex: number) {
  writerProblem.value = '';
  try {
    await editing(() => createFields(blanks, docIndex));
  } catch (e: any) {
    writerProblem.value = `The blanks could not be marked in the document (${e?.message ?? e}).`;
    return;
  }
  // Read every field back: it must hold the text the engine saw at one of the blank's places.
  placeOfField.clear();
  for (const blank of blanks) {
    const unmatched = [...blank.places];
    for (const field of await fieldsOf(blank)) {
      const i = unmatched.findIndex((p) => p.texts[docIndex] === field.text);
      if (i >= 0) placeOfField.set(field.id, unmatched.splice(i, 1)[0]);
      else unmatched.push(blank.places[0]); // a field with unexpected text: counts as a failure below
    }
    if (unmatched.length) {
      writerProblem.value = `“${blank.label}” was not found where expected in the document.`;
      return;
    }
  }
  marked.value = true;
}

/**
 * Writes one blank everywhere it appears. `textFor` says what each place should read
 * (the same value in different written forms: as typed, UPPERCASE, in words...).
 */
export async function writeBlank(blank: Blank, textFor: (place: Place) => string) {
  await editing(async () => {
    for (const field of await fieldsOf(blank)) {
      const place = placeOfField.get(field.id);
      if (!place) throw new Error(`a field of “${blank.label}” is not one we created`);
      const value = textFor(place);
      if (field.text === value) continue; // SuperDoc refuses a write that changes nothing
      mustSucceed(await api().contentControls.text.setValue({ target: field.target, value }));
    }
  });
}

/** The title kept in the file's properties. A copied contract carries the old contract number there. */
export async function writeTitle(title: string) {
  await editing(async () => mustSucceed(await api().documentProperties.update({ properties: { title } })));
}

/** The Word file as it stands. Fields are kept for the standard, or turned back into plain text for a contract to send. */
export async function exportDocx(fields: 'preserve' | 'flatten'): Promise<Uint8Array> {
  const blob: Blob = await superdoc.value.export({ exportType: ['docx'], triggerDownload: false, policies: { contentControls: fields } });
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * The document is read-only on screen: nobody types into a contract here. SuperDoc refuses writes in that
 * mode, so every write of ours opens the document for editing, does its work, and closes it again.
 */
async function editing<T>(work: () => Promise<T>): Promise<T> {
  superdoc.value.setDocumentMode('editing');
  try {
    return await work();
  } finally {
    superdoc.value.setDocumentMode('viewing');
  }
}

/** SuperDoc reports a refused write as a result, not as an error. This turns it into one. */
function mustSucceed(result: any) {
  if (result?.success === false) throw new Error(result.failure?.message ?? 'refused');
  return result;
}

async function createFields(blanks: Blank[], docIndex: number) {
  const ids = new Map<string, string[]>();
  const todo = blanks.flatMap((blank) => blank.places.map((place) => ({ blank, place })));
  // The last place in a paragraph goes first, so the ranges before it are still where the engine saw them.
  todo.sort((a, b) => b.place.ranges[docIndex].start - a.place.ranges[docIndex].start);

  for (const { blank, place } of todo) {
    if (!ids.has(place.part)) ids.set(place.part, await paragraphIds(place));
    const story = storyOf(place);
    const point = (offset: number) => ({ kind: 'text', blockId: ids.get(place.part)![place.paragraph], offset, story });
    const { start, end } = place.ranges[docIndex];
    mustSucceed(
      await api().create.contentControl({
        kind: 'inline',
        controlType: 'text',
        tag: tagOf(blank),
        alias: blank.label,
        at: { kind: 'selection', start: point(start), end: point(end), story },
      }),
    );
  }
}

/** Every field of one blank, wherever it is: body, header or footer (one lookup by tag covers all three). */
export async function fieldsOf(blank: Blank): Promise<{ id: string; target: any; text: string }[]> {
  const found = await api().contentControls.selectByTag({ tag: tagOf(blank) });
  return (found.items ?? []).map((item: any) => ({ id: String(item.id ?? item.target?.nodeId), target: item.target, text: item.text ?? '' }));
}
