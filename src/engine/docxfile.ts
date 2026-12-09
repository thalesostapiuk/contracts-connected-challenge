// Reads a Word file as it is stored: parts, paragraphs and the small text pieces Word keeps.
// Reading only. Runs in Node and in the browser (no fs, no Buffer).
import { strFromU8, unzipSync } from 'fflate';
import { DOMParser, type Element } from '@xmldom/xmldom';
import type { PartKind, Piece, RawDoc, RawParagraph, RawPart } from './types';

function parseXml(files: Record<string, Uint8Array>, path: string) {
  const bytes = files[path];
  if (!bytes) throw new Error(`The Word file has no ${path}`);
  return new DOMParser().parseFromString(strFromU8(bytes), 'text/xml');
}

const childElements = (el: Element, name: string) => Array.from(el.childNodes).filter((n): n is Element => n.nodeName === name);

function closest(el: Element, name: string): Element | null {
  for (let n = el.parentNode; n; n = n.parentNode) if (n.nodeName === name) return n as Element;
  return null;
}

/**
 * What a reader sees of a run, in a fixed order: font, bold, italic, underline, strike, size, colour, highlight.
 * "b" means on, "b=0" means explicitly off, absent means not set. Complex-script twins (szCs, bCs, iCs),
 * language and rsid are left out on purpose: the library that writes the file later may add them.
 */
function formatOf(run: Element): string {
  const rPr = childElements(run, 'w:rPr')[0];
  if (!rPr) return '';
  const el = (name: string) => childElements(rPr, `w:${name}`)[0];
  const val = (name: string, attr = 'w:val') => el(name)?.getAttribute(attr) ?? null;
  const toggle = (name: string) => (['0', 'false', 'off'].includes(val(name) ?? '') ? `${name}=0` : name);
  const out: string[] = [];
  if (val('rFonts', 'w:ascii')) out.push(`font=${val('rFonts', 'w:ascii')}`);
  if (el('b')) out.push(toggle('b'));
  if (el('i')) out.push(toggle('i'));
  if (el('u')) out.push(`u=${val('u') ?? 'single'}`);
  if (el('strike')) out.push(toggle('strike'));
  for (const name of ['sz', 'color', 'highlight']) if (el(name)) out.push(`${name}=${val(name)}`);
  return out.join(';');
}

function readPart(files: Record<string, Uint8Array>, path: string, kind: PartKind, refId?: string): RawPart {
  const xml = parseXml(files, path);
  const tables = Array.from(xml.getElementsByTagName('w:tbl'));
  const paragraphs: RawParagraph[] = [];
  const pieces: Piece[] = [];

  Array.from(xml.getElementsByTagName('w:p')).forEach((p, index) => {
    let text = '';
    for (const run of Array.from(p.getElementsByTagName('w:r'))) {
      if (closest(run, 'w:p') !== p) continue; // a run of a paragraph nested deeper (text box)
      const format = formatOf(run);
      for (const node of Array.from(run.childNodes)) {
        const piece = node.nodeName === 'w:t' ? (node.textContent ?? '') : node.nodeName === 'w:tab' ? '\t' : null;
        if (piece === null) continue;
        pieces.push({ paragraph: index, start: text.length, end: text.length + piece.length, text: piece, format });
        text += piece;
      }
    }
    const paragraph: RawParagraph = { text };
    const tc = closest(p, 'w:tc');
    if (tc) {
      const tr = closest(tc, 'w:tr')!;
      const tbl = closest(tr, 'w:tbl')!;
      paragraph.cell = { table: tables.indexOf(tbl), row: childElements(tbl, 'w:tr').indexOf(tr), col: childElements(tr, 'w:tc').indexOf(tc) };
    }
    paragraphs.push(paragraph);
  });

  return { path, kind, refId, paragraphs, pieces };
}

/** Reads a .docx: header parts, then the body, then footer parts, and the file title. */
export function readDocx(name: string, bytes: Uint8Array): RawDoc {
  const files = unzipSync(bytes);
  const rels = Array.from(parseXml(files, 'word/_rels/document.xml.rels').getElementsByTagName('Relationship'));
  const story = (kind: PartKind) =>
    rels
      .filter((r) => (r.getAttribute('Type') ?? '').endsWith(`/${kind}`))
      .map((r) => {
        const target = r.getAttribute('Target') ?? '';
        const path = target.startsWith('/') ? target.slice(1) : `word/${target}`;
        return readPart(files, path, kind, r.getAttribute('Id') ?? undefined);
      });

  const core = files['docProps/core.xml'] ? parseXml(files, 'docProps/core.xml') : null;
  const title = core?.getElementsByTagName('dc:title')[0]?.textContent ?? '';

  return { name, title, parts: [...story('header'), readPart(files, 'word/document.xml', 'body'), ...story('footer')] };
}
