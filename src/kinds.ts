// The four things a marked piece of the contract can be, in the words and colours every screen uses.
import type { BlankKind } from './engine/types';

export const KINDS: { kind: BlankKind; name: string; short: string; hint: string }[] = [
  { kind: 'blank', name: 'I fill it in', short: 'Fill in', hint: 'Asked on every new contract.' },
  { kind: 'term', name: 'Decide each time', short: 'Decide', hint: 'Never copied from an old contract. You are shown what earlier contracts say, and you choose.' },
  { kind: 'signing', name: 'At signing', short: 'At signing', hint: 'Left as a line in the contract you send.' },
  { kind: 'fixed', name: 'Always the same', short: 'Same', hint: 'Stays exactly as it reads in this contract.' },
];
export const kindOf = (kind: BlankKind) => KINDS.find((k) => k.kind === kind)!;

/** In the interface (follows light and dark): the dot and the small tag. */
export const DOT: Record<BlankKind, string> = { blank: 'bg-brand', term: 'bg-warn', signing: 'bg-signing', fixed: 'bg-fixed' };
export const TAG: Record<BlankKind, string> = {
  blank: '!border-brand !text-brand-ink',
  term: '!border-warn !text-warn-ink',
  signing: '!border-signing !text-signing',
  fixed: '!border-fixed !text-fixed-ink',
};

/** On the page of the contract, which is white in both themes: [fill, underline]. */
export const PAPER: Record<BlankKind, [string, string]> = {
  blank: ['#e3f3fb', '#0996d3'],
  term: ['#fde7bd', '#c77a0a'],
  signing: ['#e4e8ec', '#5b6875'],
  fixed: ['#ece9fb', '#6d5bd0'],
};
/** A blank or a term that has its value on the new contract. */
export const PAPER_DONE: [string, string] = ['#dff3ea', '#249e6b'];
/** The one being looked at: dark ink, so it never reads as one more blue mark. */
export const PAPER_PICKED = '#0f1f2e';
