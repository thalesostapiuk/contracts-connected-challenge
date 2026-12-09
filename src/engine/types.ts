// The engine's contract. Plain data, no Vue and no SuperDoc in here.
//
// Vocabulary (same words as the screens):
//   piece       one run of text as Word stores it (a <w:t>, or a tab)
//   blank       a fact that changes from contract to contract (a name, a date, a sum)
//   place       one spot in the document where a blank is written
//   form        how the blank is written at a place (as typed, UPPERCASE, long date, ...)

export type PartKind = 'header' | 'body' | 'footer';

/** One <w:t> text node, or one <w:tab/> (text "\t"), exactly as stored in the Word file. */
export interface Piece {
  /** Index of the paragraph inside its part, in document order. Table cells count: each cell paragraph is a paragraph. */
  paragraph: number;
  /** Character offsets inside the paragraph's text. A tab is one character. */
  start: number;
  end: number;
  text: string;
  /** Normalised run formatting, e.g. "font=Calibri;b;i=0;sz=22;u=none". Used to prove formatting did not change. */
  format: string;
}

export interface RawParagraph {
  /** Full text of the paragraph: its pieces joined. */
  text: string;
  /** Where the paragraph sits, when it is inside a table. */
  cell?: { table: number; row: number; col: number };
}

export interface RawPart {
  /** Path inside the .docx, e.g. "word/document.xml" or "word/header1.xml". */
  path: string;
  kind: PartKind;
  /** Relationship id of a header or footer (e.g. "rId9"); SuperDoc addresses these parts by it. Undefined for the body. */
  refId?: string;
  paragraphs: RawParagraph[];
  pieces: Piece[];
}

/** A Word file read as-is. Reading never changes anything. */
export interface RawDoc {
  name: string;
  /** dc:title from docProps/core.xml ("" when absent). */
  title: string;
  /** Header parts first, then the body, then footer parts. */
  parts: RawPart[];
}

export type Form =
  | 'asTyped'
  | 'upper' // UPPERCASE
  | 'dateLong' // July 13, 2026
  | 'dateShort' // 07/13/2026
  | 'moneyFigures' // $638,000.00
  | 'moneyWords' // Six Hundred Thirty-Eight Thousand and 00/100 Dollars
  | 'percentPhrase'; // five percent (5%)

export type ValueType = 'text' | 'long_text' | 'date' | 'currency' | 'percent';

/**
 * blank    Renee fills it on every contract.
 * term     A business term inside a legal sentence (retainage). Never carried over; a person chooses every time.
 * signing  Filled in by hand when the contract is signed. Left as a line in the output.
 * fixed    Always the same: the text of the starting contract stays. A person chooses this, or the engine suggests it
 *          for the details of the company that owns the account (buying_company_*) when every uploaded contract agrees.
 */
export type BlankKind = 'blank' | 'term' | 'signing' | 'fixed';

export interface Range {
  start: number;
  end: number;
}

/** One spot where a blank is written. Offsets differ per uploaded contract, because values have different lengths. */
export interface Place {
  /** RawPart.path */
  part: string;
  partKind: PartKind;
  refId?: string;
  paragraph: number;
  form: Form;
  /** One range per uploaded contract, same order as CompareResult.docs. */
  ranges: Range[];
  /** The text found at this place in each uploaded contract. */
  texts: string[];
}

export interface Blank {
  /** Stable within one CompareResult: "b1", "b2", ... in document order of the first place. */
  id: string;
  kind: BlankKind;
  type: ValueType;
  /** Plain words, made by rule. Never a field code. */
  label: string;
  /** Catalog code when a rule could match one. */
  catalogCode?: string;
  /**
   * The value in each uploaded contract, in canonical form:
   * text as typed; date as "2026-05-11"; currency as "412750.00"; percent as "5".
   */
  values: string[];
  places: Place[];
}

/** A difference between the uploaded contracts that is not a recognised value. Shown as a problem, never as a blank. */
export interface TextDifference {
  part: string;
  paragraph: number;
  texts: string[];
}

/** What was found in the uploaded contracts: one is enough, more are also compared with each other. */
export interface CompareResult {
  ok: boolean;
  /** Plain-words reason when ok is false (for example: the contracts do not have the same structure). */
  problem?: string;
  /** File names, in upload order. */
  docs: string[];
  blanks: Blank[];
  textDifferences: TextDifference[];
}

export interface CatalogField {
  code: string;
  label: string;
  type: string;
  description: string;
  kind?: 'term';
  added?: string;
}

/** One text replacement, addressed the way the raw file and SuperDoc both understand. */
export interface Write {
  blankId: string;
  part: string;
  partKind: PartKind;
  refId?: string;
  paragraph: number;
  /** Range in the source contract's paragraph text. */
  start: number;
  end: number;
  /** Text that was there. */
  oldText: string;
  /** Text to put there. */
  newText: string;
}

/** Values Renee entered, by blank id, in canonical form (see Blank.values). */
export type Values = Record<string, string>;
