// The known answer for the three contracts in docs/, written by reading the files by hand
// BEFORE the engine existed. The engine is scored against it; this file is the judge.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { readDocx } from '../src/engine/docxfile';
import { findBlanks } from '../src/engine/find';
import { emptyBlanks, proveOutput, staleInTitle, termDiffers, termReferences } from '../src/engine/checks';
import { applyWrites, planFill, SIGNING_LINE } from '../src/engine/fill';
import { dateLong, dateShort, moneyFigures, moneyWords, percentPhrase, readForm, writeForm } from '../src/engine/formats';
import type { Blank, CatalogField, CompareResult, RawDoc, Values } from '../src/engine/types';

const FILES = ['subcontract-palmetto-drywall.docx', 'subcontract-gulfstream-mechanical.docx', 'subcontract-summit-ridge-electric.docx'];
const catalog: CatalogField[] = JSON.parse(readFileSync('catalog.json', 'utf8')).merge_fields;
const load = (name: string): RawDoc => readDocx(name, new Uint8Array(readFileSync(`docs/${name}`)));
const docs = FILES.map(load);
const [palmetto] = docs;
const result: CompareResult = findBlanks(docs, catalog);

const part = (d: RawDoc, kind: string) => d.parts.filter((p) => p.kind === kind);
const byCode = (code: string): Blank => {
  const found = result.blanks.filter((b) => b.catalogCode === code);
  expect(found, `exactly one blank mapped to ${code}`).toHaveLength(1);
  return found[0];
};
/** The blank whose value in the Palmetto contract is `value`. */
const byPalmettoText = (text: string): Blank => {
  const found = result.blanks.filter((b) => b.places.some((p) => p.texts[0] === text));
  expect(found, `exactly one blank holding "${text}"`).toHaveLength(1);
  return found[0];
};
const forms = (b: Blank) => b.places.map((p) => `${p.partKind}:${p.paragraph}:${p.form}`).sort();
/** A result without its values: which blanks, of what kind, written where and how. */
const shape = (r: CompareResult) => r.blanks.map((b) => [b.catalogCode ?? '', b.label, b.kind, b.type, forms(b)]);
/** A copy of a contract with one whole piece of text replaced (the first piece that reads exactly `old`). */
const withPiece = (doc: RawDoc, old: string, text: string): RawDoc => {
  for (const p of doc.parts) {
    const piece = p.pieces.find((x) => x.text === old);
    if (piece) return applyWrites(doc, [{ blankId: '', part: p.path, partKind: p.kind, paragraph: piece.paragraph, start: piece.start, end: piece.end, oldText: old, newText: text }]);
  }
  throw new Error(`no piece reads "${old}"`);
};

describe('reading a Word file', () => {
  it('finds header, body and footer with their relationship ids', () => {
    for (const d of docs) {
      expect(d.parts.map((p) => p.kind)).toEqual(['header', 'body', 'footer']);
      expect(part(d, 'header')[0].refId).toBe('rId9');
      expect(part(d, 'footer')[0].refId).toBe('rId10');
      expect(part(d, 'body')[0].refId).toBeUndefined();
    }
  });
  it('reads 49 body paragraphs, table cells included', () => {
    for (const d of docs) expect(part(d, 'body')[0].paragraphs).toHaveLength(49);
    const body = part(palmetto, 'body')[0];
    expect(body.paragraphs[0].text).toBe('SUBCONTRACT AGREEMENT');
    expect(body.paragraphs[1].text).toBe('Metal Framing and Drywall Work');
    expect(body.paragraphs[14].text).toBe('CBC1261544');
    expect(body.paragraphs[14].cell).toEqual({ table: 0, row: 5, col: 1 });
    expect(body.paragraphs[13].text).toBe('Subcontractor License No.');
    expect(body.paragraphs[40].text).toBe('PALMETTO DRYWALL & FRAMING CO.');
    expect(body.paragraphs[48].text).toBe('Date: 05/11/2026');
  });
  it('counts a tab as one character, like SuperDoc does', () => {
    const header = part(palmetto, 'header')[0];
    expect(header.paragraphs[0].text).toBe('NORTHGATE BUILDERS, INC.\t\tSubcontract No. NB-2026-047-SC-005');
    expect(header.paragraphs[0].text.indexOf('NB-2026-047-SC-005')).toBe(42);
    expect(header.paragraphs[1].text).toBe('\tProject: Lakewood Elementary School Addition');
    expect(part(palmetto, 'footer')[0].paragraphs[0].text.startsWith('Palmetto Drywall & Framing Co.\tSubcontractor Initials: ________\tPage ')).toBe(true);
  });
  it('keeps piece offsets consistent with paragraph text', () => {
    for (const d of docs)
      for (const p of d.parts)
        for (const piece of p.pieces) expect(p.paragraphs[piece.paragraph].text.slice(piece.start, piece.end)).toBe(piece.text);
  });
  it('records formatting per piece', () => {
    const body = part(palmetto, 'body')[0];
    const name = body.pieces.filter((x) => x.text === 'Palmetto Drywall & Framing Co.');
    expect(name).toHaveLength(2);
    expect(name[0].format).not.toBe(name[1].format); // bold in the intro, not bold in the notices
    const scope = body.pieces.find((x) => x.text.startsWith('Cold-formed metal stud framing'))!;
    expect(scope.format).toMatch(/(^|;)i(;|$)/); // italic on
  });
  it('reads the file title', () => {
    expect(palmetto.title).toBe('Subcontract NB-2026-047-SC-005');
  });
});

