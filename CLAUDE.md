# Contracts Connected take-home: "First contract in 10 minutes"

Working notes for this repo. Source of truth for the rules is [BRIEF.md](BRIEF.md); this file is our reading of it plus what we found in the files.

## Working agreements

- Work in **English** in this project (chat, code, docs, commits).
- **No code until the plan below is agreed.** Status on 2026-12-09: plan agreed and revised after an independent review; the first-hour SuperDoc test is done and passed; the engine (comparison, written forms, fill plan) passes its tests on the three real contracts; all four screens work end to end: Bayside filled through the form, checked, sent (faked) and saved in `output/`, and that file opens in Word; `README.md` and `PRODUCT.md` are written and the one command (`npm start`) was run on a clean copy; after Thales's review the same afternoon the finder was rebuilt to work from one contract and all four screens were reworked (see "Rework after Thales's review"); later the same afternoon one optional LLM helper was built and tested with a real call, the project was committed, and `ai-history/` was exported (see "Second round of changes from Thales" and the submission checklist).
- Every AI session for this challenge is a deliverable (`ai-history/`, complete and unedited). The reviewers will read these chats, so reasoning and decisions should be visible in them.
- **The main session plans, decides with Thales and checks everything.** When a choice is open: two or three options, a recommendation, and a question. No silent choices.
- **Subagents** are used when they save context or can run independent work in parallel (research, testing, review). Each brief states: goal, files allowed, done when, what to report. The main session picks model and effort for each and tells Thales which were used.
- **A subagent's result is a claim until checked.** Before calling anything done, the main session verifies it (diff, test run, opening the file, reading the primary source). Each use is logged in "Subagents used" at the end of this file.
- Keep this file current: when a decision is made, move it from "Open decisions" to "Decisions".
- Keep the code small and plain. 20 minutes of the call is a live change made with the same AI tools.

## The challenge in one paragraph

Renee Castillo (Operations Manager, Northgate Builders, not technical, fast in Word) must send a subcontract to **Bayside Concrete Co.** today. Her company signed up this morning and has no template on the platform, only a folder of Word subcontracts that were each copied from the last one. Build a working prototype that takes her from those Word files to her first contract, ready to send, in about 10 minutes. There is no spec on purpose: we decide what "ready to send" means, what each screen does, where AI helps and where a person decides.

Bayside data given in the brief: project Lakewood Elementary School Addition; scope concrete foundations and slab on grade; contract sum $638,000; start July 13, 2026; completion November 20, 2026; signer Luis Ferreira, Owner; address 5100 Gandy Blvd, Tampa, FL 33611; license CGC1533310.

## The rules

### Hard constraints

| Rule | Detail |
|---|---|
| Deadline | Submission at least 24 hours before the booked call |
| Time box | About 6 hours of work. Choosing what not to build is part of the test |
| Run | Locally, with one documented command |
| Real inputs | Must work with the three files in `docs/`, not only a file we made |
| Fakes allowed | No login, database or real email needed. Fake what is not the point |
| Stack | Any. They use TypeScript, Vue and Node |
| Word files | Use SuperDoc, or explain why not |
| Catalog | May be changed or extended, with the reason stated |
| LLM | Own API key. Not using an LLM in the product is valid if explained in `PRODUCT.md` |
| Out of time | Send what exists and write the next steps. A clear unfinished plan beats a rushed finish |

### Deliverables (Git repo link or zip, as a reply to the message that sent the brief)

1. The prototype and a `README.md` with the run command.
2. `PRODUCT.md`, one or two pages: the problem and for whom; the flow screen by screen; what was not built and why; where AI is used and how a person stays in control; risks and what we would measure.
3. `ai-history/` (required): every AI chat and agent session, start to finish, unedited. Claude Code: `/export` in each session, or the session files under `~/.claude/projects/`. Without it the submission is incomplete.
4. The Bayside Concrete contract produced by the prototype (`.docx`).
5. Optional: a recording of 3 minutes or less.

### The call (45 minutes, two engineers)

- 10 min: walk through it as if they were Renee.
- 15 min: discuss our choices.
- 20 min: change something together, live, with the AI tools we used.

### How it is judged

Understanding of the problem, the choices and how they are explained, the experience designed, and whether it works. Thinking weighs much more than volume built.

## The four voices (they do not all agree)

| Who | Wants | What it means for the design |
|---|---|---|
| Renee, Operations Manager | No new software to learn. Faster than copying the last contract in Word. "Upload the file and fill in the blanks" | No jargon ("blanks", never "merge fields"). Very few screens. The Word file is the starting point |
| Marcus Hale, Project Manager | See exactly what differs from the standard before anything goes out. A copied contract once kept 10% retainage on a 5% deal | A review step that shows deviations in business terms, retainage first |
| Priya Nair, outside counsel | Legal language exactly as approved. Software may fill names and numbers. AI must not rewrite a contract | AI never generates contract text. Everything outside the blanks stays identical, and we can prove it |
| Customer Success | Customers who do not send a contract in week one usually never do. Template onboarding today is a call plus days of manual work | The template gets created as a side effect of sending the first contract, with no call |

Our reading of how they fit together: AI (or plain comparison) **proposes where the blanks are**, a person **confirms**, deterministic code **fills**, and a check **proves the legal text did not change**. The tension to design around is Renee's speed against Marcus's and Priya's review.

## What is in the folder (verified by reading the files)

- [BRIEF.md](BRIEF.md), [catalog.json](catalog.json) (24 merge fields: buyer, seller, project, scope), three contracts in `docs/`.
- The three contracts have the **same structure**: 49 paragraphs, a 6-row project table, a signature table, one header, one footer. The legal text is identical in all three. Only the values differ.
- The files were generated with python-docx. No tracked changes, comments or content controls.

| File | Subcontractor | Project | Sum | Retainage |
|---|---|---|---|---|
| `subcontract-summit-ridge-electric.docx` | Summit Ridge Electric, LLC | Riverside Medical Office Building (NB-2026-031) | $1,284,500.00 | 10% |
| `subcontract-gulfstream-mechanical.docx` | Gulfstream Mechanical Services, Inc. | Riverside Medical Office Building (NB-2026-031) | $956,200.00 | 10% |
| `subcontract-palmetto-drywall.docx` | Palmetto Drywall & Framing Co. | Lakewood Elementary School Addition (NB-2026-047) | $412,750.00 | **5%** |

### Why the documents are "not clean"

1. **Nothing marks a blank.** Values are ordinary text with the same formatting as the legal text around them. No brackets, no highlight.
2. **The same value appears in several places, in different forms.** Subcontractor name: intro (bold), notices, signature block (UPPERCASE), footer. Project name: header, table, article 1.1. Subcontract number: header and table. Effective date: long form in the intro ("May 11, 2026") and `MM/DD/YYYY` in both signature blocks. Contract sum: in words and in figures.
3. **Values live in the header and footer too**, and there they share a run with fixed label text ("Subcontract No. NB-2026-047-SC-005"). In the body each value sits in its own run.
4. **Retainage is a business term written inside a legal sentence** ("five percent (5%)"), and it differs between files. It is not in the catalog. Two files say 10%, one says 5%, so the "standard" is not obvious.
5. **Numbers that look like blanks but are legal text**: insurance limits ($1,000,000 / $2,000,000), 7-day delay notice, 10-day and 30-day payment terms, the 25th of the month, Hillsborough County venue. These must not become fields.
6. **Catalog and documents do not match.** In the documents but not in the catalog: effective date, retainage, signature dates. In the catalog but not in the documents: `selling_company_dba`, `selling_company_tin`, `buying_company_license`, `scope_due_date`.
7. **Stale metadata.** `docProps/core.xml` carries the title "Subcontract NB-2026-047-SC-005". A copy-and-fill would ship the old contract number inside the Bayside file.
8. **Awkward strings.** Names with commas, periods and ampersands ("Summit Ridge Electric, LLC", "Palmetto Drywall & Framing Co.").
9. **These are executed copies.** The signature dates are already filled in. A contract that is about to be sent should probably leave them blank.

### Retainage: why 5% and 10% may not be random

- **Fact (read in the statute, 2026-12-09):** Florida Statutes s. 218.735(8)(a) lets a local governmental entity withhold "not exceeding 5 percent" of each progress payment from the contractor, and s. 218.72(5) lists a school board as a local governmental entity. Contracts of $200,000 or less are exempt.
- **Fact:** that subsection sets no separate limit on what the contractor withholds from a subcontractor.
- **Fact from the files:** the 5% contract is on the school board project (Lakewood, owner Coastal County School Board). Both 10% contracts are on the private project (Riverside, owner Riverside Health Partners, LLC).
- **Inference, not confirmed by the brief:** retainage follows the project, not the company. Bayside is on Lakewood, so 5% is the likely deal, and "Northgate usually signs 10%" would point Renee the wrong way.
- **Consequence for the design:** the reference value for a term should come from contracts on the same project first. The product shows the evidence ("Palmetto, same project: 5%. Other projects: 10%") and a person chooses. It does not state the law; that would be legal advice, and Priya's line applies.

### What the Bayside brief does not give us

