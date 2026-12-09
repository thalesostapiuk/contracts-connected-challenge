// Finds the blanks: the facts that change from contract to contract, in one or more contracts made from the
// same standard. One contract is enough (by rule); two or more are also compared with each other.
// Every phrase rule lives in rules.ts; this file is the algorithm.
import { readForm, writeForm } from './formats';
import { codeFor, isLabel, labelFor, leadIn, ruleFor } from './rules';
import type { Blank, BlankKind, CatalogField, CompareResult, Form, Piece, Place, RawDoc, RawPart, TextDifference, ValueType } from './types';

/** Places that hold the same fact, before the blank gets its name. */
interface Group {
  /** A catalog code, or "signing:<label>". Places with the same key are one blank. */
  key?: string;
  code?: string;
  signing?: string;
  type: ValueType;
  values: string[];
  places: Place[];
}

/** The piece at the same position in every uploaded contract. */
interface Slot {
  part: RawPart;
  pieces: Piece[];
  texts: string[];
}

/** Where a value was found in a slot, and in which form. `before` is set when it sits inside the piece; else it is the whole piece. */
interface Hit {
  group: Group;
  form: Form;
  before?: string;
}

export function findBlanks(docs: RawDoc[], catalog: CatalogField[]): CompareResult {
  if (docs.length === 0) return failed(docs, 'Upload at least one Word contract to start.');
  if (!sameStructure(docs)) return failed(docs, 'These contracts are not the same document underneath: they do not have the same paragraphs, so they cannot be compared.');

  const slots: Slot[] = docs[0].parts.flatMap((part, n) =>
    part.pieces.map((_, k) => {
      const pieces = docs.map((d) => d.parts[n].pieces[k]);
      return { part, pieces, texts: pieces.map((p) => p.text) };
    }),
  );
  const groups: Group[] = [];
  const claimed = new Set<Slot>();
  const add = (s: Slot, hit: Hit) => {
    hit.group.places.push(placeAt(s, hit));
    claimed.add(s);
  };

  // 1. RULES (one contract is enough): a piece is a value when the words leading up to it match a phrase rule,
  //    or when it reads on its own as a date, a sum or a percentage. Rule-named pieces go first, so a sum in
  //    figures with no rule of its own joins the sum in words that has one.
  const found = slots.map((s) => ({ s, value: byRule(s) })).filter((x) => x.value);
  found.sort((a, b) => Number(!a.value!.key) - Number(!b.value!.key));
  for (const { s, value } of found) add(s, { group: groupFor(groups, value!), form: value!.form });

  // 2. COMPARISON (two or more contracts): a piece that differs between them is a known value, or a new value
  //    when it is whole (see isWhole). Anything else is mixed: a value inside fixed text, explained in step 4.
  const mixed: Slot[] = [];
  for (const s of slots) {
    if (claimed.has(s) || s.texts.every((t) => t === s.texts[0])) continue;
    const known = wholeKnown(groups, s.texts);
    if (known) add(s, known);
    else if (isWhole(s.texts)) {
      const value = valueOf(s.texts);
      add(s, { group: groupFor(groups, value), form: value.form });
    } else mixed.push(s);
  }

  // 3. EVERY OTHER PLACE of a known value, in every piece, also where the contracts agree. Strict on purpose:
  //    a whole piece that reads as the value (as typed or UPPERCASE), or the value at the end of a piece after
  //    words that a rule ties to that same fact ("Subcontract No. NB-2026-047-SC-005"). No free text search.
  for (const s of slots) {
    if (claimed.has(s) || !s.texts[0].trim()) continue;
    const hit = wholeKnown(groups, s.texts) ?? afterRuleWords(groups, s.texts);
    if (hit) add(s, hit);
  }

  // 4. A mixed piece is explained only when a known value sits inside it with identical text around it.
  //    Otherwise the wording differs between the contracts: shown as a problem, never as a blank.
  const textDifferences: TextDifference[] = [];
  for (const s of mixed) {
    if (claimed.has(s)) continue;
    const hit = explain(groups, s.texts);
    const paragraph = s.pieces[0].paragraph;
    if (hit) add(s, hit);
    else if (!textDifferences.some((t) => t.part === s.part.path && t.paragraph === paragraph)) {
      const n = docs[0].parts.indexOf(s.part);
      textDifferences.push({ part: s.part.path, paragraph, texts: docs.map((d) => d.parts[n].paragraphs[paragraph].text) });
    }
  }

  // 5. Order places and blanks as they appear in the document (header, body, footer), then name them.
  const order = (p: Place) => [docs[0].parts.findIndex((x) => x.path === p.part), p.paragraph, p.ranges[0].start];
  const before = (a: Place, b: Place) => {
    const [x, y] = [order(a), order(b)];
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
  };
  groups.forEach((g) => g.places.sort(before));
  groups.sort((a, b) => before(a.places[0], b.places[0]));

  const blanks: Blank[] = groups.map((g, i) => {
    const first = g.places[0];
    const part = docs[0].parts.find((p) => p.path === first.part)!;
    const catalogCode = catalog.some((f) => f.code === g.code) ? g.code : undefined;
    const label = g.signing ?? labelFor(leadIn(part, first.paragraph, first.ranges[0].start, first.ranges[0].end), catalogCode, catalog);
    const type: ValueType = g.type === 'text' && g.values.some((v) => v.length > 80) ? 'long_text' : g.type;
    return { id: `b${i + 1}`, kind: kindOf(g, catalog), type, label, catalogCode, values: g.values, places: g.places };
  });

  return { ok: true, docs: docs.map((d) => d.name), blanks, textDifferences };
}