describe('written forms', () => {
  it('writes sums in words exactly as the three contracts do', () => {
    expect(moneyWords(412750)).toBe('Four Hundred Twelve Thousand Seven Hundred Fifty and 00/100 Dollars');
    expect(moneyWords(956200)).toBe('Nine Hundred Fifty-Six Thousand Two Hundred and 00/100 Dollars');
    expect(moneyWords(1284500)).toBe('One Million Two Hundred Eighty-Four Thousand Five Hundred and 00/100 Dollars');
    expect(moneyWords(638000)).toBe('Six Hundred Thirty-Eight Thousand and 00/100 Dollars');
    expect(moneyWords(1000000.5)).toBe('One Million and 50/100 Dollars');
    expect(moneyWords(19)).toBe('Nineteen and 00/100 Dollars');
  });
  it('writes figures, dates and percentages', () => {
    expect(moneyFigures(638000)).toBe('$638,000.00');
    expect(moneyFigures(1284500)).toBe('$1,284,500.00');
    expect(dateLong('2026-07-13')).toBe('July 13, 2026');
    expect(dateLong('2026-06-01')).toBe('June 1, 2026');
    expect(dateShort('2026-07-13')).toBe('07/13/2026');
    expect(percentPhrase(5)).toBe('five percent (5%)');
    expect(percentPhrase(10)).toBe('ten percent (10%)');
  });
  it('recognises the forms it writes', () => {
    expect(readForm('May 11, 2026')).toEqual({ form: 'dateLong', type: 'date', canonical: '2026-05-11' });
    expect(readForm('05/11/2026')).toEqual({ form: 'dateShort', type: 'date', canonical: '2026-05-11' });
    expect(readForm('$412,750.00')).toEqual({ form: 'moneyFigures', type: 'currency', canonical: '412750.00' });
    expect(readForm('Four Hundred Twelve Thousand Seven Hundred Fifty and 00/100 Dollars')).toEqual({ form: 'moneyWords', type: 'currency', canonical: '412750.00' });
    expect(readForm('five percent (5%)')).toEqual({ form: 'percentPhrase', type: 'percent', canonical: '5' });
    expect(readForm('Palmetto Drywall & Framing Co.')).toBeNull();
    expect(readForm('NB-2026-047')).toBeNull();
    expect(readForm('CBC1261544')).toBeNull();
  });
  it('round-trips', () => {
    expect(writeForm('dateLong', '2026-11-20')).toBe('November 20, 2026');
    expect(writeForm('dateShort', '2026-11-20')).toBe('11/20/2026');
    expect(writeForm('moneyFigures', '638000.00')).toBe('$638,000.00');
    expect(writeForm('moneyFigures', '638000')).toBe('$638,000.00');
    expect(writeForm('moneyWords', '638000.00')).toBe('Six Hundred Thirty-Eight Thousand and 00/100 Dollars');
    expect(writeForm('percentPhrase', '5')).toBe('five percent (5%)');
    expect(writeForm('upper', 'Bayside Concrete Co.')).toBe('BAYSIDE CONCRETE CO.');
    expect(writeForm('asTyped', 'Luis Ferreira')).toBe('Luis Ferreira');
  });
});