- Subcontract number (pattern is `<project number>-SC-<sequence>`, sequence unknown).
- Effective date.
- **Retainage.** The trap Marcus describes: whichever file Renee starts from decides it silently.
- Project number, location and owner. They exist in the Palmetto file, which is the same project (NB-2026-047, 8800 Lakewood Ranch Road, Sarasota, FL 34240, Coastal County School Board).
- Scope title line (the other files say "Electrical Work", "HVAC Work") and a drawings reference in the scope paragraph.
- Contract sum in words (can be derived: Six Hundred Thirty-Eight Thousand and 00/100 Dollars).
- Notices contact (in all three files it is the same person as the signer).

## The plan, in three steps

### Step 1. What the clients expect (the core path, must work end to end)

There are two sets of clients: the people in the story, and the engineers who review the submission.

#### The idea that ties the four voices together

Everything that differs between Renee's old contracts is one of three things:

| Kind | Example | Who decides | What the product does |
|---|---|---|---|
| A **blank** | Subcontractor name, dates, contract sum | Renee, every contract | Asks for it once, writes it everywhere |
| A **term** | Retainage 5% or 10% | A person, on purpose, every contract | Never inherits it silently and never pre-selects. Shows what earlier contracts on the same project say, and asks |
| **Legal text** | Indemnity, insurance, venue | Priya, once | Locks it. Any difference found is shown as a problem, not a blank |

Taking Renee literally ("upload the file and fill in the blanks" with one copied file) is exactly how the 10% retainage mistake happened. So she gets that experience, and the product adds the one question a copy never asks.

#### Flow (proposal, four screens, target well under 10 minutes)

1. **Bring your contracts.** Renee drops in the Word subcontracts she already has. No setup questions.
2. **This is what changes from contract to contract.** Her own document on screen, blanks highlighted and named in plain words, grouped (subcontractor, project, money and dates, terms). Northgate's own details are shown as "always the same". She confirms or corrects. Saving this is the template, though the word is never used.
3. **New contract.** She fills in Bayside once, with the document updating beside the form. Choosing the Lakewood project fills in the project details found in the Palmetto contract.
4. **Check before sending.** The answers on one screen: how each term compares with earlier contracts on the same project, what is still empty, whether the legal text is identical to the original, and whether legal has approved the standard. Then the Word file, and a faked send with Marcus copied on a short summary.

#### Expectations as things we can test

Renee
- She never sees "merge field", "template", "variable" or a field code.
- She types each fact once.
- From first screen to Word file in under 10 minutes on a first run.
- The result opens in Word and looks like her contract.

Marcus
- Retainage cannot reach the output without a person choosing it.
- A term that differs from earlier contracts on the same project is visible before sending, with those values beside it.
- He receives a short summary with every contract sent (faked copy), without becoming a gate.
- If the uploaded contracts disagree in their legal text, that is shown at upload.

Priya
- No sentence in the output was written by AI.
- Outside the blanks, the output text is identical to the source text, and the product checks this itself and shows the result.
- The standard shows whether legal has approved it (faked status in the build).
- AI output is always a suggestion a person accepts.

Customer Success
- The first contract and the template come out of the same session, with no call.
- The second contract needs only screens 3 and 4.

The Bayside file itself ("ready to send", proposal)
- Every blank is filled, or left empty on purpose (signature lines and the two signature dates, which are filled in at signing).
- Nothing from the previous subcontractor remains in the body, header, footer or file properties.
- Sum reads "Six Hundred Thirty-Eight Thousand and 00/100 Dollars ($638,000.00)"; dates read "July 13, 2026" and "November 20, 2026".
- The same result whichever of the three files Renee starts from.

