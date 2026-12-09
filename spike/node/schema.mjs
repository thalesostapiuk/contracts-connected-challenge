// Helper: print the input schema of SuperDoc SDK operations from the installed contract.
// Usage: node schema.mjs doc.blocks.list doc.replace ...
import { CONTRACT } from './node_modules/@superdoc/sdk/dist/generated/contract.js';
const args = process.argv.slice(2);
if (!args.length) { console.log(Object.keys(CONTRACT.operations).join('\n')); process.exit(0); }
for (const id of args) {
  const op = CONTRACT.operations[id];
  if (!op) { console.log('NO SUCH OP', id); continue; }
  const { ...rest } = op;
  const s = JSON.stringify(rest, null, 1);
  console.log('=== ' + id + ' (' + s.length + ' chars)');
  console.log(s.length > 12000 ? s.slice(0, 12000) + '\n...[truncated]' : s);
}
