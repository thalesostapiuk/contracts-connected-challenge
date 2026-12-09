# First contract

A prototype for the Contracts Connected take-home ([BRIEF.md](BRIEF.md)). It takes Renee from a folder of Word subcontracts to her first contract, checked and ready to send.

The reasoning is in [PRODUCT.md](PRODUCT.md). Read that first.

## Run it

```
npm start
```

Then open http://localhost:5173.

- The command installs the packages and starts the app. The first run downloads them and takes a minute or two.
- Needs Node 20.19 or newer, or 22.12 or newer. Built and tested on Node 24.22, Windows 11, in a Chromium browser.
- No account, no database, and no API key needed. Without a key nothing leaves the computer after the install: fonts are bundled and SuperDoc's usage report to its maker is switched off.
- Optional: with an Anthropic API key, step 3 can fill the form from a pasted note (see "The one AI helper" below). That note is the only thing that ever leaves the computer.
- What it remembers (the last contracts used, and how a contract was set up) is kept in this browser's own storage. "Sign out" removes it.
- Port 5173 must be free.

## Walk through it as Renee

1. **Your contracts.** Drag files from `docs/` onto the page, or click "Add" on a line of "Used here before". One contract is enough; try it with only a Riverside one. The page scrolls to what was found. Shortcut: "Start a new contract" opens the contracts used before and goes straight to step 3. (The history is seeded for the demo: the three sample contracts stand in for earlier visits, with made-up dates.)
2. **What changes.** Her contract is on the right with everything that was found marked: blue to fill in, amber to decide each time, grey for the signing dates, violet for her own company's details. Click a mark or a row to change what it is. "Ask to approve" records a faked request to legal. Click "This is right. Start a new contract".
3. **New contract.** With an API key, paste the paragraph about Bayside from [BRIEF.md](BRIEF.md) into the box at the top, click "Find the details" and "Use all". Without one: click "Lakewood Elementary School Addition" to bring in the project details, then fill in Bayside. Typing a subcontractor's name offers the ones used before, and picking one brings its address, license and signer. The − and + over the contract zoom it. A click on a mark in the contract puts the cursor in its box:

   | Blank | Value |
   |---|---|
   | Subcontractor Name | Bayside Concrete Co. |
   | Subcontractor Address | 5100 Gandy Blvd, Tampa, FL 33611 |
   | Subcontractor License No. | CGC1533310 |
   | Subcontractor Signer Name | Luis Ferreira |
   | Subcontractor Signer Title | Owner |
   | Subcontract Number | Click "Use the next number": NB-2026-047-SC-006 (ours, not in the brief) |
   | Scope Name | Concrete Work (ours) |
   | Effective Date | June 22, 2026 (ours). "Today" is one click, and here it warns that the work starts earlier |
   | Scope Description | Concrete foundations and slab on grade. An earlier contract's wording can be the start; left unchanged, it is flagged |
   | Contract Amount | 638000, or $638,000 |
   | Start Date | July 13, 2026 |
   | Completion Date | November 20, 2026 |
   | Retainage | Nothing is chosen for you. Try 10% first, then 5% |

4. **Check and send.** The Word file is exported, read back and checked. Anything to fix is a button that goes to its box. Type any address for the signer (for example `luis.ferreira@example.com`); "Send for signature" saves the contract in `output/` with the summary copied to the project manager. No email is sent.
5. **Again.** "Start another contract" opens an empty form, and Bayside is now offered under the subcontractor's name. "Back one step" in the header goes back. "Sign out" removes everything this browser remembered; signing in again brings the seeded history back, as an account would.

To see the wording check fail, there is no button: nobody can type in the contract. The tests do it (`the proof before sending` in `tests/engine.test.ts`).

## The one AI helper (optional)

Step 3 has a box for the note Renee already has about the deal. With a key, Claude (`claude-opus-5-5`, low effort) points at the words in the note that answer each box of the form. The code in `src/engine/paste.ts` then keeps a suggestion only if its words are in the note character for character and read as the right kind of value, and never for a term such as retainage. One completion is made by code, not by the model: a project named in short ("Lakewood") becomes the project of the same name in her own contracts, with its details, when exactly one fits. She accepts what is left, one by one or all at once.

