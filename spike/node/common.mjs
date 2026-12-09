// Shared helpers for the SuperDoc spike. The source docx is never opened directly:
// every script works on a fresh copy in out/.
import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SuperDocClient } from '@superdoc/sdk';

export const HERE = dirname(fileURLToPath(import.meta.url));
export const SRC = resolve(HERE, '../../docs/subcontract-palmetto-drywall.docx');
export const OUT = resolve(HERE, 'out');
// Keep the SDK's state inside the spike folder (default would be %USERPROFILE%\.superdoc-cli\state\v1).
export const STATE_DIR = resolve(OUT, '.superdoc-state');
mkdirSync(STATE_DIR, { recursive: true });

export function freshCopy(name = 'source-copy.docx') {
  const p = resolve(OUT, name);
  copyFileSync(SRC, p);
  return p;
}

export async function openDoc(path) {
  const client = new SuperDocClient({ user: { name: 'Spike bot', email: 'bot@example.com' }, stateDir: STATE_DIR });
  const t0 = performance.now();
  await client.connect();
  const t1 = performance.now();
  const doc = await client.open({ doc: path });
  const t2 = performance.now();
  return { client, doc, timing: { connectMs: Math.round(t1 - t0), openMs: Math.round(t2 - t1) } };
}

// Run fn and print either the result or the exact error (code + message + details).
export async function attempt(label, fn) {
  try {
    const r = await fn();
    console.log(`  [OK] ${label}`);
    return { ok: true, r };
  } catch (e) {
    console.log(`  [FAIL] ${label}\n     code=${e.code ?? '-'} message=${e.message}`);
    if (e.details) console.log('     details=' + JSON.stringify(e.details).slice(0, 800));
    return { ok: false, e };
  }
}

export const j = (x, n = 1500) => JSON.stringify(x, null, 0).slice(0, n);
