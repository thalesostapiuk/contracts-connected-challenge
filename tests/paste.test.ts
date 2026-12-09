// The rule for the one AI helper: whatever the model answers, only words that are in the pasted note are kept.
import { describe, expect, it } from 'vitest';
import { keepPicks } from '../src/engine/paste';
import type { Blank, BlankKind, ValueType } from '../src/engine/types';

const blank = (id: string, type: ValueType = 'text', kind: BlankKind = 'blank'): Blank => ({ id, kind, type, label: id, values: [], places: [] });
const blanks = [blank('name'), blank('address'), blank('signer'), blank('sum', 'currency'), blank('start', 'date'), blank('scope', 'long_text'), blank('retainage', 'percent', 'term')];

// The note from the brief, as Renee would paste it.
const NOTE =
  'Bayside Concrete Co. for the Lakewood Elementary School Addition project. Scope: concrete foundations and slab on grade. Contract sum: $638,000. Start: July 13, 2026. Completion: November 20, 2026. Signer: Luis Ferreira, Owner. Address: 5100 Gandy Blvd, Tampa, FL 33611. License: CGC1533310. Retainage 5%.';

const values = (picks: { id: string; quote: string | null }[]) => Object.fromEntries(keepPicks(NOTE, blanks, picks).kept.map((s) => [s.blank.id, s.value]));

describe('what a pasted note may put into the form', () => {
  it('keeps words that are in the note, in the form the box expects', () => {
    expect(
      values([
        { id: 'name', quote: 'Bayside Concrete Co.' },
        { id: 'address', quote: '5100 Gandy Blvd, Tampa, FL 33611' },
        { id: 'signer', quote: 'Luis Ferreira' },
        { id: 'sum', quote: '$638,000' },
        { id: 'start', quote: 'July 13, 2026' },
      ]),
    ).toEqual({ name: 'Bayside Concrete Co.', address: '5100 Gandy Blvd, Tampa, FL 33611', signer: 'Luis Ferreira', sum: '638000.00', start: '2026-07-13' });
  });
  it('drops anything the model reworded, completed or made up', () => {
    const { kept, dropped } = keepPicks(NOTE, blanks, [
      { id: 'name', quote: 'Bayside Concrete Company' }, // completed
      { id: 'address', quote: '5100 Gandy Boulevard, Tampa, FL 33611' }, // reworded
      { id: 'signer', quote: 'Marcus Hale' }, // made up
    ]);
    expect(kept).toEqual([]);
    expect(dropped).toBe(3);
  });
  it('drops words that are in the note but do not read as the kind of value the box holds', () => {
    expect(values([{ id: 'start', quote: 'Luis Ferreira' }, { id: 'sum', quote: 'Owner' }])).toEqual({});
  });
  it('makes a description a sentence without touching its words', () => {
    expect(values([{ id: 'scope', quote: 'concrete foundations and slab on grade' }])).toEqual({ scope: 'Concrete foundations and slab on grade.' });
  });
  it('never suggests a term, even when the note states one', () => {
    expect(keepPicks(NOTE, blanks, [{ id: 'retainage', quote: '5%' }])).toEqual({ kept: [], dropped: 1 });
  });
  it('an unanswered box is nothing at all, and an unknown box or a second answer is dropped', () => {
    expect(keepPicks(NOTE, blanks, [{ id: 'name', quote: null }, { id: 'signer', quote: '  ' }])).toEqual({ kept: [], dropped: 0 });
    const { kept, dropped } = keepPicks(NOTE, blanks, [{ id: 'nowhere', quote: 'Owner' }, { id: 'name', quote: 'Bayside Concrete Co.' }, { id: 'name', quote: 'Owner' }]);
    expect(kept.map((s) => s.value)).toEqual(['Bayside Concrete Co.']);
    expect(dropped).toBe(2);
  });
});

describe('a project she already has a contract for', () => {
  // as in the three contracts: Lakewood once, Riverside twice
  const project: Blank = { ...blank('project'), catalogCode: 'project_name', values: ['Lakewood Elementary School Addition', 'Riverside Medical Office Building', 'Riverside Medical Office Building'] };
  const pick = (note: string, quote: string, known = project) => keepPicks(note, [known, blank('name')], [{ id: 'project', quote }]).kept[0];

  it('is recognised by its full name', () => {
    expect(pick(NOTE, 'Lakewood Elementary School Addition')).toMatchObject({ value: 'Lakewood Elementary School Addition', known: 0 });
  });
  it('is recognised when the note names it in short, and gets the name her contract uses', () => {
    expect(pick('Bayside is good to go on Lakewood.', 'Lakewood')).toMatchObject({ quote: 'Lakewood', value: 'Lakewood Elementary School Addition', known: 0 });
    expect(pick('For the riverside medical job.', 'riverside medical')).toMatchObject({ value: 'Riverside Medical Office Building', known: 1 });
  });
  it('stays as written when it fits no project, or more than one', () => {
    expect(pick('Bayside is good to go on Harbor Point.', 'Harbor Point')).toEqual({ blank: project, quote: 'Harbor Point', value: 'Harbor Point' });
    const two = { ...project, values: ['Lakewood Elementary School Addition', 'Lakewood Ranch Fire Station'] };
    expect(pick('Bayside is good to go on Lakewood.', 'Lakewood', two)).toEqual({ blank: two, quote: 'Lakewood', value: 'Lakewood' });
  });
  it('needs whole words, and the words still have to be in the note', () => {
    expect(pick('Work at the Lake house.', 'Lake').value).toBe('Lake'); // "Lake" is not a word of "Lakewood Elementary..."
    expect(keepPicks('Bayside is good to go.', [project], [{ id: 'project', quote: 'Lakewood' }])).toEqual({ kept: [], dropped: 1 });
  });
  it('only does this for the project: a short subcontractor name stays as written', () => {
    const name: Blank = { ...blank('name'), catalogCode: 'selling_company_name', values: ['Gulfstream Mechanical Services, Inc.'] };
    expect(keepPicks('Gulfstream again.', [name], [{ id: 'name', quote: 'Gulfstream' }]).kept[0]).toEqual({ blank: name, quote: 'Gulfstream', value: 'Gulfstream' });
  });
});
