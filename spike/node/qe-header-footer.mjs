// Q-E: replace text in header and footer and create a content control there, via the SDK only.
import { resolve } from 'node:path';
import { freshCopy, openDoc, attempt, j, OUT } from './common.mjs';

const { client, doc } = await openDoc(freshCopy('qe-copy.docx'));
const slot = (k) => ({ kind: 'story', storyType: 'headerFooterSlot', section: { kind: 'section', sectionId: 'section-0' }, headerFooterKind: k, variant: 'default' });
const part = (refId) => ({ kind: 'story', storyType: 'headerFooterPart', refId });
let anyOk = false;
try {
  console.log("== 1. default body-scoped search does NOT see the header (expect only the body table cell)");
  const b = await doc.query.match({ select: { type: 'text', pattern: 'NB-2026-047-SC-005' }, require: 'any' });
  console.log('   body matches: ' + b.items.map(i => `${i.address.nodeId}@${i.target.story.storyType}`).join(', '));

  console.log('\n== 2. HEADER: replace "NB-2026-047-SC-005" -> "NB-2026-051-SC-002"');
  const h = await doc.query.match({ in: slot('header'), select: { type: 'text', pattern: 'NB-2026-047-SC-005', caseSensitive: true }, require: 'exactlyOne' });
  console.log('   header match target: ' + j(h.items[0].target, 600));
  const r1 = await attempt("doc.replace({ target: <header match target>, text:'NB-2026-051-SC-002' })", async () => {
    const r = await doc.replace({ target: h.items[0].target, text: 'NB-2026-051-SC-002' }); console.log('     ' + j(r.receipt ?? r, 400)); return r;
  });
  anyOk ||= r1.ok;

  console.log('\n== 3. FOOTER: replace "Palmetto Drywall & Framing Co." -> "Bayside Concrete Co."');
  const f = await doc.query.match({ in: slot('footer'), select: { type: 'text', pattern: 'Palmetto Drywall & Framing Co.', caseSensitive: true }, require: 'exactlyOne' });
  console.log('   footer match target: ' + j(f.items[0].target, 600));
  console.log('   footer run styles: ' + j(f.items[0].blocks[0].runs.map(r => r.styles.effective), 400));
  const r2 = await attempt("doc.replace({ target: <footer match target>, text:'Bayside Concrete Co.' })", async () => {
    const r = await doc.replace({ target: f.items[0].target, text: 'Bayside Concrete Co.' }); console.log('     ' + j(r.receipt ?? r, 400)); return r;
  });
  anyOk ||= r2.ok;

  console.log('\n== 4. FOOTER: content control (tag selling_company_name) around the company name');
  const f2 = await doc.query.match({ in: part('rId10'), select: { type: 'text', pattern: 'Bayside Concrete Co.', caseSensitive: true }, require: 'first' });
  const r3 = await attempt("create.contentControl({ kind:'inline', controlType:'text', at:<footer selection>, tag:'selling_company_name' })", async () => {
    const r = await doc.create.contentControl({ kind: 'inline', controlType: 'text', at: f2.items[0].target, tag: 'selling_company_name' }); console.log('     ' + j(r)); return r;
  });
  anyOk ||= r3.ok;
  console.log('\n== 5. HEADER: content control (tag subcontract_number) around the new number');
  const h2 = await doc.query.match({ in: slot('header'), select: { type: 'text', pattern: 'NB-2026-051-SC-002', caseSensitive: true }, require: 'first' });
  const r4 = await attempt("create.contentControl({ kind:'inline', controlType:'text', at:<header selection>, tag:'subcontract_number' })", async () => {
    const r = await doc.create.contentControl({ kind: 'inline', controlType: 'text', at: h2.items[0].target, tag: 'subcontract_number' }); console.log('     ' + j(r)); return r;
  });
  anyOk ||= r4.ok;

  console.log('\n== 6. are header/footer controls listed and settable?');
  await attempt('contentControls.list({}) (body default)', async () => { const r = await doc.contentControls.list({}); console.log('     total=' + r.total + ' ' + r.items.map(c => c.properties.tag + '@' + c.id)); });
  for (const tag of ['selling_company_name', 'subcontract_number']) {
    await attempt(`selectByTag('${tag}') + text.setValue (footer value is deliberately unchanged -> expect NO_OP error)`, async () => {
      const r = await doc.contentControls.selectByTag({ tag }); console.log('     ' + r.items.map(c => `${c.id} story=${j(c.target?.story)} text=${c.text}`).join(' | ') || '     (no items)');
      if (r.items[0]) {
        const t = r.items[0].target;
        const v = await doc.contentControls.text.setValue({ target: t, value: tag === 'subcontract_number' ? 'NB-2026-051-SC-003' : 'Bayside Concrete Co.' });
        console.log('     setValue -> ' + j(v));
      }
    });
  }
  for (const k of ['header', 'footer']) console.log(`   ${k} text now: ` + JSON.stringify(await doc.getText({ in: slot(k) })));
  if (anyOk) await attempt('doc.save({ out: out/header-footer.docx })', () => doc.save({ out: resolve(OUT, 'header-footer.docx'), force: true }));
} finally {
  await doc.close({ discard: true });
  await client.dispose();
}
