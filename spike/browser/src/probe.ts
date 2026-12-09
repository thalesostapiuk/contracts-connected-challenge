// Throwaway probe. Everything is typed `any` on purpose (SuperDoc's Document API types are huge).
const MATCH = 'CBC1261544';
const NEW_VALUE = 'CGC1533310';
const TAG = 'selling_company_license_number';

const msg = (e: any) => (e && (e.stack ? `${e.name}: ${e.message}` : String(e.message ?? e))) as string;
const keysOf = (o: any): string[] | null => {
  if (o == null) return null;
  const s = new Set<string>();
  try { Object.keys(o).forEach((k) => s.add(k)); } catch {}
  try { Object.getOwnPropertyNames(o).forEach((k) => s.add(k)); } catch {}
  try { for (const k in o) s.add(k); } catch {}
  return [...s].sort();
};
const trunc = (s: any, n = 80) => (typeof s === 'string' && s.length > n ? s.slice(0, n) + '...' : s);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function safeJson(v: any): string {
  const seen = new WeakSet();
  return JSON.stringify(
    v,
    (_k, val) => {
      if (typeof val === 'function') return '[function]';
      if (val instanceof Blob) return `[Blob ${val.size} bytes]`;
      if (typeof val === 'bigint') return String(val);
      if (val && typeof val === 'object') {
        if (seen.has(val)) return '[circular]';
        seen.add(val);
      }
      return val;
    },
    2,
  );
}

async function waitForDoc(sd: any, ms = 15000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (sd?.activeEditor?.doc) return true;
    await sleep(250);
  }
  return false;
}

export async function runProbe(sd: any, pkgVersion: string, vueVersion: string): Promise<Record<string, any>> {
  const out: Record<string, any> = {};
  const step = async (name: string, fn: () => any) => {
    try { out[name] = await fn(); } catch (e) { out[name] = { ERROR: msg(e) }; }
  };
  let doc: any;
  let match: any;

  await step('a_versions', async () => {
    const ready = await waitForDoc(sd);
    doc = sd?.activeEditor?.doc;
    return {
      superdocPackageVersion: pkgVersion,
      superdocVuePackageVersion: vueVersion,
      instanceVersion: sd?.version,
      windowSdPresent: !!(window as any).__sd,
      activeEditorExists: !!sd?.activeEditor,
      docExists: !!doc,
      waitedForDocOk: ready,
    };
  });

  await step('b_apiKeys', () => ({
    doc: keysOf(doc),
    contentControls: keysOf(doc?.contentControls),
    query: keysOf(doc?.query),
    create: keysOf(doc?.create),
    blocks: keysOf(doc?.blocks),
  }));

  await step('c_blocks', async () => {
    const r: any = await doc.blocks.list({ includeText: true });
    const blocks: any[] = r?.blocks ?? r?.items ?? [];
    const types: Record<string, number> = {};
    blocks.forEach((b) => { const t = b.nodeType ?? b.type ?? '?'; types[t] = (types[t] || 0) + 1; });
    return {
      resultKeys: keysOf(r),
      total: r?.total,
      count: blocks.length,
      typeHistogram: types,
      first8: blocks.slice(0, 8).map((b) => ({
        id: b.nodeId ?? b.id,
        type: b.nodeType ?? b.type,
        text: trunc(b.text ?? b.textPreview),
      })),
      anyBlockTypedHeaderOrFooter: blocks.some((b) => /header|footer/i.test(String(b.nodeType ?? b.type))),
      note: 'blocks.list without `in` is body story only; header/footer text is expected to be absent (see step f).',
    };
  });

  await step('d_queryMatch', async () => {
    const r: any = await doc.query.match({ select: { type: 'text', pattern: MATCH }, limit: 5 });
    match = r?.items?.[0];
    return { total: r?.total, rawFirstItem: match, resultKeys: keysOf(r), meta: r?.meta };
  });

  await step('e_contentControl', async () => {
    if (!match) throw new Error(`no match for ${MATCH} (already replaced by an earlier run? reload the page)`);
    const target = match.target ?? match.domain?.target;
    const res: any = { targetUsed: target };
    res.create = await doc.create.contentControl({
      kind: 'inline',
      controlType: 'text',
      tag: TAG,
      alias: 'Selling company license number',
      content: MATCH,
      at: target,
    });
    const sel: any = await doc.contentControls.selectByTag({ tag: TAG });
    res.selectByTag = { total: sel?.total, firstItem: sel?.items?.[0] };
    const ccTarget = sel?.items?.[0]?.target ?? res.create?.contentControl;
    if (!ccTarget) throw new Error('no content control target to set value on');
    res.setValue = await doc.contentControls.text.setValue({ target: ccTarget, value: NEW_VALUE });
    const after: any = await doc.contentControls.selectByTag({ tag: TAG });
    res.afterSetValue = { total: after?.total, text: after?.items?.[0]?.text };
    return res;
  });

  await step('f_headerFooter', async () => {
    const r: any = {
      docKeysMatching: keysOf(doc)?.filter((k) => /stor|header|footer|section/i.test(k)),
    };
    const sub = async (k: string, fn: () => any) => { try { r[k] = await fn(); } catch (e) { r[k] = { ERROR: msg(e) }; } };
    await sub('headerFooters_keys', () => keysOf(doc?.headerFooters));
    await sub('headerFooters_list', () => doc.headerFooters.list());
    await sub('headerFooters_parts_list', () => doc.headerFooters.parts.list());
    await sub('sections_list', () => doc.sections.list());
    await sub('partTexts', async () => {
      const parts: any = await doc.headerFooters.parts.list();
      const res: any[] = [];
      for (const p of parts?.items ?? []) {
        const b: any = await doc.blocks.list({ in: { kind: 'story', storyType: 'headerFooterPart', refId: p.refId }, includeText: true });
        const blocks: any[] = b?.blocks ?? b?.items ?? [];
        res.push({ refId: p.refId, kind: p.kind, partPath: p.partPath, texts: blocks.map((x) => trunc(x.text ?? x.textPreview, 120)) });
      }
      return res;
    });
    return r;
  });

  await step('g_export', async () => {
    const base = { exportType: ['docx'], triggerDownload: false };
    const res: any = {};
    const keep: Blob = await sd.export({ ...base, policies: { contentControls: 'preserve' } });
    res.preserve = { bytes: keep?.size, type: keep?.type };
    const flat: Blob = await sd.export({ ...base, policies: { contentControls: 'flatten' } });
    res.flatten = { bytes: flat?.size, type: flat?.type };
    return res;
  });

  return out;
}

export async function exportFlattened(sd: any): Promise<number> {
  const blob: Blob = await sd.export({ exportType: ['docx'], triggerDownload: false, policies: { contentControls: 'flatten' } });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'spike-export.docx';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return blob.size;
}