describe('finding the blanks in the three contracts', () => {
  it('accepts them as the same contract', () => {
    expect(result.ok).toBe(true);
    expect(result.docs).toEqual(FILES);
    expect(result.textDifferences).toEqual([]);
  });
  it('finds 23 things written in 39 places', () => {
    expect(result.blanks).toHaveLength(23);
    expect(result.blanks.flatMap((b) => b.places)).toHaveLength(39);
    expect(new Set(result.blanks.map((b) => b.id)).size).toBe(23);
    const count = (kind: string) => result.blanks.filter((b) => b.kind === kind).length;
    expect([count('blank'), count('term'), count('signing'), count('fixed')]).toEqual([16, 1, 2, 4]);
    // ids follow the document: header first, then the body, then the footer
    expect(result.blanks.map((b) => b.id)).toEqual(result.blanks.map((_, i) => `b${i + 1}`));
    expect(result.blanks[0].places[0].partKind).toBe('header');
  });
  it('every place points at the right text in every contract', () => {
    for (const b of result.blanks)
      for (const place of b.places)
        docs.forEach((d, i) => {
          const p = d.parts.find((x) => x.path === place.part)!;
          expect(p.paragraphs[place.paragraph].text.slice(place.ranges[i].start, place.ranges[i].end)).toBe(place.texts[i]);
        });
  });

  it('subcontractor name: four places, one UPPERCASE, one in the footer', () => {
    const b = byCode('selling_company_name');
    expect(b.kind).toBe('blank');
    expect(b.values).toEqual(['Palmetto Drywall & Framing Co.', 'Gulfstream Mechanical Services, Inc.', 'Summit Ridge Electric, LLC']);
    expect(forms(b)).toEqual(['body:2:asTyped', 'body:33:asTyped', 'body:40:upper', 'footer:0:asTyped']);
  });
  it('subcontractor address, license, signer and title', () => {
    expect(forms(byCode('selling_company_issuing_office_address'))).toEqual(['body:2:asTyped', 'body:33:asTyped']);
    expect(byCode('selling_company_issuing_office_address').values[2]).toBe('410 Industrial Parkway, Unit B, Brandon, FL 33511');
    expect(forms(byCode('selling_company_license_number'))).toEqual(['body:14:asTyped']);
    expect(forms(byCode('selling_company_default_signer_name'))).toEqual(['body:33:asTyped', 'body:44:asTyped']);
    expect(byCode('selling_company_default_signer_name').values).toEqual(['Angela Brooks-Whitfield', 'Thomas J. Oyelaran', 'Maria L. Santos']);
    expect(forms(byCode('selling_company_default_signer_title'))).toEqual(['body:47:asTyped']);
    expect(byCode('selling_company_default_signer_title').values).toEqual(['Managing Member', 'Chief Executive Officer', 'President']);
  });
  it('project details, including the name inside the header', () => {
    const name = byCode('project_name');
    expect(forms(name)).toEqual(['body:17:asTyped', 'body:4:asTyped', 'header:1:asTyped']);
    expect(name.values).toEqual(['Lakewood Elementary School Addition', 'Riverside Medical Office Building', 'Riverside Medical Office Building']);
    const headerPlace = name.places.find((p) => p.partKind === 'header')!;
    expect(headerPlace.ranges[0]).toEqual({ start: 10, end: 45 }); // after "\tProject: "
    expect(headerPlace.refId).toBe('rId9');
    expect(forms(byCode('project_number'))).toEqual(['body:6:asTyped']);
    expect(forms(byCode('project_location_address'))).toEqual(['body:17:asTyped', 'body:8:asTyped']);
    expect(forms(byCode('project_owner_name'))).toEqual(['body:10:asTyped', 'body:17:asTyped']);
  });
  it('subcontract number: the table and inside the header text', () => {
    const b = byCode('scope_contract_number');
    expect(forms(b)).toEqual(['body:12:asTyped', 'header:0:asTyped']);
    expect(b.places.find((p) => p.partKind === 'header')!.ranges[0]).toEqual({ start: 42, end: 60 });
    // the project number is NOT also found inside the subcontract number
    expect(byCode('project_number').places).toHaveLength(1);
  });
  it('contract sum: one blank written in words and in figures', () => {
    const b = byCode('scope_amount');
    expect(b.type).toBe('currency');
    expect(b.values).toEqual(['412750.00', '956200.00', '1284500.00']);
    expect(forms(b)).toEqual(['body:21:moneyFigures', 'body:21:moneyWords']);
    expect(result.blanks.filter((x) => x.catalogCode === 'scope_amount_in_words')).toHaveLength(0);
  });
  it('dates: effective, start and completion are three blanks', () => {
    const eff = byCode('agreement_effective_date');
    expect(eff.values).toEqual(['2026-05-11', '2026-03-09', '2026-03-02']);
    expect(forms(eff)).toEqual(['body:2:dateLong']);
    expect(byCode('project_estimated_start_date').values).toEqual(['2026-06-01', '2026-04-20', '2026-04-06']);
    expect(byCode('project_estimated_end_date').values).toEqual(['2026-10-30', '2027-01-15', '2026-12-18']);
    expect(forms(byCode('project_estimated_start_date'))).toEqual(['body:23:dateLong']);
    expect(forms(byCode('project_estimated_end_date'))).toEqual(['body:23:dateLong']);
  });
  it('each party has its own signing date: they may sign on different days', () => {
    const signing = result.blanks.filter((b) => b.kind === 'signing');
    expect(signing.map((b) => b.label)).toEqual(['Contractor Signing Date', 'Subcontractor Signing Date']);
    expect(signing.map(forms)).toEqual([['body:46:dateShort'], ['body:48:dateShort']]);
    for (const b of signing) {
      expect(b.catalogCode).toBeUndefined();
      expect(b.type).toBe('date');
    }
    // the effective date is the same day in these contracts and is still its own blank
    expect(byCode('agreement_effective_date').places).toHaveLength(1);
  });
  it('retainage is a term, not a blank', () => {
    const b = byCode('retainage_percent');
    expect(b.kind).toBe('term');
    expect(b.type).toBe('percent');
    expect(b.values).toEqual(['5', '10', '10']);
    expect(forms(b)).toEqual(['body:26:percentPhrase']);
    expect(result.blanks.filter((x) => x.kind === 'term')).toHaveLength(1);
  });
  it('scope: the description paragraph and the line under the title', () => {
    const desc = byCode('scope_description');
    expect(desc.type).toBe('long_text');
    expect(forms(desc)).toEqual(['body:18:asTyped']);
    expect(forms(byPalmettoText('Metal Framing and Drywall Work'))).toEqual(['body:1:asTyped']);
  });
  it('labels are plain words, never field codes', () => {
    for (const b of result.blanks) {
      expect(b.label.trim().length).toBeGreaterThan(2);
      expect(b.label).not.toMatch(/_/);
      expect(b.label).not.toMatch(/merge|field|variable|template/i);
    }
    expect(byCode('project_number').label).toBe('Project Number');
    expect(byCode('selling_company_license_number').label).toMatch(/license/i);
  });
  it('leaves legal numbers alone', () => {
    const all = result.blanks.flatMap((b) => b.places.flatMap((p) => p.texts)).join(' | ');
    for (const legal of ['$1,000,000', '$2,000,000', 'seven (7)', 'ten (10)', 'thirty (30)', '25th', 'Hillsborough', 'Florida Statutes'])
      expect(all).not.toContain(legal);
  });
  it('finds Northgate\'s own details and suggests them as always the same', () => {
    const name = byCode('buying_company_name');
    expect(name.kind).toBe('fixed');
    expect(name.values).toEqual(['Northgate Builders, Inc.', 'Northgate Builders, Inc.', 'Northgate Builders, Inc.']);
    expect(forms(name)).toEqual(['body:2:asTyped', 'body:33:asTyped', 'body:39:upper', 'header:0:upper']);
    expect(name.places.find((p) => p.partKind === 'header')!.ranges[0]).toEqual({ start: 0, end: 24 });
    const address = byCode('buying_company_issuing_office_address');
    expect(forms(address)).toEqual(['body:2:asTyped', 'body:33:asTyped']);
    expect(address.values[0]).toBe('1450 Harbor Point Drive, Suite 300, Tampa, FL 33602');
    const signer = byCode('buying_company_default_signer_name');
    expect(forms(signer)).toEqual(['body:33:asTyped', 'body:43:asTyped']);
    expect(signer.values[0]).toBe('Daniel R. Whitaker');
    const title = byCode('buying_company_default_signer_title');
    expect(forms(title)).toEqual(['body:45:asTyped']);
    expect(title.values[0]).toBe('Vice President of Operations');
    expect(result.blanks.filter((b) => b.kind === 'fixed').map((b) => b.catalogCode)).toEqual([name, address, signer, title].map((b) => b.catalogCode));
    // "President" (one subcontractor's title) is not found inside "Vice President of Operations"
    expect(forms(byCode('selling_company_default_signer_title'))).toEqual(['body:47:asTyped']);
  });
});

