// The small checks around a new contract, on hand-made blanks: no Word file needed, except for hidden content.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { dateWarnings, keptText, nextNumber, sentWith, usedBy, type Sent } from '../src/engine/checks';
import { hiddenContent } from '../src/engine/hidden';
import type { Blank, BlankKind } from '../src/engine/types';

const blank = (id: string, catalogCode: string, values: string[], kind: BlankKind = 'blank'): Blank => ({
  id,
  kind,
  type: 'text',
  label: catalogCode,
  catalogCode,
  values,
  places: [{ part: 'word/document.xml', partKind: 'body', paragraph: 0, form: 'asTyped', ranges: values.map(() => ({ start: 0, end: 1 })), texts: values }],
});

describe('the next contract number', () => {
  // as in the three contracts: one on Lakewood (047), two on Riverside (031)
  const blanks = [blank('p', 'project_number', ['NB-2026-047', 'NB-2026-031', 'NB-2026-031']), blank('n', 'scope_contract_number', ['NB-2026-047-SC-005', 'NB-2026-031-SC-022', 'NB-2026-031-SC-014'])];
  it('is the highest number seen on the same project, plus one', () => {
    expect(nextNumber(blanks, { p: 'NB-2026-047' })).toEqual({ next: 'NB-2026-047-SC-006', after: 0 });
    expect(nextNumber(blanks, { p: 'NB-2026-031' })).toEqual({ next: 'NB-2026-031-SC-023', after: 1 });
  });
  it('on a project with no earlier contract, only how the number starts', () => {
    expect(nextNumber(blanks, { p: 'NB-2027-001' })).toEqual({ start: 'NB-2027-001-SC-' });
  });
  it('says nothing before the project is chosen, or when numbers do not follow the project number', () => {
    expect(nextNumber(blanks, {})).toEqual({});
    expect(nextNumber([blanks[0], blank('n', 'scope_contract_number', ['A-1', 'B-2', 'C-3'])], { p: 'NB-2026-047' })).toEqual({});
  });
  it('keeps the width of the number', () => {
    const nines = [blank('p', 'project_number', ['X']), blank('n', 'scope_contract_number', ['X-099'])];
    expect(nextNumber(nines, { p: 'X' }).next).toBe('X-100');
  });
  it('knows a number that is already on an uploaded contract', () => {
    expect(usedBy(blanks[1], 'nb-2026-031-sc-014 ')).toBe(2);
    expect(usedBy(blanks[1], 'NB-2026-047-SC-006')).toBe(-1);
    expect(usedBy(blanks[1], undefined)).toBe(-1);
  });

  // Contracts already sent from here count too: they are newer than any upload.
  const bayside: Sent = { number: 'NB-2026-047-SC-006', project: 'NB-2026-047', to: 'Bayside Concrete Co.' };
  const older: Sent = { number: 'NB-2026-031-SC-009', project: 'NB-2026-031', to: 'Harbor Glass, Inc.' };
  it('follows a contract sent from here when that one is the latest on the project', () => {
    expect(nextNumber(blanks, { p: 'NB-2026-047' }, [bayside, older])).toEqual({ next: 'NB-2026-047-SC-007', afterSent: bayside });
  });
  it('still follows an uploaded contract when that one is higher, and a sent one on another project changes nothing', () => {
    expect(nextNumber(blanks, { p: 'NB-2026-031' }, [bayside, older])).toEqual({ next: 'NB-2026-031-SC-023', after: 1 });
  });
  it('starts a project that only has sent contracts', () => {
    const first: Sent = { number: 'NB-2027-001-SC-001', project: 'NB-2027-001', to: 'Bayside Concrete Co.' };
    expect(nextNumber(blanks, { p: 'NB-2027-001' }, [first])).toEqual({ next: 'NB-2027-001-SC-002', afterSent: first });
  });
  it('knows a number that was already sent from here', () => {
    expect(sentWith([bayside, older], ' nb-2026-047-sc-006')).toBe(bayside);
    expect(sentWith([bayside, older], 'NB-2026-047-SC-007')).toBeUndefined();
    expect(sentWith([bayside], undefined)).toBeUndefined();
  });
});

