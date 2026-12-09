// What a Word file can carry that nobody sees on the page. A contract made from such a file would carry it too,
// and neither the comparison nor the proof reads it, so the file is turned away before anything is built on it.
import { strFromU8, unzipSync } from 'fflate';

/** Plain-words findings, empty when the file is clean. Reading only. */
export function hiddenContent(bytes: Uint8Array): string[] {
  const files = unzipSync(bytes);
  const text = (path: string) => strFromU8(files[path]);
  const pages = Object.keys(files).filter((path) => /^word\/(document|header\d*|footer\d*|footnotes|endnotes)\.xml$/.test(path));
  const some = (pattern: RegExp) => pages.some((path) => pattern.test(text(path)));
  const found: string[] = [];
  if (some(/<w:(ins|del|moveFrom|moveTo)[ >]/)) found.push('tracked changes (text that was deleted is still inside the file)');
  if (files['word/comments.xml'] && /<w:comment[ >]/.test(text('word/comments.xml'))) found.push('comments');
  if (some(/<w:vanish(\/>| (?!w:val="(0|false)"))/)) found.push('hidden text');
  if (Object.keys(files).some((path) => /vbaProject\.bin$/i.test(path))) found.push('macros');
  // A link is fine when a reader can see and click it. Anything else that points outside the file is not.
  const links = Object.keys(files)
    .filter((path) => path.endsWith('.rels'))
    .flatMap((path) => text(path).match(/<Relationship [^>]*TargetMode="External"[^>]*>/g) ?? []);
  if (links.some((link) => !/\/hyperlink"/.test(link))) found.push('links to other files');
  return found;
}