describe('one contract is enough', () => {
  it.each(FILES.map((file, i) => [file, i] as const))('%s alone gives the same blanks in the same places', (_file, i) => {
    const one = findBlanks([docs[i]], catalog);
    expect(one.ok).toBe(true);
    expect(one.docs).toEqual([FILES[i]]);
    expect(one.textDifferences).toEqual([]);
    expect(shape(one)).toEqual(shape(result));
    one.blanks.forEach((b, k) => {
      expect(b.id).toBe(result.blanks[k].id);
      expect(b.values).toEqual([result.blanks[k].values[i]]);
      b.places.forEach((p, n) => {
        expect(p.texts).toEqual([result.blanks[k].places[n].texts[i]]);
        expect(p.ranges).toEqual([result.blanks[k].places[n].ranges[i]]);
      });
    });
  });
  it('two contracts on the same project: the project and retainage are still found, though both agree on them', () => {
    const riverside = findBlanks([docs[1], docs[2]], catalog);
    expect(riverside.ok).toBe(true);
    expect(riverside.textDifferences).toEqual([]);
    expect(shape(riverside)).toEqual(shape(result));
    const code = (c: string) => riverside.blanks.find((b) => b.catalogCode === c)!;
    expect(code('retainage_percent')).toMatchObject({ kind: 'term', values: ['10', '10'] });
    expect(code('project_name')).toMatchObject({ kind: 'blank', values: ['Riverside Medical Office Building', 'Riverside Medical Office Building'] });
    expect(code('project_number')).toMatchObject({ kind: 'blank', values: ['NB-2026-031', 'NB-2026-031'] });
    expect(code('scope_contract_number').values).toEqual(['NB-2026-031-SC-022', 'NB-2026-031-SC-014']);
  });
  it('a value that is also a word of the legal text is not marked there ("Owner" as a signer\'s title)', () => {
    // "Owner" is all over the legal text: "(“Owner”)", "acceptance of the Project by Owner"
    const one = findBlanks([withPiece(palmetto, 'Managing Member', 'Owner')], catalog);
    expect(shape(one)).toEqual(shape(result));
    expect(one.blanks.find((b) => b.catalogCode === 'selling_company_default_signer_title')!.values).toEqual(['Owner']);
  });
  it('a company\'s own details that differ between contracts are a blank, not "always the same"', () => {
    // the same contract twice, but Northgate's signer changed in between
    const r = findBlanks([palmetto, withPiece(withPiece(palmetto, 'Daniel R. Whitaker', 'Erin Castellanos'), 'Daniel R. Whitaker', 'Erin Castellanos')], catalog);
    expect(r.textDifferences).toEqual([]);
    const signer = r.blanks.find((b) => b.catalogCode === 'buying_company_default_signer_name')!;
    expect(signer).toMatchObject({ kind: 'blank', values: ['Daniel R. Whitaker', 'Erin Castellanos'] });
    expect(forms(signer)).toEqual(['body:33:asTyped', 'body:43:asTyped']);
    expect(r.blanks.filter((b) => b.kind === 'fixed')).toHaveLength(3);
  });
  it('two subcontractors whose names start with the same word are still one blank, not a wording difference', () => {
    const name = byCode('selling_company_name');
    const values: Values = Object.fromEntries(result.blanks.filter((b) => b.kind !== 'signing').map((b) => [b.id, b.values[1]]));
    values[name.id] = 'Palmetto Mechanical, Inc.';
    // Gulfstream's contract as it was, with only the subcontractor's name changed (signing dates kept)
    const renamed = applyWrites(docs[1], planFill(result, 1, values).filter((w) => w.blankId === name.id));
    const r = findBlanks([palmetto, renamed], catalog);
    expect(r.textDifferences).toEqual([]);
    expect(shape(r)).toEqual(shape(result));
    expect(r.blanks.find((b) => b.catalogCode === 'selling_company_name')!.values).toEqual(['Palmetto Drywall & Framing Co.', 'Palmetto Mechanical, Inc.']);
  });
});

