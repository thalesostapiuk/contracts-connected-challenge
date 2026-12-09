// The Node side of the prototype: routes mounted inside Vite's own dev server, so one command starts everything.
// Sending is faked on purpose. No email leaves this computer: the contract and its summary are saved in output/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { IncomingMessage } from 'node:http';
import type { Plugin } from 'vite';
import { apiKey, pickFromNote, problemOf } from './suggest';

const OUTPUT = join(process.cwd(), 'output');
const MAX_BYTES = 20 * 1024 * 1024;
/** A pasted note is a paragraph or an email. Anything longer is cut, so a stray paste cannot run up a bill. */
const MAX_NOTE = 6000;

function readJson(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BYTES) reject(new Error('too large'));
      else chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

/**
 * Only this app's own page may ask for a send. Without this check any website open in the same browser
 * could post to localhost and overwrite a saved contract. A browser sets Origin and Sec-Fetch-Site itself,
 * and a page cannot send JSON across sites without asking first, so all three are required to agree.
 */
function fromThisPage(req: IncomingMessage): boolean {
  if (!String(req.headers['content-type'] ?? '').toLowerCase().startsWith('application/json')) return false;
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin') return false;
  const origin = req.headers.origin;
  if (!origin) return true; // not a browser (a test from the command line on this computer)
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

/** Only letters, digits and dashes reach the file system. */
const safeName = (name: unknown) => String(name ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'contract';

export function api(): Plugin {
  return {
    name: 'first-contract-api',
    configureServer(server) {
      // POST /api/send  { name, docxBase64, to, copy, summary }  ->  { sentAt, savedAs, summarySavedAs }
      server.middlewares.use('/api/send', async (req, res) => {
        const reply = (status: number, body: unknown) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };
        if (req.method !== 'POST') return reply(405, { error: 'POST only' });
        if (!fromThisPage(req)) return reply(403, { error: 'This request did not come from the app.' });
        try {
          const body = await readJson(req);
          const name = safeName(body.name);
          const sentAt = new Date().toISOString();
          mkdirSync(OUTPUT, { recursive: true });
          writeFileSync(join(OUTPUT, `${name}.docx`), Buffer.from(String(body.docxBase64), 'base64'));
          writeFileSync(
            join(OUTPUT, `${name}-summary.txt`),
            [`FAKED SEND: no email was sent. Recorded ${sentAt}`, `To: ${body.to}`, `Copy: ${body.copy}`, '', String(body.summary), ''].join('\n'),
          );
          reply(200, { sentAt, savedAs: `output/${name}.docx`, summarySavedAs: `output/${name}-summary.txt` });
        } catch (e: any) {
          reply(400, { error: String(e?.message ?? e) });
        }
      });

      // GET  /api/suggest                   ->  { available }   is there an API key?
      // POST /api/suggest { note, fields }  ->  { available, picks: [{ id, quote }] }
      // The only request that leaves this computer: the pasted note goes to Claude (Anthropic). The contract does not.
      server.middlewares.use('/api/suggest', async (req, res) => {
        const reply = (status: number, body: unknown) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };
        const key = apiKey();
        if (req.method === 'GET') return reply(200, { available: Boolean(key) });
        if (req.method !== 'POST') return reply(405, { error: 'GET or POST only' });
        if (!fromThisPage(req)) return reply(403, { error: 'This request did not come from the app.' });
        if (!key) return reply(200, { available: false, picks: [] });
        try {
          const body = await readJson(req);
          const note = String(body.note ?? '').slice(0, MAX_NOTE);
          const fields = (Array.isArray(body.fields) ? body.fields : []).slice(0, 40).map((f: any) => ({
            id: String(f.id).slice(0, 20),
            label: String(f.label).slice(0, 80),
            description: String(f.description ?? '').slice(0, 200),
          }));
          reply(200, { available: true, picks: note.trim() && fields.length ? await pickFromNote(key, note, fields) : [] });
        } catch (e) {
          reply(502, { error: problemOf(e) });
        }
      });
    },
  };
}
