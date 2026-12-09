import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { readFileSync } from 'node:fs';

// Real installed superdoc version (the package does not export it in a typed way).
const sdPkg = JSON.parse(readFileSync(new URL('./node_modules/superdoc/package.json', import.meta.url), 'utf8'));
const vuePkg = JSON.parse(readFileSync(new URL('./node_modules/@superdoc/vue/package.json', import.meta.url), 'utf8'));

// Test-only: lets the page save an exported .docx into spike/browser/out/ so it can be inspected on disk.
import { mkdirSync, writeFileSync } from 'node:fs';
import type { Plugin } from 'vite';
const saveExport: Plugin = {
  name: 'spike-save-export',
  configureServer(server) {
    server.middlewares.use('/__save', (req, res) => {
      const name = (new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? 'export.docx').replace(/[^\w.-]/g, '_');
      const chunks: Buffer[] = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        const dir = new URL('./out/', import.meta.url);
        mkdirSync(dir, { recursive: true });
        writeFileSync(new URL(name, dir), Buffer.concat(chunks));
        res.end(JSON.stringify({ saved: name, bytes: Buffer.concat(chunks).length }));
      });
    });
  },
};

export default defineConfig({
  plugins: [vue(), saveExport],
  define: {
    __SUPERDOC_PKG_VERSION__: JSON.stringify(sdPkg.version),
    __SUPERDOC_VUE_PKG_VERSION__: JSON.stringify(vuePkg.version),
  },
  server: { host: 'localhost', port: 5173, strictPort: true },
});
