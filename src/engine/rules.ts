// Every rule the finder uses, in one place: the words that announce a value, and how a blank gets its name.
import type { CatalogField, RawPart } from './types';

/**
 * Phrase rules, tested against the fixed words leading up to a value (see leadIn). First match wins.
 * The sum in words and in figures is one blank, so nothing maps to scope_amount_in_words.
 */
const RULES: [RegExp, string][] = [
  [/project known as$|^Project:?$/i, 'project_name'],
  [/^Project Number$/i, 'project_number'],
  [/located at$|^Project Location$/i, 'project_location_address'],
  [/owned by$|^Owner$/i, 'project_owner_name'],
  [/Subcontract (Number|No\.)$/i, 'scope_contract_number'],
  [/License (No\.|Number)$/i, 'selling_company_license_number'],
  [/as of$/i, 'agreement_effective_date'],
  [/commence the Work on$/i, 'project_estimated_start_date'],
  [/no later than$/i, 'project_estimated_end_date'],
  [/the sum of$/i, 'scope_amount'],
  [/retainage of$/i, 'retainage_percent'],
  [/perform the following work.*:$/i, 'scope_description'], // the paragraph after the one that introduces the work
  [/^SUBCONTRACT AGREEMENT$/, 'scope_name'], // the line under the title names the trade
  // The company that owns the account (the contractor) and the subcontractor, in the opening paragraph and the notices.
  [/by and between$/i, 'buying_company_name'],
  [/corporation with offices at$/i, 'buying_company_issuing_office_address'],
  [/Notices to Contractor shall be sent to$/i, 'buying_company_default_signer_name'],
  [/\(“Contractor”\), and$/, 'selling_company_name'],
  [/, with offices at$/i, 'selling_company_issuing_office_address'],
  [/Notices to Subcontractor shall be sent to$/i, 'selling_company_default_signer_name'],
];

/** In the signature table, the column heading says whose name, title or date it is. */
const PARTIES: Record<string, string> = { 'CONTRACTOR:': 'buying_company_', 'SUBCONTRACTOR:': 'selling_company_' };
const SIGNATURE: [RegExp, string][] = [
  [/^Name:$/i, 'default_signer_name'],
  [/^Title:$/i, 'default_signer_title'],
];
const SIGNING_DATE = /^Date:$/i;

export interface LeadIn {
  text: string;
  from: 'paragraph' | 'cell' | 'previous' | 'none';
}

/**
 * The fixed words leading up to the text at [start, end) of a paragraph:
 * the text before it in its paragraph; else, in a table, the cell to its left;
 * else, when it is a whole paragraph outside a table, the paragraph before it.
 */
export function leadIn(part: RawPart, paragraph: number, start: number, end: number): LeadIn {
  const para = part.paragraphs[paragraph];
  const before = para.text.slice(0, start).trim();
  if (before) return { text: before, from: 'paragraph' };
  const cell = para.cell;
  if (cell) {
    const left = part.paragraphs.find((p) => p.cell?.table === cell.table && p.cell.row === cell.row && p.cell.col === cell.col - 1);
    return left?.text.trim() ? { text: left.text.trim(), from: 'cell' } : { text: '', from: 'none' };
  }
  if (start > 0 || end < para.text.length) return { text: '', from: 'none' };
  const previous = part.paragraphs.slice(0, paragraph).reverse().find((p) => p.text.trim());
  return previous ? { text: previous.text.trim(), from: 'previous' } : { text: '', from: 'none' };
}

/** The heading of a signature-table column ("CONTRACTOR:" or "SUBCONTRACTOR:") above a paragraph, if any. */
function party(part: RawPart, paragraph: number): string | undefined {
  const cell = part.paragraphs[paragraph].cell;
  if (!cell || cell.row === 0) return undefined;
  const heading = part.paragraphs.find((p) => p.cell?.table === cell.table && p.cell.row === 0 && p.cell.col === cell.col)?.text.trim();
  return heading && heading in PARTIES ? heading : undefined;
}

/** What a rule says the text after these words is: a catalog code, or a signing date with its label. */
export function ruleFor(lead: LeadIn, part: RawPart, paragraph: number): { code?: string; signing?: string } | undefined {
  const who = party(part, paragraph);
  if (who && lead.from === 'paragraph') {
    if (SIGNING_DATE.test(lead.text)) return { signing: `${titleCase(who.replace(':', ''))} Signing Date` };
    const field = SIGNATURE.find(([phrase]) => phrase.test(lead.text));
    if (field) return { code: PARTIES[who] + field[1] };
  }
  const rule = lead.from === 'none' ? undefined : RULES.find(([phrase]) => phrase.test(lead.text));
  return rule && { code: rule[1] };
}

/** The catalog code the words before a value point to, when they are the start of one piece ("Subcontract No. "). */
export function codeFor(words: string): string | undefined {
  return RULES.find(([phrase]) => phrase.test(words.trim()))?.[1];
}

/** Words that announce a value are fixed text, never a value themselves (the table label "Owner", "Title:"). */
export function isLabel(text: string): boolean {
  const t = text.trim();
  return [...RULES, ...SIGNATURE].some(([phrase]) => phrase.test(t)) || SIGNING_DATE.test(t) || t in PARTIES;
}

const titleCase = (text: string) => text.split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');

/**
 * Plain-words label for a blank, from the lead-in of its first place:
 * the table label beside it; else the catalog label; else the last few words before it.
 */
export function labelFor(lead: LeadIn, code: string | undefined, catalog: CatalogField[]): string {
  if (lead.from === 'cell') return lead.text;
  const field = catalog.find((f) => f.code === code);
  if (field) return field.label;
  const words = titleCase(lead.text.replace(/[^A-Za-z\s]/g, ' ').trim().split(/\s+/).slice(-4).join(' ')) || 'Text';
  return lead.from === 'previous' ? `Line under ${words}` : `Value after ${words}`;
}
