// What the screens share. The work in progress lives in memory; what is remembered between visits is in memory.ts.
import { computed, markRaw, reactive, ref, watch } from 'vue';
import catalogFile from '../catalog.json';
import { sentWith } from './engine/checks';
import { readDocx } from './engine/docxfile';
import { planFill, SIGNING_LINE } from './engine/fill';
import { findBlanks } from './engine/find';
import { dateLong, moneyFigures, writeForm } from './engine/formats';
import { hiddenContent } from './engine/hidden';
import type { Blank, BlankKind, CatalogField, Place, RawDoc, Values } from './engine/types';
import * as memory from './memory';
import { markBlanks, marked, setWhenReady, writeBlank, writerProblem, writeTitle } from './writer';

export interface Uploaded {
  name: string;
  /** The file as uploaded; SuperDoc opens it later. */
  bytes: Uint8Array;
  /** The same file read as text pieces, for finding the blanks and for the final proof. */
  raw: RawDoc;
}

export const catalog = catalogFile.merge_fields as unknown as CatalogField[];

const fresh = () => ({
  /** 0 Your contracts, 1 What changes, 2 New contract, 3 Check and send. */
  step: 0,
  /** The furthest step reached, so Renee can go back and forward without losing her place. */
  reached: 0,
  files: [] as Uploaded[],
  /** Plain-words notes about files that were left out. */
  notes: [] as string[],
  /** What Renee changed on the "What changes" step: a clearer name, or a different kind. By blank id. */
  edits: {} as Record<string, { label?: string; kind?: BlankKind }>,
  /** When this standard contract was last set up and saved in this browser ("" when it is new here). */
  remembered: '',
  /** The blank being looked at, where it was picked, and a counter so picking the same one again still counts. */
  selected: null as string | null,
  selectedFrom: 'panel' as 'panel' | 'doc',
  picks: 0,
  /** Legal's review of the standard wording. Faked: no email is sent and nobody reviews anything. */
  review: null as { email: string; askedOn: string } | null,
  approval: null as { by: string; on: string } | null,
  /** True once a new contract is being written: the old contract's values are out of the document. */
  started: false,
  /** What Renee entered for the new contract, by blank id, in canonical form ("2026-07-13", "638000.00", "5"). */
  values: {} as Values,
  /** Where the contract is sent for signature. Not part of the contract itself. */
  signerEmail: '',
  /** When this contract was begun: the first upload, or "Start another contract". */
  clockStart: 0,
  /** How many contracts were sent in this session. */
  sent: 0,
  signedOut: false,
});
export const state = reactive(fresh());

/** Who gets a copy of the summary with every contract sent. Faked: what the account's settings would hold. */
export const REVIEWER = 'Marcus Hale, Project Manager';

export function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** What was found in the uploaded contracts. One contract is enough; more are also compared with each other. */
export const result = computed(() => (state.files.length ? findBlanks(state.files.map((f) => f.raw), catalog) : null));

/** The blanks as Renee left them: the engine's proposal with her renames and reclassifications applied. */
export const blanks = computed<Blank[]>(() =>
  (result.value?.ok ? result.value.blanks : []).map((b) => {
    const edit = state.edits[b.id];
    return { ...b, label: edit?.label ?? b.label, kind: edit?.kind ?? b.kind };
  }),
);

export function select(id: string | null, from: 'panel' | 'doc' = 'panel') {
  state.selected = id;
  state.selectedFrom = from;
  state.picks++;
}

export function rename(id: string, label: string) {
  state.edits[id] = { ...state.edits[id], label: label.trim() || undefined };
  sync(id);
}
/** Changing what a blank is changes the standard, so legal's approval no longer covers it. */
export function setKind(id: string, kind: BlankKind) {
  state.edits[id] = { ...state.edits[id], kind };
  state.approval = null;
  sync(id);
}
/** Back to what we proposed: every rename and every change of kind is dropped. */
export function resetEdits() {
  const changed = Object.keys(state.edits);
  state.edits = {};
  state.approval = null;
  changed.forEach(sync);
}

/** Where a blank is listed. Terms, signing dates and fixed text have their own group; the rest go by what they describe. */
export const GROUPS = ['The subcontractor', 'The project', 'The work, money and dates', 'To decide every time', 'Dated by hand at signing', 'Always the same'] as const;
export function groupOf(blank: Blank): (typeof GROUPS)[number] {
  if (blank.kind === 'term') return GROUPS[3];
  if (blank.kind === 'signing') return GROUPS[4];
  if (blank.kind === 'fixed') return GROUPS[5];
  const code = blank.catalogCode ?? '';
  if (code.startsWith('selling_company_')) return GROUPS[0];
  if (/^project_(name|number|location_address|owner_name)$/.test(code)) return GROUPS[1];
  return GROUPS[2];
}

