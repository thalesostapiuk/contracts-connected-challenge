// Q-G: package/version, Node version, connect()+open() timing, network use of the runtime process.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { freshCopy, openDoc, HERE, STATE_DIR } from './common.mjs';

const pkg = (p) => JSON.parse(readFileSync(resolve(HERE, 'node_modules', p, 'package.json'), 'utf8'));
console.log(`@superdoc/sdk ${pkg('@superdoc/sdk').version}; platform runtime @superdoc/sdk-windows-x64 ${pkg('@superdoc/sdk-windows-x64').version} (bin/superdoc.exe)`);
console.log(`node ${process.version} ${process.platform}-${process.arch}; stateDir=${STATE_DIR}`);
const ps = (cmd) => { try { return execSync(`powershell -NoProfile -Command "${cmd}"`, { encoding: 'utf8' }).trim(); } catch (e) { return 'ERR ' + e.message.split('\n')[0]; } };

for (let i = 1; i <= 3; i++) {
  const { client, doc, timing } = await openDoc(freshCopy(`qg-copy.docx`));
  const t0 = performance.now(); await doc.blocks.list({ includeText: true }); const listMs = Math.round(performance.now() - t0);
  console.log(`run ${i}: connect=${timing.connectMs} ms, open=${timing.openMs} ms, blocks.list=${listMs} ms`);
  if (i === 1) {
    const procs = ps("Get-CimInstance Win32_Process -Filter \\\"Name='superdoc.exe'\\\" | ForEach-Object { '{0} parent={1} {2}' -f $_.ProcessId,$_.ParentProcessId,$_.WorkingSetSize }");
    console.log('  superdoc.exe processes (pid parent workingSetBytes):\n    ' + procs.split('\n').join('\n    '));
    const tcp = ps("$ids=(Get-Process superdoc -ErrorAction SilentlyContinue).Id; Get-NetTCPConnection -ErrorAction SilentlyContinue | Where-Object { $ids -contains $_.OwningProcess } | ForEach-Object { '{0}:{1} -> {2}:{3} {4}' -f $_.LocalAddress,$_.LocalPort,$_.RemoteAddress,$_.RemotePort,$_.State }");
    const udp = ps("$ids=(Get-Process superdoc -ErrorAction SilentlyContinue).Id; Get-NetUDPEndpoint -ErrorAction SilentlyContinue | Where-Object { $ids -contains $_.OwningProcess } | ForEach-Object { '{0}:{1}' -f $_.LocalAddress,$_.LocalPort }");
    console.log('  TCP connections owned by superdoc.exe: ' + (tcp || '(none)'));
    console.log('  UDP endpoints owned by superdoc.exe: ' + (udp || '(none)'));
  }
  await doc.close({ discard: true }); await client.dispose();
}
