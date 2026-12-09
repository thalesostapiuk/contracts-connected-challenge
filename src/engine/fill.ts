// Plans the text replacements for a new contract and, for checking, applies them to a read copy.
// Writing the real .docx is done elsewhere (SuperDoc); nothing here touches a file.
import { writeForm } from './formats';
import type { CompareResult, RawDoc, Values, Write } from './types';

/** What a signing date becomes: a line to fill in by hand. */
export const SIGNING_LINE = '______________';

/** One write per place of every blank, addressed in the contract `docIndex`, each value in its place's form. */
export function planFill(result: CompareResult, docIndex: number, values: Values): Write[] {
  return result.blanks.flatMap((blank) => {
    if (blank.kind === 'fixed') return []; // stays as written in the starting contract
    const value = values[blank.id];
    if (blank.kind !== 'signing' && (value === undefined || value.trim() === '')) throw new Error(`No value given for “${blank.label}”.`);
    return blank.places.map((place) => ({
      blankId: blank.id,
      part: place.part,
      partKind: place.partKind,
      refId: place.refId,
      paragraph: place.paragraph,
      start: place.ranges[docIndex].start,
      end: place.ranges[docIndex].end,
      oldText: place.texts[docIndex],
      newText: blank.kind === 'signing' ? SIGNING_LINE : writeForm(place.form, value),
    }));
  });
}

/**
 * The document the output file is expected to be: each write replaces text inside one piece, so pieces
 * keep their formatting and their count. Writes go from the end of a paragraph backwards, so the
 * offsets still to be used stay valid; offsets and paragraph texts are rebuilt at the end.
 */
export function applyWrites(doc: RawDoc, writes: Write[]): RawDoc {
  const parts = doc.parts.map((part) => {
    const pieces = part.pieces.map((p) => ({ ...p }));
    const mine = writes.filter((w) => w.part === part.path).sort((a, b) => b.paragraph - a.paragraph || b.start - a.start);
    for (const w of mine) {
      const piece = pieces.find((p) => p.paragraph === w.paragraph && p.start <= w.start && w.end <= p.end);
      const at = w.start - (piece?.start ?? 0);
      if (!piece || piece.text.slice(at, at + w.end - w.start) !== w.oldText) throw new Error(`Cannot write “${w.newText}”: “${w.oldText}” is not where it was expected.`);
      piece.text = piece.text.slice(0, at) + w.newText + piece.text.slice(at + w.end - w.start);
    }
    const paragraphs = part.paragraphs.map((p) => ({ ...p, text: '' }));
    for (const piece of pieces) {
      const paragraph = paragraphs[piece.paragraph];
      piece.start = paragraph.text.length;
      paragraph.text += piece.text;
      piece.end = paragraph.text.length;
    }
    return { ...part, paragraphs, pieces };
  });
  return { ...doc, parts };
}