To switch it on, put the key in a file named `.env` in this folder (git ignores it). This PowerShell line asks for it without showing it:

```powershell
$k = Read-Host "Paste the Anthropic API key (typing is hidden)" -AsSecureString; Set-Content -Path ".env" -Encoding ascii -Value ("ANTHROPIC_API_KEY=" + [Net.NetworkCredential]::new("", $k).Password)
```

No restart is needed. What is sent to Anthropic: the pasted note, and the names and catalog descriptions of the boxes. Never the contract. Without a key the box says so and everything else works.

## What is faked

| Faked | How |
|---|---|
| Sending | Saves the contract and a summary in `output/`. Nothing leaves the computer |
| Legal's approval | An email box, a status and a "Pretend they approved" button on step 2. No email is sent |
| The copy to Marcus | A text file beside the contract |
| Login and saved data | No account. "Sign out" is a button that clears what this browser remembered and shows a signed-out page |
| Her history | Seeded: with nothing remembered, the three sample contracts are listed as used before, with made-up dates, and their setup as already confirmed |

## Tests

```
npm test
```

82 tests on the three real contracts in `docs/`, with no browser: reading the files, finding the 23 things in 39 places from all three contracts and from each one alone, written forms, filling Bayside from each of the three files, the same-project check for retainage, the next contract number, dates out of order, files with tracked changes or comments, the proof that the wording did not change, including four tampered files it must catch, and the rule that only words found in a pasted note are kept.

```
npm run typecheck
```

## Where things are

```
src/engine/      plain TypeScript, no Vue and no SuperDoc
  docxfile.ts    reads a Word file raw (zip + XML). Never writes
  find.ts        uploaded contracts in (one is enough), the things that change out
  rules.ts       the words that announce a value, and the plain name each thing gets
  formats.ts     one value, each written form (sum in words, long date, UPPERCASE)
  fill.ts        the plan of every replacement for a new contract
  checks.ts      terms against the same project, empties, next number, date order, the wording proof
  hidden.ts      tracked changes, comments and other unseen content in an uploaded file
  paste.ts       what a pasted note may put into the form: only words that are in it
src/writer.ts    the only code that changes the document, through SuperDoc
src/store.ts     the state of the session
src/memory.ts    what this browser remembers between visits
src/kinds.ts     the four kinds of marked thing: their words and colours
src/screens/     Upload, Blanks, Fill, Check
src/components/  ContractDoc (the contract on screen), KindButtons, FieldInput (one box of the form), PasteDeal
server/index.ts  POST /api/send (faked) and /api/suggest, mounted inside the Vite dev server
server/suggest.ts  the one call to Claude, and reading the key from .env
tests/           engine.test.ts, checks.test.ts, paste.test.ts
catalog.json     the given catalog plus two entries, each with its reason
docs/            the three given contracts, untouched
output/          the Bayside contract the prototype produced, and its summary
spike/           the throwaway SuperDoc test from the first hour, kept as evidence
ai-history/      every AI session for this challenge, unedited: one Claude Code session file (JSON Lines,
                 one message per line) and, in subagents/, the nine agent sessions it started
CLAUDE.md        the working notes: plan, decisions, test results, time log
```

## Known limits of the build

- It runs in dev mode only. The send route lives in the dev server; there is no production build with a server.
- The contracts use Calibri. Not tested on a computer without it. The page on screen may then break lines differently; the Word file is not affected.
- Tested in a Chromium browser only.
- Contracts whose paragraphs do not line up (an extra clause) are refused with a message.
- One contract is read by phrase rules written for this standard's wording (`src/engine/rules.ts`). A contract with other wording needs its own rules, or a second contract to compare with.
- A file with tracked changes, comments, hidden text, macros or links to other files is refused. The preview picture stored inside a Word file is not checked.
- SuperDoc is AGPL-3.0. A commercial product would need its commercial licence.