/**
 * signing  a date after "Date:" in the signature table, one blank per party.
 * term     a percentage, or a catalog field marked as a term (retainage).
 * fixed    the account owner's own details (buying_company_*), the same in every uploaded contract.
 * blank    everything else, including the owner's details when the contracts disagree on them.
 */
function kindOf(g: Group, catalog: CatalogField[]): BlankKind {
  if (g.signing) return 'signing';
  if (g.type === 'percent' || catalog.find((f) => f.code === g.code)?.kind === 'term') return 'term';
  if (g.code?.startsWith('buying_company_') && g.values.every((v) => v === g.values[0])) return 'fixed';
  return 'blank';
}

type Value = { key?: string; code?: string; signing?: string; type: ValueType; values: string[]; form: Form };

/** A piece read as a value: in its written form when every contract writes it in the same one, else as typed text. */
function valueOf(texts: string[]): Value {
  const read = texts.map((t) => readForm(t));
  if (read.every((r) => r && r.form === read[0]!.form)) return { type: read[0]!.type, values: read.map((r) => r!.canonical), form: read[0]!.form };
  return { type: 'text', values: texts, form: 'asTyped' };
}

/** Rule step for one piece: what the words before it say it is, or a written form on its own. */
function byRule(s: Slot): Value | undefined {
  const { paragraph, start, end } = s.pieces[0];
  if (!s.texts[0].trim()) return undefined;
  const rule = ruleFor(leadIn(s.part, paragraph, start, end), s.part, paragraph);
  const value = valueOf(s.texts);
  if (rule?.signing) return value.type === 'date' ? { ...value, key: `signing:${rule.signing}`, signing: rule.signing } : undefined;
  if (rule?.code) return { ...value, key: rule.code, code: rule.code };
  return value.form !== 'asTyped' ? value : undefined;
}

/** Same fact, same group: the same rule (key), or, with no rule, the same type and values. */
function groupFor(groups: Group[], v: Value): Group {
  const same = v.key
    ? groups.find((g) => g.key === v.key)
    : groups.find((g) => !g.signing && g.type === v.type && g.values.every((x, i) => x === v.values[i]));
  if (same) return same;
  const group: Group = { key: v.key, code: v.code, signing: v.signing, type: v.type, values: v.values, places: [] };
  groups.push(group);
  return group;
}

