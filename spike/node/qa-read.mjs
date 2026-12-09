// Q-A: can the SDK list text blocks with ids (incl. table cells)? Can header/footer text be reached?
import { freshCopy, openDoc, attempt, j } from './common.mjs';

const { client, doc, timing } = await openDoc(freshCopy('qa-copy.docx'));
console.log('timing', timing);
try {
  console.log('\n== 1. doc.blocks.list({ includeText: true })  (top-level blocks)');
  const all = await doc.blocks.list({ includeText: true });
  console.log(`total=${all.total}`);
  for (const b of all.blocks) console.log(`  #${b.ordinal} ${b.nodeId} ${b.nodeType}: ${JSON.stringify(b.text)}`);

  console.log('\n== 2. table cells: blocks.list with nodeTypes filter');
  await attempt("blocks.list({ nodeTypes:['tableCell'], includeText:true })", async () => {
    const r = await doc.blocks.list({ nodeTypes: ['tableCell'], includeText: true });
    console.log(`     total=${r.total}`); for (const b of r.blocks) console.log(`     ${b.nodeId} ${b.nodeType}: ${JSON.stringify(b.text)}`);
  });
  console.log('\n== 3. table cells: query.match node paragraph (all paragraphs incl. nested in cells)');
  await attempt("query.match({ select:{type:'node',nodeType:'paragraph'} })", async () => {
    const r = await doc.query.match({ select: { type: 'node', nodeType: 'paragraph' }, require: 'any' });
    console.log(`     total=${r.total ?? r.items?.length} keys=${Object.keys(r)}`);
    console.log('     first item: ' + j(r.items?.[0], 600));
  });
  await attempt("doc.find({ select:{type:'node',nodeType:'paragraph'} }) -> ALL paragraphs incl. table cells, with text", async () => {
    const r = await doc.find({ select: { type: 'node', nodeType: 'paragraph' } });
    console.log(`     total=${r.total}`);
    const txt = (n) => (n.paragraph?.inlines ?? []).map(i => i.run?.text ?? (i.kind === 'tab' ? '\t' : '')).join('');
    r.items.forEach((it, k) => console.log(`     ${String(k).padStart(2)} ${it.address.nodeId}: ${JSON.stringify(txt(it.node)).slice(0, 110)}`));
  });
  await attempt("query.match text 'CBC1261544'", async () => {
    const r = await doc.query.match({ select: { type: 'text', pattern: 'CBC1261544' }, require: 'exactlyOne' });
    console.log('     ' + j(r, 1200));
  });

  console.log('\n== 4. header/footer: headerFooters.list / parts.list');
  const hf = await attempt('headerFooters.list({})', async () => { const r = await doc.headerFooters.list({}); console.log('     ' + j(r, 2000)); return r; });
  const parts = await attempt('headerFooters.parts.list({})', async () => { const r = await doc.headerFooters.parts.list({}); console.log('     ' + j(r, 2000)); return r; });

  console.log("\n== 5. in: 'all' (not in schema; tried anyway)");
  await attempt("blocks.list({ in:'all' })", async () => { const r = await doc.blocks.list({ in: 'all', includeText: true }); console.log(`     total=${r.total}`); });
  await attempt("getText({ in:'all' })", async () => { const r = await doc.getText({ in: 'all' }); console.log('     ' + j(r, 300)); });

  console.log('\n== 6. story-scoped reads of header and footer');
  const sectionId = hf.ok ? (hf.r.items ?? hf.r.entries ?? [])[0]?.section?.sectionId : undefined;
  console.log('     sectionId from headerFooters.list =', sectionId);
  for (const kind of ['header', 'footer']) {
    const slot = { kind: 'story', storyType: 'headerFooterSlot', section: { kind: 'section', sectionId }, headerFooterKind: kind, variant: 'default' };
    await attempt(`blocks.list({ in: headerFooterSlot ${kind}/default, includeText:true })`, async () => {
      const r = await doc.blocks.list({ in: slot, includeText: true });
      for (const b of r.blocks) console.log(`     ${b.nodeId} ${b.nodeType}: ${JSON.stringify(b.text)}`);
    });
    await attempt(`getText({ in: headerFooterSlot ${kind} })`, async () => { const r = await doc.getText({ in: slot }); console.log('     ' + JSON.stringify(r).slice(0, 400)); });
  }
  const partItems = parts.ok ? (parts.r.items ?? parts.r.parts ?? []) : [];
  for (const p of partItems) {
    const refId = p.refId ?? p.id ?? p.relationshipId;
    await attempt(`blocks.list({ in: headerFooterPart refId=${refId} })`, async () => {
      const r = await doc.blocks.list({ in: { kind: 'story', storyType: 'headerFooterPart', refId }, includeText: true });
      for (const b of r.blocks) console.log(`     ${b.nodeId} ${b.nodeType}: ${JSON.stringify(b.text)}`);
    });
  }
} finally {
  await doc.close({ discard: true });
  await client.dispose();
}