describe('contracts that are not the same contract', () => {
  it('needs at least one file', () => {
    const r = findBlanks([], catalog);
    expect(r.ok).toBe(false);
    expect(r.problem).toBeTruthy();
    expect(r.blanks).toEqual([]);
  });
  it('refuses files with a different structure, in plain words', () => {
    const body = palmetto.parts.find((p) => p.kind === 'body')!;
    const shorter: RawDoc = {
      ...palmetto,
      name: 'shorter.docx',
      parts: palmetto.parts.map((p) => (p === body ? { ...p, paragraphs: p.paragraphs.slice(0, 40), pieces: p.pieces.filter((x) => x.paragraph < 40) } : p)),
    };
    const r = findBlanks([palmetto, shorter], catalog);
    expect(r.ok).toBe(false);
    expect(r.problem).toMatch(/same/i);
    expect(r.blanks).toEqual([]);
  });
  it('reports a changed legal sentence as a text difference, not a blank', () => {
    const body = palmetto.parts.find((p) => p.kind === 'body')!;
    const edit = (s: string) => s.replace('within seven (7) calendar days', 'within fourteen (14) calendar days');
    const edited: RawDoc = {
      ...palmetto,
      name: 'edited.docx',
      parts: palmetto.parts.map((p) =>
        p === body
          ? {
              ...p,
              paragraphs: p.paragraphs.map((x) => ({ ...x, text: edit(x.text) })),
              pieces: p.pieces.map((x) => {
                const text = edit(x.text);
                return { ...x, text, end: x.start + text.length };
              }),
            }
          : p,
      ),
    };
    const r = findBlanks([palmetto, edited], catalog);
    expect(r.ok).toBe(true);
    expect(r.textDifferences).toHaveLength(1);
    expect(r.textDifferences[0].paragraph).toBe(24);
    // the blanks are the usual ones, and none of them is in that sentence
    expect(shape(r)).toEqual(shape(result));
    expect(r.blanks.flatMap((b) => b.places).filter((p) => p.partKind === 'body' && p.paragraph === 24)).toEqual([]);
  });
});