// ---- Remembered in this browser: how this standard was set up, and the last contracts used -----------

/** The contract on screen and being written is always the first one uploaded. */
const START = 0;

/**
 * A fingerprint of the wording around the blanks. Every contract made from one standard has the same wording
 * there, so whichever of them Renee brings next time, her setup is found again.
 */
function fingerprint(found: Blank[], raw: RawDoc, doc: number): string {
  const places = found.flatMap((b) => b.places);
  let hash = 5381;
  for (const part of raw.parts)
    part.paragraphs.forEach((paragraph, k) => {
      let text = paragraph.text;
      const cuts = places.filter((p) => p.part === part.path && p.paragraph === k).map((p) => p.ranges[doc]);
      for (const cut of cuts.sort((a, b) => b.start - a.start)) text = `${text.slice(0, cut.start)}▢${text.slice(cut.end)}`;
      for (const char of text) hash = (hash * 33 + char.codePointAt(0)!) >>> 0;
    });
  return hash.toString(36);
}
const standardKey = computed(() => (result.value?.ok ? fingerprint(result.value.blanks, state.files[START].raw, START) : ''));
const memoryKey = (blank: Blank) => blank.catalogCode ?? blank.label;

watch(standardKey, (key) => {
  const saved = key ? memory.loadStandard(key) : null;
  const found = result.value?.blanks ?? [];
  state.edits = Object.fromEntries(found.filter((b) => saved?.edits[memoryKey(b)]).map((b) => [b.id, saved!.edits[memoryKey(b)]]));
  state.review = saved?.review ?? null;
  state.approval = saved?.approval ?? null;
  state.remembered = saved?.savedOn ?? '';
});

/** Renee confirmed what changes: this is her standard contract from now on, and it is remembered. */
export function saveStandard() {
  if (!standardKey.value) return;
  const found = result.value!.blanks;
  state.remembered = dateLong(todayIso());
  memory.saveStandard(standardKey.value, {
    savedOn: state.remembered,
    edits: Object.fromEntries(found.filter((b) => state.edits[b.id]).map((b) => [memoryKey(b), state.edits[b.id]])),
    review: state.review,
    approval: state.approval,
  });
}

/** Faked: records who was asked and when. No email leaves this computer. */
export function askLegal(email: string) {
  state.review = { email: email.trim(), askedOn: dateLong(todayIso()) };
  state.approval = null;
  if (state.remembered) saveStandard();
}
/** Faked: stands in for legal answering the invitation. */
export function approve() {
  state.approval = { by: state.review?.email ?? 'legal', on: dateLong(todayIso()) };
  if (state.remembered) saveStandard();
}

/** The contracts used most recently: what they are and when, the file itself stays in storage until it is added. */
export const recent = ref<{ name: string; usedOn: number; about: string }[]>([]);
export async function refreshRecent() {
  recent.value = (await memory.recentFiles()).map(({ name, usedOn, about }) => ({ name, usedOn, about }));
}
export async function addRecent(name: string) {
  const file = (await memory.recentFiles()).find((f) => f.name === name);
  if (file) await addFiles([new File([file.bytes as BlobPart], file.name)]);
}
/** "Palmetto Drywall & Framing Co. · Lakewood Elementary School Addition", read from the contract itself. */
function aboutOf(raw: RawDoc): string {
  const found = findBlanks([raw], catalog);
  const value = (code: string) => (found.ok ? found.blanks.find((b) => b.catalogCode === code)?.values[0] : '') ?? '';
  return [value('selling_company_name'), value('project_name')].filter(Boolean).join(' · ');
}

/**
 * Pretend, for the demo: Renee has been here before. With nothing remembered in this browser, the three sample
 * contracts are put in the history with made-up dates, and the standard they share is saved as already set up.
 * In a real product this history would come from her account.
 */