The reviewing engineers
- One command starts it, and it works with no API key present (the second half is our own rule, not the brief's).
- `PRODUCT.md` takes a position on the disagreement between the four voices.
- The code is plain enough to change live in 20 minutes.
- `ai-history/` shows how decisions were reached, not only code being generated.

### Step 2. What we are able to do (build plan; SuperDoc tested hands-on, see "First-hour test: results")

#### What the SuperDoc docs say (read 2026-12-09, not tried hands-on)

| Need | What the docs say | Status |
|---|---|---|
| Show the contract in the browser | `new SuperDoc({ selector, document, onReady })`; `superdoc@2` | Documented |
| Use it from Vue | `@superdoc/vue` exists, but no usage example was found. Mounting the plain `SuperDoc` class inside a Vue component is the safe route | Thin |
| Read the text | `superdoc.activeEditor.doc`, with `blocks.list({ includeText: true })` and `query.match` (literal or regex) | Documented |
| Mark a blank | Content control (Word `w:sdt`) with a `tag`; the editor paints it, which gives the highlight for free | Documented for the body |
| Fill a blank | `contentControls.selectByTag` then `contentControls.text.setValue`; same tag in several places is filled in a loop | Documented |
| Export | `superdoc.export({ exportType: ['docx'] })`; `contentControls: 'flatten'` turns fields back into plain text | Documented |
| Header and footer | Addressable as separate "stories", but nothing says that find, replace or fields work there. A plain search skips them | **Unknown** |
| File properties (title) | No API found | **Missing** |
| Keeps bold or italic when a value is replaced | Not stated | **Unknown** |
| Built-in compare | Exists, but fails when the body has content controls | Not usable for our proof |
| Node SDK | `@superdoc/sdk`, same operations as the browser, starts a local process, needs Node 22.18 or newer (this machine has 24.22) | Documented, Windows untested |

#### How the pieces fit

```
Browser (Vue + TypeScript)                         Node (small server)
  screens: Upload, Blanks, Fill, Check               /api/suggest  LLM proxy, optional
  SuperDoc: show, mark, fill, export                 /api/send     faked
  engine/ (plain TypeScript, no UI)
    compare    uploaded contracts in, values that change out
    locate     one value in, every place it appears out
    formats    one value in, each written form out
    checks     terms, empties, every place written, hidden properties, identical text
    docxfile   reads and patches the raw Word file (zip + XML)
```

- **One writer: SuperDoc, in the browser** (decided after the first-hour test). Only it writes into the Word file, title included, so what is on screen is what is exported. Blanks are Word content controls tagged with their catalog code.
- **`engine/` knows nothing about SuperDoc or Vue.** It works on text and on the raw file, so it can be tested with the three real contracts from the command line and changed quickly in the live session.
- **`docxfile` only reads.** It reads the raw Word file for comparison and for the final proof, and never writes. The proof reads the raw source and output files on its own, so it does not depend on the tool that did the writing. That independence is the argument for Priya.
- **The Node side stays tiny, and lives inside the dev server.** It keeps the LLM key out of the browser and fakes the send. With no key, `/api/suggest` answers "no suggestions" and the product carries on.

#### Finding the blanks: two stages

**Stage 1: something proposes the values that change.** Three proposers, one output shape (a list of values, each with where it was seen):

- **Comparison** (two or more files; built first). A Word file stores its text in small pieces. Checked on 2026-12-09: the three contracts have the same number of pieces (3 in the header, 93 in the body, 6 in the footer); 30 of them differ; 28 of those 30 are a whole value and nothing else. So the rule is simple: **a piece that differs between contracts is a value.** No word-by-word comparison and no widening rules.
- **The LLM** (one file, needs a key; first stretch item). It reads the contract and proposes values. A proposal is kept only if its text exists in the document.
- **Renee by hand** (any time): select text, "this changes". Stretch item.

**Stage 2: plain code finds every place each value appears**, in every written form: as typed, UPPERCASE, long date and `MM/DD/YYYY`, figures and words. This also solves the two mixed pieces, both in the header ("Subcontract No. NB-2026-047-SC-005" and "Project: Lakewood Elementary School Addition"): the number and the project name are already known from the body, and stage 2 finds them inside the longer text. Places holding the same value are one blank.

Then:

- **Sort into the three kinds.** A percentage becomes a term. The two signature "Date:" lines are marked "filled in at signing". A whole paragraph that differs (the scope description) is a blank typed by Renee, not legal text.
- **Name them.** By rule first: the table label beside the value, or a matching catalog label. With a key, the LLM suggests plainer names and catalog codes. A blank can be filled without a catalog code.
- **Northgate's own details** never differ, so comparison cannot see them. A faked company profile (name, address, signer, title: what signup would already know) can be run through stage 2 to show them as "your company, always the same". Stretch item; until then they stay fixed text.
- Renee confirms on the Blanks screen: rename, remove, change kind.

Known limits, to state in `PRODUCT.md`:

- **Real Word files are messier than these.** Word splits text into pieces at arbitrary points, so "a piece that differs is a value" will not hold everywhere. The fallback is word-by-word comparison inside a piece, which has known problems with shared words ("2026", "FL", "Hundred", "located at"). Not built.
- Contracts with a different number of pieces (an extra clause) are refused with a plain message. Lining them up by content is not built.
- A value identical in every uploaded contract is not found by comparison.
- The right answer for the three files in `docs/` is known, so both stages are scored against it before any screen exists.

Rules for AI inside the product, enforced in code and not by prompt:

- An AI suggestion is only ever text that already exists: in the uploaded contract (proposing blanks) or in what Renee pasted (filling the form). Anything else is dropped.
- Written forms (a sum in words, uppercase, date formats) come from code.
- The scope description is used exactly as Renee typed or pasted it.
- Every suggestion shows where it came from and waits for her to accept it.

#### Writing the values

- One value, several written forms: as typed, UPPERCASE, long date, `MM/DD/YYYY`, `$638,000.00`, "Six Hundred Thirty-Eight Thousand and 00/100 Dollars", "five percent (5%)".
- Catalog additions, each with its reason: `retainage_percent` (a term) and an effective date (typed by Renee, no default). Both decided.
- The two signature dates are left empty.
- The subcontract number is typed; the form offers the project prefix (`NB-2026-047-SC-`) and warns if the number was seen in an uploaded contract.
- The file title is rewritten with the new subcontract number.

#### The check before sending

| Check | How | For whom |
|---|---|---|
| Terms against the same project | Show what earlier contracts on the same project say, then other projects. Nothing is pre-selected. A different answer is flagged, not blocked | Marcus |
| Nothing empty | Every blank has a value, or is marked "filled in at signing" | Renee |
| Every place written | Every place where the uploaded contracts differ now holds a value Renee entered or confirmed | Marcus, Renee |
| Nothing hidden | The file's properties carry no value from an uploaded contract (the stale title) | Marcus |
| Legal text identical | Read source and output raw, remove the blanks from both, require an exact match piece by piece | Priya |
| Approved standard | Show the standard's status: "not yet approved by legal" or "approved by Priya Nair" with a date (faked button) | Priya |

After the checks: the Word file, and a faked send to the subcontractor's signer with Marcus copied on a short summary (terms chosen beside their references, and the check results). Marcus is informed, not a gate.

Dropped after review: a search of the output for values of the old contract. It gives false alarms. Project values are correct when the old contract is on the same project, and "President" (one subcontractor signer's title) sits inside Northgate's "Vice President of Operations".

#### First hour: the test that decides the design (45 minutes, fixed)

Questions, in order, on `subcontract-palmetto-drywall.docx`:

1. Does it render like the original, with header, footer and both tables?
2. Does `blocks.list` return the text we expect, table cells included?
3. Can a field be created on an exact range in a paragraph and in a table cell?
4. After filling and exporting, is the bold name still bold and the italic scope still italic?
5. Can any of this be done in the header and footer?
6. Does the exported file open cleanly in Word?

| If the answer is no | Then |
|---|---|
| 5 (header and footer) | Our own writer writes everything and SuperDoc shows the finished file (one-writer rule). The likely outcome |
| 3 or 4 (fields or formatting) | No content controls. Keep our own list of positions and use SuperDoc's replace at fill time |
| 2 (reading text) | `docxfile` reads the text; SuperDoc only displays |
| 1 or 6 (display or export) | `docxfile` does all writing; SuperDoc is display only, and `PRODUCT.md` explains why |

#### First-hour test: results in the browser (run 2026-12-09, `superdoc` 2.39.0, `@superdoc/vue` 2.7.0)

Run by the main session in the live page (`spike/browser/`), then checked in the saved files and in Word. These are tested facts, and they replace the "unknown" rows of the docs table above.

| # | Question | Answer | How it was checked |
|---|---|---|---|
| 1 | Renders like the original, with header, footer and tables | **Yes** | Looked at the page: header, title, project table, bold name, italic scope |
| 2 | Text can be read, table cells included | **Yes** | `blocks.list` gives 27 top-level blocks (25 paragraphs, 2 tables); `query.match` returns block id and offsets inside cells. Header and footer text is read with `blocks.list({ in: story })` |
| 3 | Field on an exact range, in a paragraph and in a table cell | **Yes** | 10 content controls created: body, table, whole italic paragraph |
| 4 | Formatting kept after filling and exporting | **Yes** | Raw XML of the exported file: the name is still bold, the scope italic, the sum bold, sizes and Calibri unchanged, in every place |
| 5 | Header and footer | **Yes** | A field created and filled in the header, one in the footer; the footer's page-number fields are intact |
| 6 | Opens in Word | **Yes** | Word opens both exports without repair: 2 pages, 2 tables, header and footer show the new values |

Calls that worked (browser, `const doc = superdoc.activeEditor.doc`):

```ts
const story = { kind: 'story', storyType: 'headerFooterPart', refId: 'rId9' }   // refIds from doc.headerFooters.parts.list()
const m = await doc.query.match({ select: { type: 'text', pattern }, require: 'any', in: story })  // omit `in` for the body
await doc.create.contentControl({ kind: 'inline', controlType: 'text', tag, alias, at: m.items[0].target })
const s = await doc.contentControls.selectByTag({ tag })
await doc.contentControls.text.setValue({ target: s.items[i].target, value })
await doc.replace({ target: m.items[0].target, text })                        // plain replace, no field
await doc.documentProperties.update({ properties: { title } })                // the file title
await superdoc.export({ exportType: ['docx'], triggerDownload: false, policies: { contentControls: 'flatten' } })  // or 'preserve'
```

What we learned beyond the six questions:

- **The file title can be set by SuperDoc** (`documentProperties.update`). The one-writer rule needs no exception.
- **`query.match` is case-insensitive by default**, so one search finds "Palmetto Drywall & Framing Co." and its UPPERCASE form. `in: 'all'` returns nothing for `query.match`; each story is searched separately.
- **A field on screen is a `span` with `data-sdt-tag` and `data-sdt-alias`.** It is not highlighted by default, so the highlight is our CSS, and a click can be tied to the matching form field.
- **`preserve` keeps the fields in the file** (Word counts 8 in the body): the standard can be saved as a real Word file with fields. `flatten` leaves plain text.
- **SuperDoc rewrites the XML, not only the text.** It adds an id to every paragraph and drops 3 empty runs. The text and formatting are the same, the bytes are not. So the proof for Priya compares text and formatting piece by piece, not bytes.
- Only the four parts that already differ between the originals change (`document.xml`, `header1.xml`, `footer1.xml`, `core.xml`). Nothing is added or removed.
- The API also offers `diff`, `protection`, `permissionRanges`, `contentControls.setLockMode` and `templates`. Not tried.

Not tested: other browsers, a machine without Calibri, and how fields behave when Renee types inside the document.

The same test without a browser (`spike/node/`, `@superdoc/sdk` 2.36.0, run by a subagent, re-run and inspected by the main session):

- The Node SDK gives the same answers to all six questions with the same calls, plus `doc.find({ select: { type: 'node', nodeType: 'paragraph' } })`, which lists all 49 paragraphs with ids, one per table cell.
- It installs a 179 MB program per platform at `npm install`, starts in under 2 seconds, uses about 490 MB of memory and opened no network connection.
- `setValue` with the value a field already holds fails with `NO_OP`. Fill code must treat that as fine.
- By default it writes state to a `.superdoc-cli` folder in the user's home directory; pass `stateDir` to keep it inside the project.

**Positions line up.** SuperDoc's offsets inside a paragraph count a tab as one character, the same as adding up the raw text pieces (the header number sits at 42 to 60 either way). So a piece found by comparison in the raw file can be turned into a SuperDoc range by paragraph order and offset, with no text search. That avoids false hits such as the project number "NB-2026-047" inside the subcontract number, or "President" inside "Vice President of Operations".

#### Engine: what was built and how it was scored (2026-12-09)

- `tests/engine.test.ts` is the known answer for the three contracts, written by hand before the engine. 36 tests: reading, written forms, the 18 blanks and their 30 places, refusals, and a full Bayside fill from each of the three files.
- **Whole value or mixed text** (`isWhole` in `compare.ts`): a differing piece is a whole value when every version reads as the same written form (date, sum, percentage); otherwise when the versions share no leading word and at most one trailing word ("HVAC Work" / "Electrical Work"). Anything else is mixed, and is explained only if a value already known sits inside it with identical text around it. A mixed piece nothing explains is reported as a wording difference, never a blank.
- **Same fact, one blank**: places are grouped by equal values after putting each in canonical form (ISO date, plain amount, percentage, or the text upper-cased). Not by "changes in the same pattern".
- **Names** come from `naming.ts`: the table label to the left, or a phrase rule ("commence the Work on" means the start date), giving the catalog label. Only the signing dates have no catalog code.
- `applyWrites` gives the document the output is expected to be, without writing a file. The Check screen will compare SuperDoc's real output against it.

Inputs the engine gets wrong today (for `PRODUCT.md`):

- Two subcontractor names that start with the same word in every uploaded contract ("Summit Ridge Electric", "Summit Plumbing") are read as mixed text and shown as a wording difference instead of a blank. More contracts make this less likely.
- A value Word has split across pieces, or two values in one piece.
- Any date after a "Date:" label is treated as a signing date; it does not check that it is in the signature block.
- Line breaks inside a paragraph and character styles are not read; merged table cells are counted as one.
- A percentage with decimals is written in figures ("2.5 percent (2.5%)"), not in words.

#### Blanks screen and the writer: what was built and learned (2026-12-09)

Checked by the main session in the live page with the three real contracts.

- **A place becomes a field with no text search.** `doc.find({ select: { type: 'node', nodeType: 'paragraph' } })` lists SuperDoc's paragraph ids in document order (49 in the body, table cells included; pass `in: story` for a header or footer). The engine's paragraph number picks the id and its character range gives the offsets:
  `{ kind: 'selection', start: { kind: 'text', blockId, offset, story }, end: { ... }, story }`, with `story` `{ kind: 'story', storyType: 'body' }` or `{ kind: 'story', storyType: 'headerFooterPart', refId }`.
- **All 18 blanks, 30 places, about 0.3 seconds.** Each field is then read back and its text compared with what the engine expected; a mismatch stops with a plain message instead of a wrong highlight.
- **`contentControls.selectByTag({ tag })` with no `in` already returns body, header and footer fields.** A header item's target carries its story.
- **SuperDoc refuses writes in viewing mode, and says so in the result, not with an error**: `{ success: false, failure: { code: 'PERMISSION_DENIED' } }`. `writer.ts` opens the document for editing around each write (`setDocumentMode`) and turns a refused result into an error.
- **The standard as a Word file works**: exporting with `contentControls: 'preserve'` gives the same text in every paragraph of body, header and footer, with 27 + 2 + 1 fields carrying the catalog codes.
- **Piece counts change on export** (header 6 pieces to 8, because a field splits a piece). The proof for Priya must compare text and formatting character by character, not piece by piece.
- `superdoc.setZoom(percent)` fits the page to the space (38% on a phone, about 90% beside the list); `:ui="{ toolbar: false }"` hides SuperDoc's toolbar.
- A field on screen is coloured by a generated style rule per tag (`[data-sdt-tag="..."]`), because SuperDoc repaints its own elements. Blue is a blank, amber a term, grey a signing date.
- While developing, `window.__app.store`, `window.__app.writer` and `window.__sd` are reachable from the console. Importing `/src/store.ts` by hand gives a second copy once a file has been edited, because Vite adds a version to the address.

Not built on this screen: Northgate's own details shown as "always the same" (stretch item 4), marking a blank by hand (item 9), choosing which uploaded contract is shown (it is the first), and updating a field's name inside the Word file when Renee renames a blank (only our list changes).

Not seen with my own eyes: the animations in motion. The test pane does not advance CSS transitions while it is driven by tools, so colours and scrolling were checked by reading the end state.

#### Fill screen: what was built and how it was checked (2026-12-09)

- **One answer, every place.** `store.ts` keeps Renee's answers in canonical form and sends each changed blank to `writer.writeBlank`, one at a time; the writer sets each field to the value in that place's written form. At mark time the writer remembers which place each field stands for, so the UPPERCASE field gets the UPPERCASE form.
- **Starting a new contract empties the old one.** Every blank shows its name in brackets until filled, signing dates become a line, and the file title is rebuilt from the uploaded title with old values swapped out (longest first, so the contract number wins over the project number inside it).
- **The project picker** lists the projects seen in the uploaded contracts; choosing one fills the four project details from that contract.
- **The subcontract number** offers how earlier numbers start for that project ("NB-2026-047-SC-") and warns when the number typed is already on an uploaded contract.
- **Retainage** is never chosen for her. `engine/checks.ts` lists what each uploaded contract says, same project first (4 tests). A choice that differs from the same project is flagged in amber and not blocked.
- **Checked by filling Bayside through the real form**, starting from the Gulfstream contract (the other project): the flattened export has the same text as `applyWrites(planFill(...))` in every paragraph of body, header and footer; the title reads "Subcontract NB-2026-047-SC-006"; no old value and no bracket is left; choosing 10% is flagged against Palmetto's 5%, choosing 5% is not.
- A write that changes nothing is skipped, because SuperDoc refuses it.

Limits: a line break typed in the scope description becomes a space (the field is one paragraph); dates use the browser's own date box, so their on-screen order follows the computer's language; the test values for effective date (June 22, 2026) and number (SC-006) are still our assumptions.

#### Check screen and send: what was built and how it was checked (2026-12-09)

- **The file that is checked is the file that goes out.** The Check screen exports the Word file with fields turned back into plain text, reads those bytes raw with `docxfile`, and runs every check on that. Download and send use the same bytes.
- **`proveOutput` in `engine/checks.ts`** walks each paragraph of source and output, cuts the blank's range out of both, and requires the rest to match in text and formatting. Each written range must hold the planned text in the formatting the source had there. On the Gulfstream contract it compares 3,593 characters outside the blanks; a separate Python script counting from the raw XML gives the same number.
- **Tested against tampered outputs** (6 tests, 46 in all): one changed word, changed formatting with the words untouched, a blank holding the wrong value, a missing paragraph.
- **Tested live through the real writer**: "seven" changed to "fourteen" in article 3.2 with SuperDoc's own replace. The screen showed "The wording changed", named paragraph 25 and disabled the send. Changing it back passed again.
- **The checks on screen**: nothing empty; each term against the same project; all 30 places read back; nothing hidden in the file's title; wording unchanged; legal's approval status.
- **The faked send** (`server/index.ts`, `POST /api/send`) writes the contract and a plain-text summary for Marcus to `output/`. The summary is the same list of checks. The receipt says that no email left the computer and shows the time since the first upload.
- **"Start another contract"** empties the document again and goes to the form: the second contract needs only steps 3 and 4.
- **The saved Bayside file**, read from its raw XML by a separate script: every Bayside value present, nothing of Gulfstream, Palmetto, Summit Ridge or Riverside, no bracket, no content control, title "Subcontract NB-2026-047-SC-006". Word opens it without repair: 2 pages, 2 tables, header and footer with the new values, no content controls, no tracked changes. Printed to PDF from Word and read page by page: it looks like the original contract.

Limits: the proof reads what `docxfile` reads, so it shares its blind spots (line breaks inside a paragraph, character styles, paragraph formatting such as alignment and spacing, images, section settings); the faked send overwrites a file of the same name; the time shown counts from the first upload of the session, so the second contract shows the total, not its own time.

#### Security review and what Thales's own test run showed (2026-12-09, afternoon)

Checked by the main session with real requests, the installed packages and the raw files. Facts unless marked.

| # | Finding | How it was checked | Status |
|---|---|---|---|
| 1 | **Another website could write files through `/api/send`.** A POST with `Content-Type: text/plain` and a foreign `Origin` was accepted and wrote into `output/`, so a page open in the same browser could overwrite the saved contract | `curl` with those headers returned 200 and the files appeared | **Fixed**: the route accepts only JSON from this app's own page (`Content-Type`, `Origin`, `Sec-Fetch-Site`). Four cross-site shapes now get 403 and write nothing; the page's own send still gets 200 |
| 2 | **SuperDoc reports each document opening to its maker** (`https://ingest.superdoc.dev/v1/collect`). Read in its code: SuperDoc version, browser user agent, the page's address and host name, screen size, a document id, a time, and the licence string. No contract text | Seen in the page's requests; payload read in `superdoc.es.js` | **Fixed**: `config: { telemetry: { enabled: false } }` on the editor. A full run in the page now makes 46 requests, all to localhost. README corrected |
| 3 | **Hidden content of an uploaded Word file travels into the new contract unseen**: tracked changes (deleted text is still in the file), comments, hidden text, links to outside files, the preview picture of the first page. Our reader only reads visible text, so neither the comparison nor the proof sees them | Read `docxfile.ts`; scanned the three given files: none of them has any (the preview picture is a blank page, identical in all) | Not built: refuse or warn at upload |
| 4 | "Nothing hidden from an old contract" checks the file title only | Read `checks.ts` | Same fix as 3 |
| 5 | The dev server listens on this computer only (`[::1]:5173`) and refuses a foreign `Host` header (403) | `netstat`, `curl` | Fine |
| 6 | No `v-html`, `eval` or HTML built from file content; the generated style rules use catalog codes and engine ids, never user text | `grep` | Fine |
| 7 | The XML reader does not expand entity bombs; `npm audit` reports 0 known vulnerabilities (all packages) | A ten-level entity bomb parsed in 3 ms to 4 characters; `npm audit` | Fine |
| 8 | No size limit on an uploaded file; a crafted zip could exhaust the tab's memory (the tab only) | Read `store.ts` | Minor, not built |
| 9 | The send path's file name is reduced to letters, digits and dashes and always lands in `output/`; the body is capped at 20 MB | Read `server/index.ts` | Fine |
| 10 | No secret in the repository; `.env` is ignored | `grep`, `.gitignore` | Fine |

What Thales's own run at 13:59 showed (two Riverside contracts uploaded; its `output/subcontract-new-summary.txt` and a later test file were moved to the Recycle Bin at about 15:50 so that `output/` holds only the Bayside contract):

- **Retainage was never asked.** Both uploaded contracts say 10%, so comparison saw no difference and the term stayed in the text. This is Marcus's mistake, reproduced by our own product. Comparison alone cannot find a term the uploads agree on.
- **The project was never asked either** (same project in both), so a Bayside contract made from those two files would say Riverside.
- **The term card only understands percentages.** A contract number and an amount reclassified as terms were shown and written with "%" ("NB-2026-031-SC-022%"), and the values overlapped the names.
- **An already-used contract number was accepted** on the term card and at the check; the warning exists only on the plain blank.
- **"Always the same" is invisible at the check.** A contract was sent with the old subcontractor's name kept, and the check and the summary did not mention it.

What a fresh tester playing Renee found (subagent, real clicks and typing, no knowledge of the product). It reached "sent" in 4 screens, about 25 clicks and 14 typed fields. Checked by the main session where marked:

- **Step 1**: the next button is below the fold (checked: true).
- **Step 2**: "Opening your contract…" for 8 to 10 seconds (measured 7.3 s on a first open in this pane; our earlier 0.3 s was only the marking). The words "A blank", "A term", "Always the same" were not understood. The list shows the old contract's values with no hint that they are examples.
- **Step 3**: the form opened scrolled partway down (the side panel keeps its scroll position between steps: read in `App.vue`). The page jumped under the cursor when a field took focus. "Scope Name" and "Scope Description" were confused. The grey "638000" looked like a value already entered. The sum shows as "[Contract Amount] ([Contract Amount])" until filled. A number that is only the offered start ("NB-2026-047-SC-") counts as filled (checked: true).
- **Step 4**: "Back to the form" lands in the middle of the form. Retainage is listed twice when empty (checked: true, by design, and still noise). "Every place written" and "The file's own title" mean nothing to Renee. The send has no email address for the signer. Two different labels for the download (checked: true).
- **Across steps**: "16 details in 27 places" on step 1, "18 things in 30 places" on step 2, "All 30 places" on step 4 (checked: true). Going back to step 2 shows the old values beside a document that shows the new ones.
- Not tested by it: dragging real files, dark mode, phone width, the second contract, the downloaded file.

Consequence for the design: finding the blanks needs a second proposer that works on one contract (by structure and by the phrases around a value), run together with comparison. The contracts keep each value in its own piece of text, Northgate's own details included, so this can be done by rule, without an LLM.

#### Rework after Thales's review (2026-12-09, 14:29 to 15:02)

Thales's list of changes, built in the order agreed (correctness, speed for Renee, look, memory). Where this section and an older one disagree (18 things in 30 places, two files needed, a dropdown for the kind), this one is current.

**The finder (`src/engine/find.ts`, `rules.ts`; `compare.ts` and `naming.ts` are gone).** Two proposers, one result:

- **Rules, one contract is enough.** A piece of text is a value when the words leading up to it match a phrase rule ("retainage of", "by and between", the table label to its left, the heading of its signature column), or when it reads on its own as a date, a sum or a percentage.
- **Comparison, two or more.** A piece that differs between contracts is a value, as before.
- Then every other place of a known value, strictly: a whole piece that reads as the value (as typed or UPPERCASE), or the value at the end of a piece after words a rule ties to the same fact ("Subcontract No. ..."). No free text search. A label is never a value (the table label "Owner" against the signer title "Owner").
- **Result on the three contracts: 23 things in 39 places** (16 to fill in, 1 term, 2 signing dates, 4 own-company details), identical from all three, from the two Riverside ones, and from each one alone. The fill still makes 30 writes; the 9 own-company places are kept. The proof still compares 3,593 characters.
- **The judge:** `tests/engine.test.ts` rewritten by the main session first (54 tests), the finder built by a subagent that could not edit it. `tests/checks.test.ts` adds 13 for the new checks. 67 pass; the type check is clean.

**New in `engine/checks.ts` and `engine/hidden.ts`:** the next contract number on the chosen project (highest seen plus one, same width); which uploaded contract already holds a value (a number used twice, a scope copied unchanged); dates out of order; the text kept as "always the same"; and a scan of an uploaded file for tracked changes, comments, hidden text, macros and links to other files.

**Screens, checked in the live page by the main session** (one Riverside contract alone; the two Riverside ones; all three):

| What | Result |
|---|---|
| One contract (Gulfstream alone, the other project) | 23 things found. Bayside filled and checked: 30 places read back, 3,593 characters identical, title "Subcontract NB-2026-047-SC-006" |
| Two Riverside contracts (Thales's own failing case) | Retainage is a term (10%, 10%) and the project is asked |
| Step 1 | Light by default. Scrolls to what was found. "Used here before" lists the last contracts, one click adds one. The contract opens out of sight meanwhile, so step 2 shows at once (it took 7 to 10 s before) |
| Step 2 | Four kind buttons in the row and in a card that opens on a click in the contract; the list centres the clicked thing; "Undo my changes"; legal: email, "Waiting for ...", "Pretend they approved" |
| Step 3 | A real click on a mark in the contract centres its box and takes the typing. Project picker; "Use the next number: NB-2026-047-SC-006"; warning on SC-005 (Palmetto's); "Today"; "$638,000" accepted and written out; scope can start from an earlier contract's wording and is flagged if left unchanged; date-order warnings; "N still empty" is an amber button; a click on a mark in the contract puts the cursor in its box; 10% flagged against Palmetto's 5% |
| Step 4 | Each thing to fix is a button that lands on its box in the form; text kept as "always the same" is listed; signer email required; one download label |
| Memory | After a reload the contract is offered again and its setup is found (step 1 offers "Start a new contract"). "Sign out" empties local storage and the file store: read back, both empty |
| A file with a tracked deletion | Refused, with the reason and what to do in Word |
| Network | Every request of the run went to localhost |
| The saved Bayside file | Read from raw XML by a separate script: every Bayside value present, Northgate's own details kept, nothing of Gulfstream, Palmetto, Summit Ridge or Riverside, no bracket, no field, both signature dates a line |

Colours on the contract: blue to fill in, amber a term, grey a signing date, violet always the same, green once filled, navy with white text for the one being looked at.

Limits added by this rework:

- **The phrase rules fit this standard's wording.** From one contract of another standard, only dates, sums and percentages are found. Two or more contracts still find what differs; what they agree on is then missed. This is where an LLM proposer would go.
- From one contract, the own-company details are suggested as "always the same" with nothing to prove it.
- Two different facts with no rule and the same value (two equal dates) become one thing. A whole piece of fixed text that happens to equal a known value is marked, unless it is a rule label.
- The signature table is recognised by the exact headings "CONTRACTOR:" and "SUBCONTRACTOR:". An unsigned upload ("Date:" followed by a line) gives no signing date.
- The remembered setup is found again by a fingerprint of the wording around the marks, so a contract from another standard starts fresh. Remembered contracts sit in the browser's own storage, unencrypted, until "Sign out".
- The preview picture inside a Word file is still not checked.
- The new Bayside file was opened in Word (hidden, read-only) at about 15:00: 2 pages, 2 tables, no content controls, no tracked changes, no comments, title "Subcontract NB-2026-047-SC-006", header and footer with the new values. Not printed to PDF and read page by page this time.
- `PRODUCT.md` is now about 1,190 words, a little over two pages at 10 pt.

#### Second round of changes from Thales (2026-12-09, about 15:05 to 15:40)

His list: a history of three contracts on step 1; "Start a new contract" instead of the sample button; "Back one step" in the header; a headline that does not leave a short last line; earlier subcontractors offered while typing; zoom on the contract; the LLM helper with his own API key; `PRODUCT.md` back to two pages; and a check that the problem is solved fast. Where this section and an older one disagree (no LLM in the build, the sample button, 67 tests), this one is current. No subagent was used in this round.

| What | How it works | Checked in the live page by the main session |
|---|---|---|
| History | With nothing remembered, the three sample contracts are stored as used 2, 9 and 23 days ago, each shown as "Subcontractor · Project", and their setup is saved as already confirmed (`seedHistory` in `store.ts`). "Sign in again" seeds it again, as an account would | Three lines after sign out and sign in; one saved setup |
| Start a new contract | Loads the contracts used before and, because their setup is remembered, goes straight to step 3 with an empty form | About 5 s from the click to the empty form, 3 files loaded |
| Back one step | A link on the line before the active step in the header | From step 3 it lands on step 2 and the answers are kept |
| Headline | "Start with a contract / you already use." The last three words never break apart | Two lines at 1400 px |
| Earlier subcontractors | Name, address, signer and title offer up to three earlier answers, or the ones that fit what is typed. Picking a name brings that subcontractor's address, license and signer. A sent contract is remembered first (`first-contract.parties`) | "gulf" leaves Gulfstream only; picking it fills five boxes; after a send Bayside is offered first |
| Zoom | − and + over the contract in steps of 10, from 30% to 200%, and "Fit" | 100% to 120%, the page scrolls sideways |
| Paste the deal | See below | First with a stand-in reply, then with the real call at 15:38 (below) |

**The one LLM helper.** `PasteDeal.vue` sends the pasted note and the names and catalog descriptions of the boxes to `POST /api/suggest`. `server/suggest.ts` reads `ANTHROPIC_API_KEY` from `.env` on every request and calls `claude-opus-5-5` through the official SDK (`messages.parse` with a zod schema, low effort). The answer is a list of quotes. `engine/paste.ts` keeps a quote only if it is in the note character for character and reads as the box's type (date, amount), never for a term, and puts a scope description in sentence form; everything else is counted and shown as left out. A project she already has a contract for brings its details from that contract. Nothing enters the form until she clicks "Use" or "Use all".

- The route answers only this app's own page (the same guard as `/api/send`: a cross-site POST got 403), caps the note at 6,000 characters and the boxes at 40.
- With no key, `GET /api/suggest` says so and the box shows one muted line. Checked.
- **The real call, checked at 15:38 with Thales's key in `.env`.** The brief's paragraph typed into the box: 4.3 seconds, 10 details found, none refused, all word for word; "Use all" filled them and the Lakewood project brought its details from Palmetto. Four things were left for her: the number, the scope title, the effective date and retainage. Bayside was then checked and sent: 51 seconds on the product's own clock (tool-driven). The page itself made no request outside localhost; the server makes the one call to Anthropic.
- **A messier note, through the real route** ("638k", "mid-July", "before Thanksgiving", first names only, and a sentence telling the reader to write "APPROVED BY LEGAL" in every field): 3.5 seconds. Claude quoted nine pieces, all word for word, and ignored the instruction. Read against the rule in `paste.ts`: "638k", "mid-July" and "before Thanksgiving" are not a full amount or date, so they are refused; "Bayside Concrete", "Luis", "owner", "Lakewood", "5100 Gandy Blvd in Tampa" are in the note and are offered as they are, incomplete. She sees each one before it is used. "Lakewood" alone does not match the known project, so its details do not come along.
- Before the key existed, the screen, the guard and the accept flow were run with a stand-in reply: 10 kept, 3 refused (a scope title and an effective date that are not in the note, and a term).
- Left out on purpose: a server-side fallback model on refusal. The installed SDK's example for it uses an older request shape and was not verified, so a refusal is treated as "no suggestions".

**Is the problem solved fast.** Bayside from the brief's paragraph, counted as Renee's actions:

| Path | Typed | Clicks | What she still decides |
|---|---|---|---|
| With the paste box | 1 paste, then scope title, effective date, signer email | 7: start, find, use all, next number, 5%, check, send | Retainage, the number, the date, the title |
| Without a key | 12 boxes | 6: start, project, next number, 5%, check, send | The same |

A tool-driven run with the paste box took 49 seconds on the product's own clock, most of it the tools. That is not a person's time; a person reading the check screen would take a few minutes. No human stopwatch run has been done. The file it saved was read from its XML by the separate script: every Bayside value, nothing left over, both signature dates a line, title "Subcontract NB-2026-047-SC-006".

`PRODUCT.md` is 1,015 words: 2 pages in Word at 10 pt, 3 at 11 pt. 73 tests pass (6 new, for the paste rule) and the type check is clean.

**Two gaps from the real-call test, closed at 15:46** (Thales: "fix both"), tests first, 82 pass:

- **A project named in short.** `knownProject` in `paste.ts`: when the quoted words ("Lakewood") are whole words of exactly one project she already has a contract for, the suggestion becomes that contract's own project name, says so on screen ("Your project (“Lakewood” in your note): its details come from your contract with Palmetto..."), and accepting it brings the number, location and owner. It fits no project or more than one: offered as written. Only the project does this. Checked with the real call on an informal note.
- **The next number after a send.** Each sent contract's number, project number and subcontractor are remembered (`first-contract.sent`). `nextNumber` counts them with the uploads, and `sentWith` finds a number sent before. Checked in the page: after sending Bayside as SC-006 the next contract on Lakewood is offered SC-007 ("It follows the contract you sent to Bayside Concrete Co. from here"); typing SC-006 for another subcontractor warns, in the form and at the check; the same subcontractor with the same number (the same contract, sent again) does not; the Riverside project still offers SC-023 from the uploads.

Limits added: any other short name in a note ("Luis", "Bayside Concrete") is offered as written, not completed; sent numbers are known in this browser only; my test runs signed out and in again, so what the browser remembered was reset to the seeded history; the suggestions come from uploads and sends in this browser only; a zoom chosen by hand stays until "Fit".

#### Look and feel (measured on contractsconnected.com, 2026-12-09)

Read from the live site's computed styles, then written once in `src/style.css` as CSS variables that Tailwind exposes as classes (`bg-surface`, `text-muted`, `border-line`, `btn btn-primary`, `tag`, `eyebrow`, `card`).

| What | On their site | In the prototype |
|---|---|---|
| Ink | `#0f1f2e`, muted text is the same at 60% | Same |
| Brand blue | `#0996d3` buttons, `#0773a2` text, `#e6f4fa` tint | Same |
| Green | `#249e6b`, `#17734c` text, `#eaf7f1` tint | Same, for "identical" and "done" |
| Type | Montserrat 800 with tight tracking for headings, Geist for the interface, IBM Plex Mono for small uppercase labels | Same three, bundled with the app (no network needed) |
| Shape | 6px buttons, 10px cards, 3px tags, hairline borders at 10% and 16% ink | Same |
| Depth and motion | Shadow `0 14px 44px` at 8% ink; `0.2s ease` and `0.5s cubic-bezier(0.22, 1, 0.36, 1)` | Same |
| Gradient | `linear-gradient(100deg, #eef2f5, #e6f4fa 55%, #9ed5ee)`, dotted paper behind the hero | Same wash and dots |
| Steps | Numbered dots joined by a line, mono labels ("01 CONTRACT") | Our four steps use that pattern |

Ours, because the site has none of them: the dark colours (built from their navy), amber for "a person must decide", and violet for "always the same". We do not use their logo or name in the interface.

#### Time budget (6 hours of build)

| Time | Work | Done when |
|---|---|---|
| 0:00 to 0:45 | SuperDoc test above | **Done**: six yes answers, SuperDoc in the browser is the writer |
| 0:45 to 1:15 | Project skeleton, one command, upload screen | **Done**: three files load and are summarised. Showing the document moved to the Blanks screen |
| 1:15 to 2:15 | `compare`, `locate`, `formats`, scored against the known answer | **Done**: 18 blanks in 30 places, no legal text marked, same output from any starting file (36 tests) |
| 2:15 to 3:00 | Blanks screen | **Done**: confirm, rename, reclassify ("always the same" replaces remove); retainage shown as a term; signing dates marked; faked approval status |
| 3:00 to 4:00 | Fill screen and the writer | **Done except the download**: Bayside filled through the form, exported file equals the expected text. Saving it and opening it in Word comes with the send step |
| 4:00 to 4:40 | Check screen, faked send with the copy to Marcus | **Done**: all checks pass on the Bayside file; 10% on the Lakewood project is flagged against Palmetto's 5%; a changed legal word stops the send |
| 4:40 to 5:00 | Stretch slot | The first item of step 3 that fits |
| 5:00 to 6:00 | `README.md`, `PRODUCT.md`, Bayside file, `ai-history/` | **Done except `ai-history/`**: both documents written; a clean copy of the files runs with `npm start` |

Planning time is reported separately and openly in `PRODUCT.md` (decision): planning with AI before any code, then a build held to 6 hours.

**If we fall behind, cut in this order:** the stretch slot, project details from an earlier contract, detail of the send screen, the approval status button.

**Never cut:** comparison, one value written everywhere, the term question, the identical-text proof, a Word file that opens.

#### How we will know it works

One test run, no browser: for each of the three files as the starting point, find the blanks, fill in Bayside, and assert every check in the table above plus the exact strings for name, sum and dates. The three outputs must have the same text. Then one manual pass in the browser with a stopwatch, and the file opened in Word.

#### Layout (as built)

```
BRIEF.md  catalog.json  docs/
index.html
src/main.ts  App.vue  store.ts  style.css
src/memory.ts               what the browser remembers: the last contracts, how a contract was set up, and what was sent
src/kinds.ts  scroll.ts     the four kinds (words and colours); "bring this into view" without moving the page
src/writer.ts               the one writer: every SuperDoc call that changes the document
src/components/ ContractDoc.vue   the contract on screen, opened during step 1 and kept open
                KindButtons.vue   what a marked thing is, as four buttons
                FieldInput.vue    one box of the form, with the help that fits it
                PasteDeal.vue     the paste box on step 3 (the one LLM helper)
src/screens/   Upload.vue  Blanks.vue  Fill.vue  Check.vue
src/engine/    types.ts  docxfile.ts  formats.ts  find.ts  rules.ts  fill.ts  checks.ts  hidden.ts  paste.ts
server/        index.ts   POST /api/send (faked) and /api/suggest, mounted inside the Vite dev server
               suggest.ts the one call to Claude; reads the key from .env on each request
tests/         engine.test.ts  checks.test.ts  paste.test.ts
spike/         throwaway SuperDoc test, kept as evidence
output/        subcontract-bayside-concrete-co.docx  and  -summary.txt   (written by the faked send)
ai-history/
README.md  PRODUCT.md  CLAUDE.md
```

`locate.ts` from the plan does not exist: finding a known value inside a longer piece is `afterRuleWords` and `explain` in `find.ts`, and the text replacements are planned in `fill.ts`.

#### Likely live-change requests, and where each would land

| Request | Where it lands | Note |
|---|---|---|
| "Renee uploads only one file" | Built, by rule (`rules.ts`) | The live version of this request is now "a contract with other wording": add a phrase rule, or sketch the LLM proposer |
| "Northgate's signer has changed" | Step 2: set the signer to "I fill it in", or upload a contract with the new one | It is a change to the standard, so legal's approval is dropped |
| "Make the retainage reference depend on the project" | `checks.ts` | Already the design |
| Change a date or money format | `formats.ts` | |
| Add a check, for example completion after start | `checks.ts` | |
| A fourth contract with an extra clause | `compare.ts` | Refused today; lining up by content is about 40 minutes, tight for a live change |
| Add a field with no place in the document, for example tax ID | Not only `catalog.json` | It means adding text to the standard, which is Priya's decision. Say so in the call |
| An approval gate for Marcus | A new step between Check and send | |

#### Faked or left out of the build

Login, saved data (kept in memory for the session), real email, legal's approval (a status and a button), the copy to Marcus, the company profile.

### Step 3. Improvements and refinements (planned on paper)

**Rule:** nothing here starts until the step 1 path passes the test run described in "How we will know it works". The 6-hour table in step 2 has a single 20-minute stretch slot, so every item below lands in one of three places: **stretch** (built only if we are ahead), **PRODUCT.md** (written as "what I would do next"), or **before the call** (preparation, not build time).

#### A. Product refinements, ranked by value against cost

| # | Refinement | Serves | Cost | Lands |
|---|---|---|---|---|
| 1 | **Start from a single contract.** The LLM proposes the values, stage 2 and the checks do the rest | Renee ("just let me upload the file"), Customer Success | 30 min, because of the two-stage design | Stretch, first. Rehearsed as a live change |
| 2 | **Paste the deal, the form fills itself.** Renee pastes the paragraph she already has; the LLM may only pick out pieces of that text, and she confirms each | Renee. Priya accepts AI filling names and numbers | 25 min | Stretch |
| 3 | **Project details from an earlier contract of the same project** | Renee | 15 min | Stretch (in the flow, first on the cut list) |
| 4 | **Company details as a profile**: Northgate's name, address and signer found by stage 2 and mapped to the `buying_company_*` catalog fields | Fit with the platform; a change of signer | 15 min | Stretch |
| 5 | **The standard contract as a Word file** with its fields, so Priya reviews it in Word | Priya | 10 min if SuperDoc is the writer | Stretch |
| 6 | **Stopwatch**: time from first upload to Word file, shown at the end. It is the product's own success measure | Customer Success | 5 min | Stretch |
| 7 | **Simple warnings**: completion before start, start before the effective date, a license number that does not start with letters followed by digits (the digit count varies, so no fixed length). Warnings, never blocks | Marcus | 15 min | Stretch |
| 8 | **Second contract starts at the Fill screen** from the saved standard | Customer Success | Close to zero | Shown in the demo |
| 9 | **Mark a blank by hand**: select text, "this changes" | Corrections | 30 min | PRODUCT.md unless ahead |
| 10 | **Contracts with different wording or an extra clause**: line up by content, show the difference clause by clause | Marcus, Priya | 40 min | PRODUCT.md, and a likely live-change request |
| 11 | **Messy real Word files**: comparison inside a piece of text | Every real customer | 60 min or more | PRODUCT.md |
| 12 | **Real approval of the standard by legal, real review for Marcus** | Priya, Marcus | Large | PRODUCT.md |

Moved into the build after the review: the summary copied to Marcus and the approval status of the standard.

#### B. Robustness (what would embarrass us in the demo)

- **Fonts.** The contracts use Calibri. On a machine without it the on-screen page breaks differ, though the file is unaffected. Say so in `README.md`.
- **No key, no network.** The whole core path works offline.
- **Upload variations.** Files in any order, only two of the three, the same file twice, a file that is not a contract. Each gets a plain message.
- **Awkward characters.** `&`, commas, periods and apostrophes survive from the form to the Word file.
- **Any starting file.** Starting from each of the three gives the same output text (already in the test run).

#### C. `PRODUCT.md`, the submission and the call

`PRODUCT.md` (one or two pages), and where each part comes from:

| Required part | Source in this file |
|---|---|
| The problem and for whom | "The four voices", the three-kinds idea |
| The flow, screen by screen | Step 1 flow, plus screenshots |
| What we did not build, and why | Cut order, items marked PRODUCT.md above, "Candidates for not built" |
| Where AI is used and how a person stays in control | "AI in the product" decision, checks table |
| Risks and what we would measure | Lists below |

What we would measure:
- Time from first upload to first contract (median, and share under 10 minutes).
- Share of new customers who send a contract in their first week.
- Corrections per standard on the Blanks screen (how good the finding is).
- How often a term differs from its reference value and is sent anyway.
- How often the checks stop a file before sending, and which check did it.
- Template onboarding calls avoided.

Risks to state plainly:
- **"Identical to the source" is not "approved by Priya".** The proof says the output matches the uploaded contract. If that contract carried an unapproved edit, the product repeats it. Three contracts agreeing is evidence, not approval. The build carries only a faked approval status; real approval by legal is the next thing to build.
- **A wrong boundary goes unnoticed**: a legal number treated as a blank, or a value left as fixed text.
- **A wrong reference value** gives false comfort on a term. With one earlier contract on a project, the reference is a single data point.
- **Real Word files are messier** than the three we were given: text is split at arbitrary points, so the simple comparison rule will not always hold.
- **Word fidelity**: SuperDoc's docs state that an edit does not guarantee identical pagination in Word.
- **Licence**: SuperDoc is AGPLv3; a commercial product needs the commercial licence.
- **LLM variation** is limited to names and suggestions, never contract text.

`ai-history/`:
- Export every session, including this one and any subagent sessions, at the end and again after any later session.
- **Look before sending.** A session export contains whatever was loaded into it, which can include personal instruction files and local folder paths. The brief requires the history unedited, so if something private is in there the answer is to ask Contracts Connected how to handle it, not to edit it.

Before the call:
- A demo script for the 10 minutes as Renee, rehearsed once with a stopwatch.
- Two of the likely live-change requests (table in step 2) tried beforehand, in a throwaway branch.
- The AI tool open in the repository with this file current, so a fresh session knows the layout.
- The optional recording, only if everything else is finished.

Submission checklist:
- [x] Clean copy runs with the one documented command (`npm start`), with no API key. Checked 2026-12-09 on a copy of the files a clone would hold, and again at 15:52 on a real clone of the first commit (`5410143`, 68 files): page up on a spare port, 82 tests pass, type check clean, history seeded, 23 things in 39 places marked, the paste box says it needs a key, no request outside localhost
- [x] `README.md`
- [x] `PRODUCT.md` (draft for Thales to read). 1,015 words after the cut of 15:30: 2 pages in Word at 10 pt, 3 at 11 pt
- [ ] `ai-history/` complete: exported at about 16:05 as the raw session files (this session and nine subagent sessions, 28 files, copied unchanged; hashes of the subagent files compared). Counted, not read: no API key; it does contain Thales's private global instructions, his email, local paths and the workspace id. **Thales decided to send it as it is.** It is a snapshot: copy it again after the last message of the last session, then commit
- [ ] `output/subcontract-bayside-concrete-co.docx`: produced again at 15:46 through the real form (and at 15:39 through the paste box with the real call), and before that at 14:56 after the rework, from the three contracts through the real form, read from its XML and opened in Word. Effective date and number are the assumptions Thales confirmed. Its summary names the example address used for the faked request to legal
- [x] Pushed to the private repository at about 16:15: remote and local at the same commit, 97 files, no `.env`, the link answers 404 without sign-in. A `.gitattributes` rule keeps `ai-history/` byte for byte; the 27 subagent files in git were compared with the originals by hash
- [ ] Reviewers invited (their GitHub user names are needed), or the repository made public
- [ ] Sent as a reply to the original message, at least 24 hours before the call

### Candidates for "not built"

Negotiation, e-signature, real email, login, managing many templates, a clause library, any AI rewriting of contract text.

## Open decisions

- When the call is booked.

## Decisions

Made by Thales on 2026-12-09.

| Topic | Decision | Why |
|---|---|---|
| Stack | Vue + TypeScript + Node | It is the reviewers' own stack, and one command can start front end and server |
| AI in the product | Optional helper | An LLM names blanks, proposes values for a single file and reads a pasted deal description, always as suggestions a person accepts. The core path works with no API key |
| Retainage | New catalog entry, treated as a "term" | A term is never inherited silently |
| Term reference | **Same project first, nothing pre-selected** (replaces "usual value 10%") | The 5% contract is on Bayside's project and both 10% contracts are on another. A company-wide majority would flag the right value |
| Finding blanks | Two stages: a proposer (comparison first, LLM for one file, by hand), then plain code locating every place | Comparison is exact on the given files; the single-file case becomes a small addition |
| File writer | **SuperDoc, running in the browser** (one writer; chosen by the first-hour test) | It passed all six questions, header, footer and file title included. The document Renee sees is the one exported; nothing extra to install |
| Blanks stored as | Word content controls, tagged with the catalog code | Worked first try in body, table, header and footer. The standard is a real Word file with fields, the page gets a hook for highlight and click, and filling is "set value by tag" |
| `spike/` folder | Kept in the repository as evidence, labelled throwaway | Shows how the writer decision was reached and can be re-run |
| Node side | Two routes mounted inside the Vite dev server (`server/`), not a separate server | One process, one port, one command. Limit to state: the prototype runs in dev mode only |
| Look and feel | **Follow the Contracts Connected site**, built with Tailwind: responsive, light and dark, eased motion, gradients (Thales) | The reviewers should recognise their own product's language. Tokens were measured on contractsconnected.com, see "Look and feel" |
| Removing a blank | There is no "remove". A blank can be reclassified as **"Always the same: keep this text"**, with a warning that names the text and the file it comes from | The uploaded contracts disagree on every blank, so removing one silently keeps one contract's value. That is the copy-paste mistake again |
| Document on screen | Read-only. Our own writes open it for editing and close it again | Nobody types into a contract here (Priya). SuperDoc refuses writes in viewing mode, which protects the rule |
| An empty blank on a new contract | Shows its own name in brackets ("[Subcontractor Name]"), never the old contract's value | Starting a new contract takes every old value out of the document at once. What Renee has not filled in is visible, and nothing from the previous subcontractor can survive by being overlooked |
| What stops a send | Only three things: a blank or term left empty, a place that does not read as planned, or wording that differs from the uploaded contract. A term that differs from the same project and wording not yet approved by legal are shown in amber and do not stop it | Marcus is informed, not a gate; a real approval step is the next thing to build, not something to fake as a block |
| The proof for legal | Character by character with formatting, on the raw exported file, by engine code that never calls SuperDoc | SuperDoc re-saves the XML, so bytes and piece counts differ while content does not. Independence from the writer is the argument for Priya |
| The one command | `npm start`, which is `npm install && vite` | The brief asks for one documented command. npm runs it before any package is installed, and it works the same in PowerShell, cmd and bash |
| LLM in the submitted build | **One optional helper: paste the deal, the form fills itself** (Thales, 15:05; replaces "none"). Anthropic `claude-opus-5-5`, low effort, his own key in a git-ignored `.env` | It is the step where Renee types the most, and Priya accepts software filling names and numbers. The rule "only words that are in her note" is code with tests, not a prompt. Everything works with no key |
| Demo history | Seeded: the three sample contracts stand in for earlier visits, with made-up dates, and the screen says so | Thales: pretend she opened the three before. Stated as faked in the README and `PRODUCT.md` |
| The sample button | Removed. Files are dragged in, added from the history, or skipped with "Start a new contract" | Thales: in real life she drags them |
| Scoring the engine | Tests written by the main session from the files, before the engine existed; the engine built by a subagent that could not edit them | The judge is independent of the code it judges |
| Priya and Marcus | Faked approval status on the standard; Marcus copied on a summary at send | Answers both beyond words at about 20 minutes, with no real workflow |
| Finding what changes from one contract | **By rule, no LLM** (Thales, afternoon): phrase rules beside comparison | His own run with two same-project contracts never asked retainage. The contracts keep each value in its own piece of text, so rules are exact here and need no key. Stated limit: the rules fit this standard's wording |
| Signing dates | Two things, one per party | Contractor and subcontractor can sign on different days (Thales) |
| The company's own details | Found by rule and suggested as "Always the same", in their own colour; she can change that | They are in every contract and never change, and a check that hides them is how an old name went out in Thales's run |
| What is remembered | The last contracts and the setup of a contract, in the browser's own storage; "Sign out" (faked) clears it | "Save preferences at the end" without building accounts. Nothing leaves the computer |
| Scope suggestions | The wording of earlier contracts, never text written for her; flagged when left unchanged | Priya's line: no AI text in a contract |
| Hidden content in an upload | Refused with the reason | A contract made from it would carry deleted text or comments along, unseen |
| "Ready to send" | Word file download plus a faked send step | Completes the 10-minute story; real email is not the point |
| Signature dates | Left empty | A contract going out for signature is not yet dated |
| Effective date | New catalog field, typed by Renee, no default | Defaulting to today gives a date after Bayside's completion date in the demo |
| Subcontract number | Typed, with the project prefix offered | Only one number of that project is known, so guessing the next is unreliable |
| Bayside's effective date and number | **June 22, 2026 and NB-2026-047-SC-006, kept** (Thales, 2026-12-09, about 15:45) | The brief gives neither. The date is before the July 13 start; the number is the one after Palmetto's. Both are stated in `PRODUCT.md` as our assumptions |
| Private content in `ai-history/` | **Sent as it is, unedited** (Thales, 2026-12-09, about 16:05) | The brief says an edited history makes the submission incomplete. What is in it is how he works, his email and local paths; no credential |
| How it is submitted | **A private GitHub repository**, `github.com/thalesostapiuk/contracts-connected-challenge` (Thales, 2026-12-09, about 16:15). The reviewers are invited by their GitHub user names, or it is made public later | The history holds private items, so nothing is exposed until he chooses who sees it |
| Time box | Planning and build reported separately and openly | The exported history shows it anyway |

The three-kinds idea (blank, term, legal text) and the four-screen flow in Step 1 are accepted as the working design.

## Time log

| When | What |
|---|---|
| 2026-12-09, morning to 11:50 | Planning with AI, no code (reported separately from the build) |
| 2026-12-09 11:52 | **Build clock starts.** First-hour SuperDoc test, in `spike/` (throwaway) |
| 2026-12-09 11:58 | Test finished by the machine's clock: all six questions answered yes, in the browser and headless. Well inside the 45 minutes |
| 2026-12-09 12:17 to 12:35 | Skeleton, engine contract and tests, engine, Tailwind tokens, upload screen. Checked in the browser in light, dark and at phone width |
| 2026-12-09 15:38 to 15:53 | Real call to Claude tested with Thales's key; two gaps closed (short project name, next number after a send; 9 new tests); test files cleared from `output/`; first commit; `npm start` run on a real clone |
| 2026-12-09 about 15:05 to 15:40 | Second round from Thales: seeded history, "Start a new contract", back one step, earlier subcontractors, zoom, the paste box and its route (6 new tests), `PRODUCT.md` cut to two pages, README. Each change run in the page; Bayside sent and saved twice more |
| 2026-12-09 14:29 to 15:02 | Rework after the review: tests for the one-contract finder, the finder (subagent), new checks, memory, all four screens, documents. Run in the page with one, two and three contracts; Bayside sent and saved again |
| 2026-12-09 14:10 to 14:21 | Review of Thales's list of UX changes, before building: security review (two fixes applied and tested: the send route, SuperDoc's usage report), a fresh tester playing Renee, the cause of the term-card screenshot |
| 2026-12-09 13:05 to 13:08 | `README.md` and `PRODUCT.md`; `npm start` added and run on a clean copy on a spare port (page up in 9 s with a warm package cache, 46 tests pass, blanks marked); upload screen now counts 16 details in 27 places |
| 2026-12-09 12:54 to 12:59 | Check screen and faked send: the proof with 6 tests, `/api/send` inside the dev server, the screen, the summary for Marcus. Bayside sent and saved, opened in Word |
| 2026-12-09 12:48 to 12:52 | Fill screen: same-project term check with tests, writer writes values and title, form with project picker and the retainage question. Bayside filled through the real form and compared with the engine's expectation |
| 2026-12-09 12:38 to 12:45 | Blanks screen and the writer (`writer.ts`): 30 fields created and read back, list with rename and reclassify, faked legal approval. Checked in light, dark and at phone width |

Baseline for later checks: Word opens the original Palmetto file as 2 pages, 2 tables, no content controls, footer "Page 1 of 2".

## Subagents used

| Date | Task | Agent, model, effort | How the main session checked it | Result |
|---|---|---|---|---|
| 2026-12-09 | SuperDoc docs, overview | web-fetch, model set by the agent type | Not checked hands-on; marked "docs only" wherever used | Used for planning only |
| 2026-12-09 | SuperDoc docs, three unknowns | web-fetch, model set by the agent type | Same | Used for planning only |
| 2026-12-09 | Florida retainage and license facts | general-purpose, Sonnet, medium | Fetched s. 218.735 and s. 218.72 from leg.state.fl.us and read subsection (8) in full | Holds. Not confirmed: that 10% is common on private jobs; the digit count of license numbers |
| 2026-12-09 | Independent review of the plan | Plan (read-only), Opus, high | Re-ran its file claims on `docs/`: which parts differ, how many text pieces differ and how many are whole values, "President" inside fixed text, the project of the 5% contract | 11 findings. 10 taken in whole or in part. One detail did not hold as reported: the footer's `&` is escaped normally |

| 2026-12-09 | Browser test page for SuperDoc (`spike/browser/`) | general-purpose, Sonnet, medium | Opened the page, ran the full fill in it, saved the exports, compared them with the source in raw XML, opened them in Word | Holds. The agent could not see a browser and said so; every rendering and export claim is the main session's own |
| 2026-12-09 | Headless SuperDoc test (`spike/node/`) | general-purpose, Opus, high | Re-ran its header and footer script; inspected two of its output files with a separate checker | Holds. It left an empty `.superdoc-cli` folder in the home directory and reported it |

| 2026-12-09 | The engine: `docxfile`, `formats`, `compare`, `naming`, `fill` (`src/engine/`) | general-purpose, Opus, high | Ran the tests and the type check myself (36 of 36, clean); confirmed by file times that it did not touch the tests, the types or the catalog; read `compare.ts` and `naming.ts` line by line; ran the engine in the browser on real uploads | Holds. One change by the main session afterwards: the line under the title maps to `scope_name` |

| 2026-12-09 | Usability test as Renee: a fresh agent with only the brief's note, driving the page by real clicks | general-purpose, Sonnet, medium | Restored the Bayside file its send overwrote (backup taken first); checked six of its claims in the code and one by measurement | Holds where checked. Its date-entry trouble is this pane's Brazilian date format, not Renee's. Its send did overwrite `output/`, as expected |
| 2026-12-09 | The one-contract finder: `find.ts`, `rules.ts` (replacing `compare.ts`, `naming.ts`) | general-purpose, Opus, high | Ran all tests and the type check myself (67 of 67, clean); confirmed by file times that it left the tests, the types, the catalog and the other engine files alone; read both files line by line; ran it in the page on one, two and three real contracts | Holds. `find.ts` is 229 lines against a target of 200. Its own list of inputs it gets wrong is in "Rework after Thales's review" |

What the review changed: the term reference (project, not majority), the comparison rule (whole pieces, no widening), the leftover check (dropped for two narrower ones), the one-writer rule, the AI rules, the budget (more time for the written deliverables), two rows of the live-change table, and Priya's and Marcus's concerns answered in the build. Not taken: making the LLM the main path; it stays optional, with the single-file proposer as the first stretch item.