describe('filling in Bayside Concrete', () => {
  const v: Values = {};
  const set = (b: Blank, value: string) => (v[b.id] = value);
  set(byCode('selling_company_name'), 'Bayside Concrete Co.');
  set(byCode('selling_company_issuing_office_address'), '5100 Gandy Blvd, Tampa, FL 33611');
  set(byCode('selling_company_license_number'), 'CGC1533310');
  set(byCode('selling_company_default_signer_name'), 'Luis Ferreira');
  set(byCode('selling_company_default_signer_title'), 'Owner');
  set(byCode('project_name'), 'Lakewood Elementary School Addition');
  set(byCode('project_number'), 'NB-2026-047');
  set(byCode('project_location_address'), '8800 Lakewood Ranch Road, Sarasota, FL 34240');
  set(byCode('project_owner_name'), 'Coastal County School Board');
  set(byCode('scope_contract_number'), 'NB-2026-047-SC-006'); // test value; the real sequence is unknown
  set(byCode('agreement_effective_date'), '2026-06-22'); // test value; the brief gives none
  set(byCode('project_estimated_start_date'), '2026-07-13');
  set(byCode('project_estimated_end_date'), '2026-11-20');
  set(byCode('scope_amount'), '638000.00');
  set(byCode('retainage_percent'), '5');
  set(byCode('scope_description'), 'Concrete foundations and slab on grade.');
  set(byCode('scope_name'), 'Concrete Work');

  const outputs = docs.map((d, i) => applyWrites(d, planFill(result, i, v)));
  const bodyText = (d: RawDoc) => d.parts.find((p) => p.kind === 'body')!.paragraphs.map((p) => p.text);

  it('plans one write per place', () => {
    for (let i = 0; i < docs.length; i++) expect(planFill(result, i, v)).toHaveLength(30);
  });
  it('writes each value in the right form everywhere', () => {
    const body = bodyText(outputs[0]);
    expect(body[1]).toBe('Concrete Work');
    expect(body[2]).toBe(
      'This Subcontract Agreement (the “Subcontract”) is entered into as of June 22, 2026 (the “Effective Date”) by and between Northgate Builders, Inc., a Florida corporation with offices at 1450 Harbor Point Drive, Suite 300, Tampa, FL 33602 (“Contractor”), and Bayside Concrete Co., with offices at 5100 Gandy Blvd, Tampa, FL 33611 (“Subcontractor”).',
    );
    expect(body[14]).toBe('CGC1533310');
    expect(body[18]).toBe('Concrete foundations and slab on grade.');
    expect(body[21]).toBe(
      '2.1 Contractor shall pay Subcontractor for the full and proper performance of the Work the sum of Six Hundred Thirty-Eight Thousand and 00/100 Dollars ($638,000.00) (the “Contract Sum”), subject to additions and deductions by written Change Order.',
    );
    expect(body[23]).toBe('3.1 Subcontractor shall commence the Work on July 13, 2026 and shall achieve Substantial Completion of the Work no later than November 20, 2026. Time is of the essence.');
    expect(body[26]).toContain('less retainage of five percent (5%) of each approved application.');
    expect(body[33]).toContain('Notices to Subcontractor shall be sent to Luis Ferreira, Bayside Concrete Co., 5100 Gandy Blvd, Tampa, FL 33611.');
    expect(body[40]).toBe('BAYSIDE CONCRETE CO.');
    expect(body[44]).toBe('Name: Luis Ferreira');
    expect(body[47]).toBe('Title: Owner');
  });
  it('leaves the signature dates as a line to fill in by hand', () => {
    const body = bodyText(outputs[0]);
    expect(SIGNING_LINE).toMatch(/^_+$/);
    expect(body[46]).toBe(`Date: ${SIGNING_LINE}`);
    expect(body[48]).toBe(`Date: ${SIGNING_LINE}`);
  });
  it('writes the header and the footer', () => {
    const header = outputs[0].parts.find((p) => p.kind === 'header')!.paragraphs.map((p) => p.text);
    expect(header).toEqual(['NORTHGATE BUILDERS, INC.\t\tSubcontract No. NB-2026-047-SC-006', '\tProject: Lakewood Elementary School Addition']);
    expect(outputs[0].parts.find((p) => p.kind === 'footer')!.paragraphs[0].text.startsWith('Bayside Concrete Co.\tSubcontractor Initials: ________\tPage ')).toBe(true);
  });
  it('gives the same contract from one uploaded contract as from three', () => {
    const CODES: Record<string, string> = Object.fromEntries(result.blanks.filter((b) => b.catalogCode && v[b.id]).map((b) => [b.catalogCode!, v[b.id]]));
    FILES.forEach((_, i) => {
      const one = findBlanks([docs[i]], catalog);
      const values: Values = Object.fromEntries(one.blanks.filter((b) => CODES[b.catalogCode ?? '']).map((b) => [b.id, CODES[b.catalogCode!]]));
      const out = applyWrites(docs[i], planFill(one, 0, values));
      expect(out.parts.map((p) => p.paragraphs.map((x) => x.text))).toEqual(outputs[0].parts.map((p) => p.paragraphs.map((x) => x.text)));
    });
  });
  it('gives the same contract whichever file Renee starts from', () => {
    for (const o of outputs.slice(1))
      for (const kind of ['header', 'body', 'footer'])
        expect(o.parts.find((p) => p.kind === kind)!.paragraphs.map((p) => p.text)).toEqual(outputs[0].parts.find((p) => p.kind === kind)!.paragraphs.map((p) => p.text));
  });
  it('keeps the formatting of the place it writes into', () => {
    const src = docs[0].parts.find((p) => p.kind === 'body')!;
    const out = outputs[0].parts.find((p) => p.kind === 'body')!;
    const fmt = (p: typeof src, text: string) => p.pieces.filter((x) => x.text === text).map((x) => x.format);
    expect(fmt(out, 'Bayside Concrete Co.')).toEqual(fmt(src, 'Palmetto Drywall & Framing Co.'));
    expect(fmt(out, 'BAYSIDE CONCRETE CO.')).toEqual(fmt(src, 'PALMETTO DRYWALL & FRAMING CO.'));
    expect(out.pieces.length).toBe(src.pieces.length);
  });
  it('changes nothing outside the places it writes', () => {
    const src = bodyText(docs[0]);
    const out = bodyText(outputs[0]);
    const touched = new Set(planFill(result, 0, v).filter((w) => w.partKind === 'body').map((w) => w.paragraph));
    src.forEach((text, i) => {
      if (!touched.has(i)) expect(out[i]).toBe(text);
    });
    expect(touched.size).toBe(19);
  });
  it('refuses to plan a fill with a value missing, naming the blank in plain words', () => {
    const missing = { ...v };
    delete missing[byCode('retainage_percent').id];
    expect(() => planFill(result, 0, missing)).toThrow(/retainage/i);
  });
});

