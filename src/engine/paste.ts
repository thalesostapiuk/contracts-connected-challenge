// What a pasted note may put into the form. An AI model picks the words out of the note; this file decides what is kept.
// The rule lives here, in code, not in a prompt: a suggestion is only ever text that is already in what Renee pasted.
// Anything the model reworded, completed or made up is not in the note, so it is dropped.
import { readForm } from './formats';
import type { Blank } from './types';

/** What the model sends back: for one blank, the words it found in the note, or null. */
export interface Pick {
  id: string;
  quote: string | null;
}
export interface Suggestion {
  blank: Blank;
  /** The words as they stand in the note. */
  quote: string;
  /** The same in the form's own canonical form ("2026-07-13", "638000.00"). */
  value: string;
  /** For a project she already has a contract for: which uploaded contract. The value is then the name that contract uses. */
  known?: number;
}

/** A description becomes a sentence: first letter capital, a full stop at the end. Its words are not touched. */
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1) + (/[.!?]$/.test(text) ? '' : '.');

/** The quote as a value of the blank's type, or null when it does not read as one. */
function valueOf(blank: Blank, quote: string): string | null {
  if (blank.type === 'date') {
    const read = readForm(quote);
    return read?.type === 'date' ? read.canonical : null;
  }
  if (blank.type === 'currency') {
    const amount = /^\$?\d[\d,]*(\.\d{2})?$/.test(quote) ? Number(quote.replace(/[$,]/g, '')) : 0;
    return amount > 0 ? amount.toFixed(2) : null;
  }
  if (blank.type === 'percent') return /^\d+(\.\d+)?\s?%$/.test(quote) ? String(Number(quote.replace(/\s?%$/, ''))) : null;
  return blank.type === 'long_text' ? sentence(quote) : quote;
}

/**
 * A project named in the note, in full or in short ("Lakewood"), that she already has a contract for: the number of
 * that contract, or -1. Whole words only, and only when exactly one of her projects fits. The full name then comes
 * from her own contract, not from the model.
 */
function knownProject(blank: Blank, quote: string): number {
  if (blank.catalogCode !== 'project_name') return -1;
  const literal = quote.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const words = new RegExp(`(^|\\W)${literal}(\\W|$)`, 'i');
  const fits = [...new Set(blank.values.filter((name) => words.test(name)))];
  return fits.length === 1 ? blank.values.indexOf(fits[0]) : -1;
}

/**
 * The picks that survive. A pick is kept only when its words are in the note character for character, it is for a
 * blank Renee fills in (never a term: that is decided on purpose, never suggested), and it reads as that blank's type.
 */
export function keepPicks(note: string, blanks: Blank[], picks: Pick[]): { kept: Suggestion[]; dropped: number } {
  const kept: Suggestion[] = [];
  let dropped = 0;
  for (const pick of picks) {
    const quote = pick.quote?.trim();
    if (!quote) continue; // the note does not say: nothing to keep, nothing dropped
    const blank = blanks.find((b) => b.id === pick.id && b.kind === 'blank');
    const value = blank && note.includes(quote) ? valueOf(blank, quote) : null;
    if (blank && value && !kept.some((s) => s.blank.id === blank.id)) {
      const known = knownProject(blank, quote);
      kept.push(known >= 0 ? { blank, quote, value: blank.values[known], known } : { blank, quote, value });
    } else dropped++;
  }
  return { kept, dropped };
}