/** Forms worth trying for a group: a text value as typed or UPPERCASE, any other value in the forms already seen. */
const formsOf = (g: Group): Form[] => (g.type === 'text' ? ['asTyped', 'upper'] : [...new Set(g.places.map((p) => p.form))]);
const written = (g: Group, form: Form) => g.values.map((v) => writeForm(form, v));

/** A whole piece that reads exactly as a known text value, as typed or UPPERCASE. A label is never a value. */
function wholeKnown(groups: Group[], texts: string[]): Hit | undefined {
  if (isLabel(texts[0])) return undefined;
  for (const group of groups.filter((g) => g.type === 'text' && !g.signing))
    for (const form of formsOf(group))
      if (written(group, form).every((w, i) => w.trim() && w === texts[i])) return { group, form };
  return undefined;
}

/** A known value at the end of a piece, after words that a rule ties to that same fact ("Project: ..."). */
function afterRuleWords(groups: Group[], texts: string[]): Hit | undefined {
  for (const group of groups.filter((g) => g.code && g.type === 'text'))
    for (const form of formsOf(group)) {
      const w = written(group, form);
      const before = texts[0].slice(0, texts[0].length - w[0].length);
      if (w[0] && texts.every((t, i) => t === before + w[i]) && codeFor(before) === group.code) return { group, form, before };
    }
  return undefined;
}

/** A known value inside a mixed piece: text = before + value + after, the same before and after in every contract. Longest wins. */
function explain(groups: Group[], texts: string[]): Hit | undefined {
  let best: (Hit & { length: number }) | undefined;
  for (const group of groups.filter((g) => !g.signing))
    for (const form of formsOf(group)) {
      const w = written(group, form);
      for (let at = texts[0].indexOf(w[0]); w[0] && at >= 0; at = texts[0].indexOf(w[0], at + 1)) {
        const before = texts[0].slice(0, at);
        const after = texts[0].slice(at + w[0].length);
        if (texts.every((t, i) => t === before + w[i] + after) && (!best || w[0].length > best.length)) best = { group, form, before, length: w[0].length };
      }
    }
  return best;
}

function placeAt(s: Slot, { group, form, before }: Hit): Place {
  const texts = before === undefined ? s.texts : written(group, form);
  const at = before?.length ?? 0;
  const ranges = s.pieces.map((p, i) => ({ start: p.start + at, end: p.start + at + texts[i].length }));
  return { part: s.part.path, partKind: s.part.kind, refId: s.part.refId, paragraph: s.pieces[0].paragraph, form, ranges, texts };
}

const words = (text: string) => text.split(/\s+/).filter(Boolean);

/** How many words all texts share at the start (or, reversed, at the end). */
function sharedWords(texts: string[], fromEnd: boolean): number {
  const lists = texts.map((t) => (fromEnd ? words(t).reverse() : words(t)));
  let n = 0;
  while (lists.every((l) => n < l.length && l[n] === lists[0][n])) n++;
  return n;
}

/**
 * WHOLE or MIXED, for a piece that differs and that no rule recognised: whole when every version reads as
 * the same written form, or when the versions share no leading word and at most one trailing word
 * ("HVAC Work" / "Electrical Work"). Anything else (a sentence with one word changed) is mixed.
 */
function isWhole(texts: string[]): boolean {
  if (valueOf(texts).form !== 'asTyped') return true;
  return sharedWords(texts, false) === 0 && sharedWords(texts, true) <= 1;
}

function sameStructure(docs: RawDoc[]): boolean {
  const shape = (d: RawDoc) => JSON.stringify(d.parts.map((p) => [p.path, p.kind, p.paragraphs.length, p.pieces.map((x) => x.paragraph)]));
  return docs.every((d) => shape(d) === shape(docs[0]));
}

const failed = (docs: RawDoc[], problem: string): CompareResult => ({ ok: false, problem, docs: docs.map((d) => d.name), blanks: [], textDifferences: [] });