describe('a term is compared with the same project first', () => {
  const retainage = byCode('retainage_percent');
  const project = byCode('project_number');
  it('Bayside is on Lakewood: the reference is Palmetto at 5%, not the 10% of the other project', () => {
    const refs = termReferences(result.blanks, retainage, { [project.id]: 'NB-2026-047' });
    expect(refs).toEqual([
      { doc: 0, value: '5', sameProject: true },
      { doc: 1, value: '10', sameProject: false },
      { doc: 2, value: '10', sameProject: false },
    ]);
    expect(termDiffers(refs, '5')).toBe(false);
    expect(termDiffers(refs, '10')).toBe(true);
    expect(termDiffers(refs, undefined)).toBe(false);
  });
  it('on the other project the reference is 10%, from both contracts', () => {
    const refs = termReferences(result.blanks, retainage, { [project.id]: 'nb-2026-031 ' });
    expect(refs.filter((r) => r.sameProject).map((r) => r.value)).toEqual(['10', '10']);
    expect(termDiffers(refs, '5')).toBe(true);
  });
  it('a project with no earlier contract flags nothing, and no project chosen means no reference', () => {
    expect(termDiffers(termReferences(result.blanks, retainage, { [project.id]: 'NB-2027-001' }), '10')).toBe(false);
    expect(termReferences(result.blanks, retainage, {}).some((r) => r.sameProject)).toBe(false);
  });
  it('a blank marked "always the same" is left out of the fill plan', () => {
    const title = byCode('selling_company_default_signer_title');
    const asFixed = { ...result, blanks: result.blanks.map((b) => (b.id === title.id ? { ...b, kind: 'fixed' as const } : b)) };
    const values = Object.fromEntries(result.blanks.map((b) => [b.id, b.values[0]]));
    delete values[title.id];
    expect(planFill(asFixed, 0, values)).toHaveLength(29);
  });
});

