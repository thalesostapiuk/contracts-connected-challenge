# spike/ (throwaway)

Not part of the product. These two small projects are the first-hour test that decided who writes the Word file. They are kept so the decision can be re-run.

Question: can SuperDoc be the one tool that writes the final `.docx`, including the page header and footer?

Answer (2026-12-09, on `docs/subcontract-palmetto-drywall.docx`): yes. Results are in `CLAUDE.md`, section "First-hour test".

## browser/

SuperDoc in a Vue page (`superdoc` 2.39.0, `@superdoc/vue` 2.7.0).

```
cd spike/browser
npm install
npm run dev
```

Open http://localhost:5173. The page loads the contract and runs a probe whose result is printed under the document. The dev server has a test-only `/__save` route that writes an exported file into `spike/browser/out/`.

## node/

The same questions without a browser (`@superdoc/sdk` 2.36.0, needs Node 22.18 or newer). `npm install` downloads a program of about 179 MB.

```
cd spike/node
npm install
node qa-read.mjs
node qb-fields.mjs
node qc-fill.mjs
node qe-header-footer.mjs
```

Outputs go to `spike/node/out/`.