const samples = import.meta.glob('../docs/*.docx', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
const DAYS_AGO: Record<string, number> = { palmetto: 2, gulfstream: 9, summit: 23 };
async function seedHistory() {
  if ((await memory.recentFiles()).length) return refreshRecent();
  const day = 24 * 60 * 60 * 1000;
  let first: { raw: RawDoc; on: number } | null = null;
  for (const [path, url] of Object.entries(samples)) {
    const name = path.split('/').pop()!;
    const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
    const raw = readDocx(name, bytes);
    const on = Date.now() - (Object.entries(DAYS_AGO).find(([key]) => name.includes(key))?.[1] ?? 30) * day;
    await memory.rememberFile(name, bytes, aboutOf(raw), on);
    if (!first || on < first.on) first = { raw, on };
  }
  const found = first && findBlanks([first.raw], catalog);
  if (found?.ok) memory.saveStandard(fingerprint(found.blanks, first!.raw, 0), { savedOn: dateLong(new Date(first!.on).toISOString().slice(0, 10)), edits: {}, review: null, approval: null });
  await refreshRecent();
}
seedHistory();

/** The subcontractors of the contracts sent from this browser, newest first: their details by catalog code. */
const sentParties = ref(memory.loadParties());
const ofSubcontractor = (b: Blank) => b.kind === 'blank' && groupOf(b) === GROUPS[0];
/** Subcontractors seen before, each as answers by blank id: those sent from here first, then the uploaded contracts. */
const parties = computed<Values[]>(() => {
  const subs = blanks.value.filter(ofSubcontractor);
  const sent = sentParties.value.map((p) => Object.fromEntries(subs.filter((b) => p[memoryKey(b)]).map((b) => [b.id, p[memoryKey(b)]])));
  return [...sent, ...state.files.map((_, doc) => Object.fromEntries(subs.map((b) => [b.id, b.values[doc]])))];
});
/** Up to three earlier answers for one of the subcontractor's details that fit what is typed so far. */
export function earlier(blank: Blank): { text: string; party: Values }[] {
  if (!ofSubcontractor(blank) || blank.type !== 'text') return [];
  const typed = (state.values[blank.id] ?? '').toLowerCase();
  const fits = new Map<string, Values>();
  for (const party of parties.value) {
    const text = party[blank.id];
    if (text && !fits.has(text) && text.toLowerCase() !== typed && text.toLowerCase().includes(typed)) fits.set(text, party);
  }
  return [...fits].slice(0, 3).map(([text, party]) => ({ text, party }));
}
/** A subcontractor she has used before: all of its details come along. */
export function useParty(party: Values) {
  for (const [id, value] of Object.entries(party)) setValue(id, value);
}
/** The contracts sent from this browser. They count for the next contract number, like the uploaded ones. */
export const sentContracts = ref(memory.loadSent());
const answer = (code: string) => state.values[blanks.value.find((b) => b.catalogCode === code)?.id ?? ''] ?? '';
/** Another contract sent from here that already has the number typed. The same subcontractor is this contract, sent again. */
export const numberSentTo = computed(() => {
  const other = sentWith(sentContracts.value, answer('scope_contract_number'));
  return other && other.to !== answer('selling_company_name') ? other : undefined;
});

/** A contract went out: its number and its subcontractor are remembered for the next one. */
export function rememberSentContract() {
  if (answer('scope_contract_number')) memory.rememberSent({ number: answer('scope_contract_number'), project: answer('project_number'), to: answer('selling_company_name') });
  sentContracts.value = memory.loadSent();
  const subs = blanks.value.filter(ofSubcontractor);
  const name = subs.find((b) => b.catalogCode === 'selling_company_name');
  if (!name) return;
  memory.rememberParty(Object.fromEntries(subs.filter((b) => state.values[b.id]).map((b) => [memoryKey(b), state.values[b.id]])), memoryKey(name));
  sentParties.value = memory.loadParties();
}

/** Faked sign-out. What is real: everything this browser remembered is removed. */
export async function signOut() {
  Object.assign(state, fresh(), { signedOut: true });
  await memory.forgetAll();
  sentParties.value = [];
  sentContracts.value = [];
  await refreshRecent();
}
export function signIn() {
  state.signedOut = false;
  seedHistory(); // pretend: her history comes back with her account
}

// ---- The new contract --------------------------------------------------------------------------------

// As soon as the contract is open on screen, every blank becomes a field in it.
setWhenReady(async () => {
  state.started = false;
  if (result.value?.ok) await markBlanks(result.value.blanks, START);
});

/** What one place of a blank should read in the document right now. */
function textFor(blank: Blank, place: Place): string {
  if (!state.started || blank.kind === 'fixed') return place.texts[START]; // as in the uploaded contract
  if (blank.kind === 'signing') return SIGNING_LINE;
  const value = state.values[blank.id];
  if (value) return writeForm(place.form, value);
  // An empty blank shows its name, never an old value.
  const name = place.form === 'moneyWords' ? `${blank.label} in words` : blank.label;
  return `[${place.form === 'upper' ? name.toUpperCase() : name}]`;
}

/**
 * The file's title with every old value in it replaced by the new one. One pass, longest value first,
 * so the contract number is replaced whole and the project number inside it is not matched on its own.
 */
function titleNow(): string {
  const swaps = new Map(blanks.value.flatMap((b) => b.places.filter((p) => p.form === 'asTyped').map((p) => [p.texts[START], textFor(b, p)] as const)));
  const olds = [...swaps.keys()].sort((a, b) => b.length - a.length).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return state.files[START].raw.title.replace(new RegExp(olds.join('|'), 'g'), (old) => swaps.get(old) ?? old);
}

// Writes go to the document one at a time. Typing fast only ever writes the latest value.
const waiting = new Set<string>();
let writing = false;
let lastDrain: Promise<void> = Promise.resolve();
function sync(id: string) {
  if (!state.started) return;
  waiting.add(id);
  if (!writing) lastDrain = drain();
}
/** Resolves once everything Renee entered is in the document. */
export const settled = () => lastDrain;

/** The uploaded contract the new one is written into, and the plan of every replacement made in it. */
export const startingContract = () => state.files[START];
export const fillPlan = () => planFill({ ...result.value!, blanks: blanks.value }, START, state.values);
async function drain() {
  writing = true;
  try {
    while (waiting.size) {
      const id = waiting.values().next().value as string;
      waiting.delete(id);
      const blank = blanks.value.find((b) => b.id === id);
      if (blank) await writeBlank(blank, (place) => textFor(blank, place));
    }
    await writeTitle(titleNow());
  } catch (e: any) {
    writerProblem.value = `The document could not be updated (${e?.message ?? e}).`;
  } finally {
    writing = false;
  }
}

/** Takes the old contract's values out of the document: every blank shows its name, or what Renee already entered. */
function writeEverything() {
  state.started = true;
  blanks.value.forEach((b) => sync(b.id));
}
/** Everything entered for this contract is taken out again. */
export function clearForm() {
  state.values = {};
  writeEverything();
}
/** The next contract: an empty form and a fresh clock. */
export function startNewContract() {
  state.clockStart = Date.now();
  clearForm();
}
export function setValue(id: string, value: string) {
  if (value.trim()) state.values[id] = value.trim();
  else delete state.values[id];
  sync(id);
}

// Reaching "New contract" starts one, as soon as the blanks are marked in the document.
watch([() => state.step, marked], ([step, ready]) => {
  if (step >= 2 && ready && !state.started) writeEverything();
});

// ---- Uploading -----------------------------------------------------------------------------------------

const allText = (doc: RawDoc) => doc.parts.map((p) => p.paragraphs.map((x) => x.text).join('\n')).join('\n');
/** A contract is a few dozen kilobytes. Anything this large is not one, and is not worth the browser's memory. */
const TOO_LARGE = 10 * 1024 * 1024;

export async function addFiles(files: File[]) {
  state.notes = [];
  for (const file of files) {
    if (!/\.docx$/i.test(file.name)) {
      state.notes.push(`“${file.name}” is not a Word file (.docx), so it was left out.`);
      continue;
    }
    if (file.size > TOO_LARGE) {
      state.notes.push(`“${file.name}” is larger than 10 MB, far more than a contract, so it was left out.`);
      continue;
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const hidden = hiddenContent(bytes);
      if (hidden.length) {
        state.notes.push(
          `“${file.name}” was left out: it has ${hidden.join(', ')}. A contract made from it would carry that along, unseen. In Word, accept or reject all changes and delete all comments (Review tab), save, and add it again.`,
        );
        continue;
      }
      const raw = readDocx(file.name, bytes);
      if (state.files.some((f) => allText(f.raw) === allText(raw))) {
        state.notes.push(`“${file.name}” is already here, so it was not added twice.`);
        continue;
      }
      state.files.push({ name: file.name, bytes, raw: markRaw(raw) });
      state.clockStart ||= Date.now();
      startOver();
      await memory.rememberFile(file.name, bytes, aboutOf(raw));
    } catch {
      state.notes.push(`“${file.name}” could not be opened as a Word contract.`);
    }
  }
  await refreshRecent();
}

export function removeFile(index: number) {
  state.files.splice(index, 1);
  state.notes = [];
  startOver();
}

/** A different set of contracts: the document is opened again, so nothing entered for the old one carries over. */
function startOver() {
  state.values = {};
  state.started = false;
  state.reached = 0;
}

// ---- Words --------------------------------------------------------------------------------------------

/** A value of a blank, as a person would write it. */
export function display(blank: Blank, value: string): string {
  if (blank.type === 'currency') return moneyFigures(Number(value));
  if (blank.type === 'date') return dateLong(value);
  if (blank.type === 'percent') return `${value}%`;
  return value;
}
/** A blank's value in one uploaded contract. */
export const shown = (blank: Blank, doc: number) => display(blank, blank.values[doc]);

/** The value of a catalog fact (for example "project_name") in one uploaded contract. */
export function fact(code: string, doc: number): string {
  const blank = result.value?.blanks.find((b) => b.catalogCode === code);
  return blank ? shown(blank, doc) : '';
}
/** How an uploaded contract is named to Renee: by its subcontractor. */
export const who = (doc: number) => fact('selling_company_name', doc) || state.files[doc]?.name || '';