describe('the proof before sending', () => {
  const values: Values = Object.fromEntries(result.blanks.filter((b) => b.kind !== 'signing').map((b) => [b.id, b.values[0]]));
  values[byCode('selling_company_name').id] = 'Bayside Concrete Co.';
  values[byCode('scope_amount').id] = '638000.00';
  values[byCode('scope_contract_number').id] = 'NB-2026-047-SC-006';
  const source = docs[1]; // start from Gulfstream, a contract on the other project
  const writes = planFill(result, 1, values);
  const good = applyWrites(source, writes);
  const tamper = (edit: (text: string) => string, format?: (f: string) => string): RawDoc => ({
    ...good,
    parts: good.parts.map((p) => {
      if (p.kind !== 'body') return p;
      const pieces = p.pieces.map((x) => ({ ...x, text: edit(x.text), format: format && x.text.includes('calendar days') ? format(x.format) : x.format }));
      return { ...p, pieces, paragraphs: p.paragraphs.map((x) => ({ ...x, text: edit(x.text) })) };
    }),
  });

  it('passes when only the blanks changed, and says how much it compared', () => {
    const proof = proveOutput(source, good, writes);
    expect(proof.ok).toBe(true);
    expect(proof.placesRead).toBe(30);
    expect(proof.compared).toBe(3593); // every character of the Gulfstream contract that is not in a blank
    expect(proof.differences).toEqual([]);
  });
  it('catches one changed word in a legal sentence', () => {
    const proof = proveOutput(source, tamper((s) => s.replace('seven (7) calendar days', 'fourteen (14) calendar days')), writes);
    expect(proof.ok).toBe(false);
    expect(proof.differences).toHaveLength(1);
    expect(proof.differences[0]).toMatchObject({ what: 'text', paragraph: 24 });
  });
  it('catches a change of formatting with the words untouched', () => {
    const proof = proveOutput(source, tamper((s) => s, (f) => f + ';b'), writes);
    expect(proof.ok).toBe(false);
    expect(proof.differences[0]).toMatchObject({ what: 'formatting', paragraph: 24 });
  });
  it('catches a blank that does not hold the planned value', () => {
    const proof = proveOutput(source, tamper((s) => s.replace('BAYSIDE CONCRETE CO.', 'BAYSIDE CONCRETE CO,')), writes);
    expect(proof.ok).toBe(false);
    expect(proof.badPlaces).toHaveLength(1);
  });
  it('catches a missing paragraph', () => {
    const shorter = { ...good, parts: good.parts.map((p) => (p.kind === 'body' ? { ...p, paragraphs: p.paragraphs.slice(0, 48) } : p)) };
    expect(proveOutput(source, shorter, writes).differences[0].what).toBe('structure');
  });
  it('lists what is still empty, and old values left in the file title', () => {
    const missing = { ...values };
    delete missing[byCode('retainage_percent').id];
    delete missing[byCode('selling_company_name').id];
    expect(emptyBlanks(result.blanks, missing).map((b) => b.label)).toEqual(['Subcontractor Name', 'Retainage']);
    expect(emptyBlanks(result.blanks, values)).toEqual([]);
    // the old contract number, and the other project's number inside it
    expect(staleInTitle('Subcontract NB-2026-031-SC-022', result.blanks, values).sort()).toEqual(['NB-2026-031', 'NB-2026-031-SC-022']);
    expect(staleInTitle('Subcontract NB-2026-047-SC-006', result.blanks, values)).toEqual([]);
  });
});