describe('dates out of order', () => {
  const blanks = [blank('e', 'agreement_effective_date', ['2026-05-11']), blank('s', 'project_estimated_start_date', ['2026-06-01']), blank('c', 'project_estimated_end_date', ['2026-10-30'])];
  it('says nothing for Bayside: effective June 22, start July 13, completion November 20', () => {
    expect(dateWarnings(blanks, { e: '2026-06-22', s: '2026-07-13', c: '2026-11-20' })).toEqual([]);
    expect(dateWarnings(blanks, { s: '2026-07-13' })).toEqual([]);
  });
  it('completion before start, on the completion date', () => {
    const w = dateWarnings(blanks, { s: '2026-07-13', c: '2026-07-01' });
    expect(w.map((x) => x.blank.id)).toEqual(['c']);
  });
  it('work starting before the effective date, on the effective date (what "Today" gives in December)', () => {
    const w = dateWarnings(blanks, { e: '2026-12-09', s: '2026-07-13', c: '2026-11-20' });
    expect(w.map((x) => x.blank.id)).toEqual(['e']);
  });
});

describe('text kept from the starting contract', () => {
  it('lists what is always the same, and whether the uploaded contracts agree on it', () => {
    const blanks = [blank('a', 'buying_company_name', ['Northgate', 'Northgate'], 'fixed'), blank('b', 'selling_company_name', ['Palmetto', 'Gulfstream'], 'fixed'), blank('c', 'project_name', ['Lakewood', 'Riverside'])];
    expect(keptText(blanks, 1).map((k) => [k.blank.id, k.text, k.agreed])).toEqual([['a', 'Northgate', true], ['b', 'Gulfstream', false]]);
  });
});

describe('what a Word file hides', () => {
  const clean = new Uint8Array(readFileSync('docs/subcontract-palmetto-drywall.docx'));
  /** A copy of the contract with one of its inner files changed or added. */
  const withFile = (path: string, change: (xml: string) => string) => {
    const files = unzipSync(clean);
    files[path] = strToU8(change(files[path] ? strFromU8(files[path]) : ''));
    return zipSync(files);
  };
  it('finds nothing in the three contracts we were given', () => {
    for (const name of ['palmetto-drywall', 'gulfstream-mechanical', 'summit-ridge-electric']) expect(hiddenContent(new Uint8Array(readFileSync(`docs/subcontract-${name}.docx`)))).toEqual([]);
  });
  it('finds a tracked deletion: the deleted words are still in the file', () => {
    const tracked = withFile('word/document.xml', (xml) => xml.replace('</w:p>', '<w:del w:id="9" w:author="A"><w:r><w:delText>ten percent (10%)</w:delText></w:r></w:del></w:p>'));
    expect(hiddenContent(tracked)).toEqual(['tracked changes (text that was deleted is still inside the file)']);
  });
  it('finds comments, hidden text and macros', () => {
    expect(hiddenContent(withFile('word/comments.xml', () => '<w:comments><w:comment w:id="1"><w:p/></w:comment></w:comments>'))).toEqual(['comments']);
    expect(hiddenContent(withFile('word/header1.xml', (xml) => xml.replace('<w:rPr>', '<w:rPr><w:vanish/>')))).toEqual(['hidden text']);
    expect(hiddenContent(withFile('word/vbaProject.bin', () => 'x'))).toEqual(['macros']);
  });
  it('a link the reader can see is fine; a link to another file is not', () => {
    const rel = (type: string) => (xml: string) => xml.replace('</Relationships>', `<Relationship Id="rId99" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="file:///C:/other.docx" TargetMode="External"/></Relationships>`);
    expect(hiddenContent(withFile('word/_rels/document.xml.rels', rel('hyperlink')))).toEqual([]);
    expect(hiddenContent(withFile('word/_rels/document.xml.rels', rel('attachedTemplate')))).toEqual(['links to other files']);
  });
});
