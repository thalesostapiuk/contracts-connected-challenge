// Q-C: open out/template.docx (from qb-fields.mjs), set the three controls, plain replace of the date,
// save out/filled-with-controls.docx, then export a flattened copy out/filled-flat.docx.
import { copyFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { openDoc, attempt, j, OUT } from './common.mjs';

const tpl = resolve(OUT, 'template.docx');
if (!existsSync(tpl)) { console.error('Run node qb-fields.mjs first'); process.exit(1); }
const work = resolve(OUT, 'qc-copy.docx'); copyFileSync(tpl, work);

const VALUES = {
  selling_company_name: 'Bayside Concrete Co.',
  selling_company_license_number: 'CGC1533310',
  scope_description: 'Concrete foundations and slab on grade.',
};
const { client, doc } = await openDoc(work);
try {
  for (const [tag, value] of Object.entries(VALUES)) {
    const sel = await doc.contentControls.selectByTag({ tag });
    console.log(`selectByTag('${tag}') -> ` + j(sel, 300));
    const item = sel.items[0];
    await attempt(`contentControls.text.setValue({ target:{kind:'${item.kind}',nodeType:'sdt',nodeId:'${item.id}'}, value:'${value}' })`, async () => {
      console.log('     ' + j(await doc.contentControls.text.setValue({ target: item.target ?? { kind: item.kind, nodeType: 'sdt', nodeId: item.id }, value })));
    });
  }

  console.log('\nplain replace "May 11, 2026" -> "June 22, 2026" (no content control)');
  const m = await doc.query.match({ select: { type: 'text', pattern: 'May 11, 2026', caseSensitive: true }, require: 'any' });
  console.log(`   matches: ${m.total} in blocks ${m.items.map(i => i.address.nodeId)}`);
  for (const it of m.items) {
    await attempt(`doc.replace({ target, text:'June 22, 2026' }) in ${it.address.nodeId}`, async () => {
      console.log('     ' + j(await doc.replace({ target: it.target, text: 'June 22, 2026' })));
    });
  }

  console.log('\ncontrols after fill:');
  for (const c of (await doc.contentControls.list({})).items) console.log(`   ${c.properties.tag}: ${JSON.stringify(c.text)}`);
  console.log('intro now: ' + (await doc.blocks.list({ nodeIds: ['00000003'], includeText: true })).blocks[0].text);

  const out1 = resolve(OUT, 'filled-with-controls.docx');
  await attempt(`doc.save({ out: filled-with-controls.docx, force: true })`, () => doc.save({ out: out1, force: true }));

  console.log('\nflatten on export:');
  await attempt("doc.export.toDocx({ policies: { contentControls: 'flatten' } })", async () => {
    const r = await doc.export.toDocx({ policies: { contentControls: 'flatten' } });
    const shape = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'string' ? `string(${v.length})` : v]));
    console.log('     result shape: ' + j(shape, 1200));
    const buf = Buffer.from(r.contentBase64, 'base64');
    writeFileSync(resolve(OUT, 'filled-flat.docx'), buf);
    console.log(`     wrote out/filled-flat.docx (${buf.length} bytes, starts with ${buf.subarray(0, 2).toString()})`);
  });
} finally {
  await doc.close({ discard: true });
  await client.dispose();
}
