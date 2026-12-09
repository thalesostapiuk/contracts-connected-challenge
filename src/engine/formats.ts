// Written forms of a value: how a date, a sum or a percentage is spelled out in the contracts.
// Every form can be written from a canonical value and read back to it.
import type { Form, ValueType } from './types';

const ONES = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const SCALES: [number, string][] = [[1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 0..999 in words, e.g. 956 -> "Nine Hundred Fifty-Six". Empty for 0. */
function underThousand(n: number): string {
  const words: string[] = [];
  if (n >= 100) words.push(`${ONES[Math.floor(n / 100)]} Hundred`);
  const rest = n % 100;
  if (rest >= 20) words.push(TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${ONES[rest % 10]}` : ''));
  else if (rest > 0) words.push(ONES[rest]);
  return words.join(' ');
}

/** A whole number in words, Title Case: 1284500 -> "One Million Two Hundred Eighty-Four Thousand Five Hundred". */
function numberWords(n: number): string {
  if (n === 0) return ONES[0];
  const words: string[] = [];
  for (const [size, name] of SCALES) {
    if (n >= size) {
      words.push(`${underThousand(Math.floor(n / size))} ${name}`);
      n %= size;
    }
  }
  if (n > 0) words.push(underThousand(n));
  return words.join(' ');
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** 638000 -> "Six Hundred Thirty-Eight Thousand and 00/100 Dollars" */
export function moneyWords(n: number): string {
  const cents = Math.round(n * 100);
  return `${numberWords(Math.floor(cents / 100))} and ${pad2(cents % 100)}/100 Dollars`;
}

/** 638000 -> "$638,000.00" */
export function moneyFigures(n: number): string {
  const [whole, cents] = n.toFixed(2).split('.');
  return `$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`;
}

function splitIso(iso: string): [number, number, number] {
  const [y, m, d] = iso.split('-').map(Number);
  return [y, m, d];
}

/** "2026-07-13" -> "July 13, 2026" */
export function dateLong(iso: string): string {
  const [y, m, d] = splitIso(iso);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** "2026-07-13" -> "07/13/2026" */
export function dateShort(iso: string): string {
  const [y, m, d] = splitIso(iso);
  return `${pad2(m)}/${pad2(d)}/${y}`;
}

/** 5 -> "five percent (5%)" */
export function percentPhrase(n: number): string {
  const words = Number.isInteger(n) ? numberWords(n).toLowerCase() : String(n);
  return `${words} percent (${n}%)`;
}

const iso = (y: string, m: number, d: number) => `${y}-${pad2(m)}-${pad2(d)}`;

/** Reads the words of a sum ("Nine Hundred Fifty-Six Thousand Two Hundred") back to a number. */
function readNumberWords(text: string): number | null {
  let total = 0;
  let current = 0;
  for (const word of text.split(/[\s-]+/)) {
    const scale = SCALES.find(([, name]) => name === word);
    if (ONES.includes(word)) current += ONES.indexOf(word);
    else if (TENS.includes(word) && word) current += TENS.indexOf(word) * 10;
    else if (word === 'Hundred') current *= 100;
    else if (scale) {
      total += current * scale[0];
      current = 0;
    } else return null;
  }
  return total + current;
}

/**
 * Recognises a value written in one of the forms above and gives its canonical value
 * (date "2026-05-11", currency "412750.00", percent "5"). Anything else is plain text: null.
 * Sums and percentages are checked by writing them back, so only exact spellings count.
 */
export function readForm(text: string): { form: Form; type: ValueType; canonical: string } | null {
  let m = text.match(/^([A-Z][a-z]+) (\d{1,2}), (\d{4})$/);
  if (m && MONTHS.includes(m[1])) return { form: 'dateLong', type: 'date', canonical: iso(m[3], MONTHS.indexOf(m[1]) + 1, Number(m[2])) };

  m = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m && Number(m[1]) >= 1 && Number(m[1]) <= 12) return { form: 'dateShort', type: 'date', canonical: iso(m[3], Number(m[1]), Number(m[2])) };

  m = text.match(/^\$(\d{1,3}(?:,\d{3})*)\.(\d{2})$/);
  if (m) return { form: 'moneyFigures', type: 'currency', canonical: `${m[1].replace(/,/g, '')}.${m[2]}` };

  m = text.match(/^(.+) and (\d{2})\/100 Dollars$/);
  if (m) {
    const whole = readNumberWords(m[1]);
    const amount = whole === null ? null : whole + Number(m[2]) / 100;
    if (amount !== null && moneyWords(amount) === text) return { form: 'moneyWords', type: 'currency', canonical: amount.toFixed(2) };
  }

  m = text.match(/^.+ percent \((\d+(?:\.\d+)?)%\)$/);
  if (m && percentPhrase(Number(m[1])) === text) return { form: 'percentPhrase', type: 'percent', canonical: m[1] };

  return null;
}

/** Writes a canonical value in the given form. */
export function writeForm(form: Form, canonical: string): string {
  switch (form) {
    case 'asTyped': return canonical;
    case 'upper': return canonical.toUpperCase();
    case 'dateLong': return dateLong(canonical);
    case 'dateShort': return dateShort(canonical);
    case 'moneyFigures': return moneyFigures(Number(canonical));
    case 'moneyWords': return moneyWords(Number(canonical));
    case 'percentPhrase': return percentPhrase(Number(canonical));
  }
}
