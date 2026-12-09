// Q-B: create inline text content controls around existing values, save out/template.docx.
import { resolve } from 'node:path';
import { freshCopy, openDoc, attempt, j, OUT } from './common.mjs';

async function findOne(doc, pattern, within) {
  const r = await doc.query.match({ select: { type: 'text', pattern, mode: 'contains', caseSensitive: true }, require: 'first', ...(within ? { within } : {}) });
  return r.items[0];
}

const { client, doc } = await openDoc(freshCopy('qb-copy.docx'));
try {
  console.log('== 1. selling_company_name around the bold "Palmetto Drywall & Framing Co." in the intro paragraph');
  const intro = await findOne(doc, 'Palmetto Drywall & Framing Co.', { kind: 'block', nodeType: 'paragraph', nodeId: '00000003' });
  console.log('   match target: ' + j(intro.target));
  console.log('   run styles at match: ' + j(intro.blocks[0].runs.map(r => ({ text: r.text, eff: r.styles.effective })), 600));
  await attempt("create.contentControl({ kind:'inline', controlType:'text', at, tag:'selling_company_name' })", async () => {
    console.log('     ' + j(await doc.create.contentControl({ kind: 'inline', controlType: 'text', at: intro.target, tag: 'selling_company_name', alias: 'Selling company name' })));
  });

  console.log('\n== 2. selling_company_license_number around "CBC1261544" (table cell)');
  const lic = await findOne(doc, 'CBC1261544');
  console.log('   match target: ' + j(lic.target));
  await attempt("create.contentControl({ kind:'inline', controlType:'text', at, tag:'selling_company_license_number' })", async () => {
    console.log('     ' + j(await doc.create.contentControl({ kind: 'inline', controlType: 'text', at: lic.target, tag: 'selling_company_license_number', alias: 'License number' })));
  });

  console.log('\n== 3. scope_description: inline control around the whole italic paragraph text');
  const scopeBlock = (await doc.blocks.list({ nodeIds: ['00000013'], includeText: true })).blocks[0];
  console.log('   scope paragraph text length=' + scopeBlock.text.length);
  const scopeSel = { kind: 'selection', start: { kind: 'text', blockId: '00000013', offset: 0 }, end: { kind: 'text', blockId: '00000013', offset: scopeBlock.text.length } };
  await attempt("create.contentControl({ kind:'inline', controlType:'text', at: whole paragraph, tag:'scope_description' })", async () => {
    console.log('     ' + j(await doc.create.contentControl({ kind: 'inline', controlType: 'text', at: scopeSel, tag: 'scope_description', alias: 'Scope description' })));
  });

  console.log('\n== controls now in the document (contentControls.list)');
  const cl = await doc.contentControls.list({});
  for (const c of cl.items) console.log(`   id=${c.id} kind=${c.kind} type=${c.controlType} tag=${c.properties.tag} text=${JSON.stringify(c.text).slice(0, 90)}`);
  console.log('\n== text around the controls after wrapping (must be unchanged)');
  for (const id of ['00000003', '00000013']) console.log('   ' + id + ': ' + (await doc.blocks.list({ nodeIds: [id], includeText: true })).blocks[0].text.slice(0, 400));

  const out = resolve(OUT, 'template.docx');
  await attempt(`doc.save({ out: '${out}', force: true })`, () => doc.save({ out, force: true }));
} finally {
  await doc.close({ discard: true });
}

console.log('\n== 4. alternative for scope: BLOCK content control around the paragraph (separate session, not saved)');
const s2 = await client.open({ doc: freshCopy('qb-copy-block.docx') });
try {
  await attempt("contentControls.wrap({ kind:'block', target:{kind:'block',nodeType:'paragraph',nodeId:'00000013'}, tag })", async () => {
    console.log('     ' + j(await s2.contentControls.wrap({ kind: 'block', controlType: 'text', target: { kind: 'block', nodeType: 'paragraph', nodeId: '00000013' }, tag: 'scope_description' })));
  });
  await attempt("create.contentControl({ kind:'block', target:{kind:'block',nodeType:'paragraph',nodeId:'00000013'}, tag })", async () => {
    console.log('     ' + j(await s2.create.contentControl({ kind: 'block', controlType: 'text', target: { kind: 'block', nodeType: 'paragraph', nodeId: '00000013' }, tag: 'scope_description' })));
  });
  await attempt("create.contentControl({ kind:'block', at: selection over the whole paragraph, tag })", async () => {
    const sel = { kind: 'selection', start: { kind: 'text', blockId: '00000013', offset: 0 }, end: { kind: 'text', blockId: '00000013', offset: 231 } };
    console.log('     ' + j(await s2.create.contentControl({ kind: 'block', controlType: 'text', at: sel, tag: 'scope_description' })));
  });
  const cl2 = await s2.contentControls.list({});
  for (const c of cl2.items) console.log(`   id=${c.id} kind=${c.kind} type=${c.controlType} tag=${c.properties.tag} text=${JSON.stringify(c.text).slice(0, 90)}`);
} finally {
  await s2.close({ discard: true });
  await client.dispose();
}
