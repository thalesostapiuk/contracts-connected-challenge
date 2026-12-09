// What a person relies on before a contract goes out. Plain functions over the engine's data, no screen in here.
import { writeForm } from './formats';
import type { Blank, RawDoc, RawPart, Values, Write } from './types';

export interface TermReference {
  /** Which uploaded contract (index in upload order). */
  doc: number;
  /** What that contract says, in canonical form ("5"). */
  value: string;
  /** True when that contract is on the same project as the contract being written. */
  sameProject: boolean;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** What tells projects apart: the project number when the contracts have one, otherwise the project name. */
const projectBlank = (blanks: Blank[]) =>
  blanks.find((b) => b.catalogCode === 'project_number') ?? blanks.find((b) => b.catalogCode === 'project_name');

/**
 * What every uploaded contract says for a term, contracts on the same project first.
 * This is evidence for a person to read. It is never used to pick a value.
 */
export function termReferences(blanks: Blank[], term: Blank, values: Values): TermReference[] {
  const project = projectBlank(blanks);
  const mine = project ? (values[project.id] ?? '') : '';
  return term.values
    .map((value, doc) => ({ doc, value, sameProject: mine !== '' && same(project!.values[doc], mine) }))
    .sort((a, b) => Number(b.sameProject) - Number(a.sameProject));
}

/**
 * True when the chosen value is not what earlier contracts on the same project say.
 * With no earlier contract on the project there is nothing to compare with, so nothing is flagged.
 */
export function termDiffers(references: TermReference[], chosen: string | undefined): boolean {
  const onProject = references.filter((r) => r.sameProject);
  return !!chosen && onProject.length > 0 && !onProject.some((r) => r.value === chosen);
}

// ---- Help while filling in, and warnings a person should read (none of these blocks anything) -----------

const byCode = (blanks: Blank[], code: string) => blanks.find((b) => b.catalogCode === code);

/**
 * The next contract number on the chosen project: the highest number seen on that project, plus one
 * ("NB-2026-047-SC-005" gives "NB-2026-047-SC-006"). With no earlier contract on the project, only how the
 * number starts ("NB-2027-001-SC-"). Contracts sent from here count as well as the uploaded ones.
 * Offered as a suggestion: together they may still not include the latest contract.
 */
export function nextNumber(blanks: Blank[], values: Values, sent: Sent[] = []): { next?: string; after?: number; afterSent?: Sent; start?: string } {
  const number = byCode(blanks, 'scope_contract_number');
  const project = byCode(blanks, 'project_number');
  const mine = project && values[project.id];
  if (!number || !project || !mine) return {};
  let best: { doc?: number; sent?: Sent; sequence: number; width: number } | undefined;
  let middle = '';
  const see = (value: string, itsProject: string, from: { doc?: number; sent?: Sent }) => {
    const parts = value.startsWith(itsProject) && value.slice(itsProject.length).match(/^(\D*)(\d+)$/);
    if (!parts) return;
    middle ||= parts[1];
    if (same(itsProject, mine) && (!best || Number(parts[2]) > best.sequence)) best = { ...from, sequence: Number(parts[2]), width: parts[2].length };
  };
  number.values.forEach((value, doc) => see(value, project.values[doc], { doc }));
  sent.forEach((s) => see(s.number, s.project, { sent: s }));
  if (best) return { next: mine + middle + String(best.sequence + 1).padStart(best.width, '0'), ...(best.sent ? { afterSent: best.sent } : { after: best.doc }) };
  return middle ? { start: mine + middle } : {};
}

/** A contract sent from this browser: its number, its project's number and who it went to. */
export interface Sent {
  number: string;
  project: string;
  to: string;
}
/** The contract sent from here that already has this number, if any. */
export const sentWith = (sent: Sent[], value: string | undefined): Sent | undefined => (value ? sent.find((s) => same(s.number, value)) : undefined);

/** Which uploaded contract already holds this exact value (a contract number used twice, a scope copied unchanged). -1 when none. */
export const usedBy = (blank: Blank, value: string | undefined): number => (value ? blank.values.findIndex((v) => same(v, value)) : -1);

/** Dates that are out of order, each attached to the blank a person would correct. */
export function dateWarnings(blanks: Blank[], values: Values): { blank: Blank; text: string }[] {
  const date = (code: string) => {
    const blank = byCode(blanks, code);
    return { blank, value: blank ? values[blank.id] : undefined };
  };
  const [effective, start, end] = ['agreement_effective_date', 'project_estimated_start_date', 'project_estimated_end_date'].map(date);
  const out: { blank: Blank; text: string }[] = [];
  if (start.value && end.value && end.value < start.value) out.push({ blank: end.blank!, text: 'The completion date is before the start date.' });
  if (effective.value && start.value && start.value < effective.value) out.push({ blank: effective.blank!, text: 'The work starts before the effective date of the contract.' });
  return out;
}

/** Text kept from the starting contract on purpose. `agreed` is false when the uploaded contracts do not all say the same. */
export function keptText(blanks: Blank[], docIndex: number): { blank: Blank; text: string; agreed: boolean }[] {
  return blanks.filter((b) => b.kind === 'fixed').map((blank) => ({ blank, text: blank.places[0].texts[docIndex], agreed: blank.values.every((v) => v === blank.values[0]) }));
}

// ---- Before sending ------------------------------------------------------------------------------------


/** Blanks and terms that still have no value. Signing dates and fixed text need none. */
export function emptyBlanks(blanks: Blank[], values: Values): Blank[] {
  return blanks.filter((b) => (b.kind === 'blank' || b.kind === 'term') && !values[b.id]);
}

/**
 * Values of the uploaded contracts still sitting in the file's title (a property nobody sees on the page).
 * A value that is also the new contract's value is not stale: same project, same project number.
 */
export function staleInTitle(title: string, blanks: Blank[], values: Values): string[] {
  const stale = new Set<string>();
  for (const blank of blanks) {
    const now = values[blank.id] ? writeForm('asTyped', values[blank.id]) : '';
    for (const place of blank.places.filter((p) => p.form === 'asTyped'))
      for (const old of place.texts) if (title.includes(old) && !now.includes(old)) stale.add(old);
  }
  return [...stale];
}

export interface Proof {
  ok: boolean;
  /** How many characters outside the blanks were compared, formatting included. */
  compared: number;
  /** How many places were read back from the file. */
  placesRead: number;
  /** Places that do not hold the planned text, or hold it in different formatting. */
  badPlaces: string[];
  /** Paragraphs whose text or formatting outside the blanks is not the uploaded contract's. */
  differences: { part: string; paragraph: number; what: 'text' | 'formatting' | 'structure'; source: string; output: string }[];
}

interface Char {
  c: string;
  f: string;
}
/** One entry per character of a paragraph, each with the formatting of the piece it sits in. */
function charsByParagraph(part: RawPart): Char[][] {
  const out: Char[][] = part.paragraphs.map(() => []);
  for (const piece of part.pieces) for (const c of piece.text.split('')) out[piece.paragraph].push({ c, f: piece.format });
  return out;
}
const textOf = (chars: Char[]) => chars.map((x) => x.c).join('');

/**
 * The proof for legal: outside the blanks, the output file is the uploaded contract, character for character,
 * formatting included. Both files are read raw, without the tool that wrote the output.
 *
 * How: walk each paragraph, cut the blank's range out of the source and the written range out of the output
 * (the output range starts where the source range did, shifted by what earlier writes in the paragraph added),
 * and require what is left to be equal. Each written range must hold the planned text in the formatting the
 * source had at that place. Bytes are not compared: the writer re-saves the XML, which changes bytes but not content.
 */
export function proveOutput(source: RawDoc, output: RawDoc, writes: Write[]): Proof {
  const proof: Proof = { ok: true, compared: 0, placesRead: 0, badPlaces: [], differences: [] };
  const structure = (d: RawDoc) => d.parts.map((p) => `${p.path}:${p.paragraphs.length}`).join(' ');
  if (structure(source) !== structure(output)) {
    proof.differences.push({ part: '', paragraph: 0, what: 'structure', source: structure(source), output: structure(output) });
    return { ...proof, ok: false };
  }

  source.parts.forEach((part, i) => {
    const sourceChars = charsByParagraph(part);
    const outputChars = charsByParagraph(output.parts[i]);
    part.paragraphs.forEach((_, k) => {
      const src = sourceChars[k];
      const out = outputChars[k];
      const here = writes.filter((w) => w.part === part.path && w.paragraph === k).sort((a, b) => a.start - b.start);
      const keptSource: Char[] = [];
      const keptOutput: Char[] = [];
      let at = 0; // position in the source paragraph
      let shift = 0; // how far the output has moved, after the writes so far
      for (const w of here) {
        const from = w.start + shift;
        const written = out.slice(from, from + w.newText.length);
        keptSource.push(...src.slice(at, w.start));
        keptOutput.push(...out.slice(at + shift, from));
        const formatThere = src[w.start]?.f;
        proof.placesRead++;
        if (textOf(written) !== w.newText) proof.badPlaces.push(`“${w.newText}” is not written where planned (${part.path}, paragraph ${k + 1})`);
        else if (formatThere !== undefined && written.some((x) => x.f !== formatThere)) proof.badPlaces.push(`“${w.newText}” does not have the formatting of the text it replaced (${part.path}, paragraph ${k + 1})`);
        at = w.end;
        shift += w.newText.length - (w.end - w.start);
      }
      keptSource.push(...src.slice(at));
      keptOutput.push(...out.slice(at + shift));

      proof.compared += keptSource.length;
      const sameText = textOf(keptSource) === textOf(keptOutput);
      const sameFormat = sameText && keptSource.every((x, n) => x.f === keptOutput[n].f);
      if (!sameText || !sameFormat)
        proof.differences.push({ part: part.path, paragraph: k, what: sameText ? 'formatting' : 'text', source: textOf(keptSource), output: textOf(keptOutput) });
    });
  });
  proof.ok = proof.badPlaces.length === 0 && proof.differences.length === 0;
  return proof;
}
