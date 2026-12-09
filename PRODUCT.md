# First contract in 10 minutes

## The problem, and for whom

Renee Castillo has to send a subcontract to Bayside Concrete today. Her company signed up this morning and has no template, only Word subcontracts each copied from the last. A template today means a call and days of work.

Four people have a stake, and they do not agree. Renee wants to upload the file and fill in the blanks, faster than Word. Marcus, the project manager, wants to see what differs from the standard: a copied contract once kept 10% retainage on a 5% deal. Priya, outside counsel, wants the legal language exactly as approved, never rewritten by AI. Customer Success wants a first contract in week one, with no call: customers who send nothing that week usually never do.

## Our position

Taking Renee literally is how Marcus's mistake happened: whichever file she copies decides the retainage, silently. So she gets what she asked for, plus the one question a copy never asks. Everything in her contracts is one of these:

| Kind | Example | What the product does |
|---|---|---|
| She fills it in | Name, dates, contract sum | Asks once and writes it everywhere, in each written form |
| She decides each time | Retainage | Never copied or pre-selected. Shows what her contracts say, same project first |
| Dated at signing | The two signature dates | Left as a line for each party |
| Always the same | Her own company's name and signer | Kept, and listed before sending |
| Legal text | Indemnity, insurance, venue | Locked, and proven unchanged |

Speed wins on what she fills in. Review wins on terms and legal text. Marcus is informed on every contract but is not a gate.

The files decided this. The three contracts have identical legal text and 39 unmarked places holding 23 things. The 5% contract is on the school board project; both 10% contracts are on a private one. Bayside is on the school project, so "Northgate usually signs 10%" would point Renee the wrong way. The product shows that evidence and does not state the law.

**What our own test taught us.** The first build only compared contracts. Two from the same project agree on 10%, so retainage was never asked: Marcus's mistake, made by our product. Now one contract is also read by the words that lead up to each value ("retainage of"), and one contract is enough.

## The flow

1. **Your contracts.** Renee drops in one Word contract, or several. A file with tracked changes or comments is refused, with the reason. Contracts used before are listed, and a new one can start from them.
2. **What changes.** Her own contract, every found thing marked and named. One click changes what a thing is. Nothing can be deleted: that would silently keep an old value. Confirming is the template, a word she never hears.
3. **New contract.** One form beside the document, which fills in as she types. She can paste the deal from an email and accept what was found in it. Earlier subcontractors, projects and the next contract number are one click. Retainage waits for her, with Palmetto's 5% marked "same project".
4. **Check and send.** The Word file is exported, read back and checked: nothing empty, each term against the same project, nothing old left in the file, wording unchanged. Anything to fix is a button that goes to its field. Then a faked send, with the summary copied to Marcus.

"Ready to send" means all of that holds. SuperDoc shows the contract, holds each thing as a Word field, writes the values and exports the file. A separate reader that never calls SuperDoc does the checking.

## Where AI is used, and how a person stays in control

In one place, and the product works without it. Renee pastes the note she already has about the deal, and Claude points at the words in it that answer each box. Code, not a prompt, then keeps a suggestion only if its words are in her note character for character (a project named in short is matched to her own earlier contract), and she accepts what is left. A term is never suggested. The note goes to Anthropic; the contract does not.

Everything else is plain code, and no model ever writes into the contract.

The honest limit is the one-contract finder: its phrase rules fit this standard's wording. On another customer's contract, alone, it would find only dates, sums and percentages. An LLM goes there next, under the same guard: it may only point at text already in the contract.

## What was not built, and why

- **An LLM that proposes what changes** in a contract with other wording. The path that needs no key came first.
- **Real approval by legal and review by Marcus.** An invitation, a status and a copied summary stand in. Next to build.
- **Contracts with an extra clause** (refused with a plain message) and **messier Word files**, where one value is split across pieces of text.
- **Accounts, real email, e-signature.** Not the point. The history on step 1 is seeded for the demo.

## Risks

- **"Identical to what you uploaded" is not "approved by Priya".** An unapproved edit in the uploaded contract is repeated faithfully.
- **A wrong boundary goes unnoticed**: a legal number treated as a blank, or a value left as fixed text.
- **A thin reference.** One earlier contract on a project is a single data point.
- **The proof has blind spots**: paragraph spacing and images are not compared.
- **SuperDoc** is AGPL-3.0; a product needs its commercial licence.

## What we would measure

Time from first upload to first contract. New customers who send a contract in week one. Corrections on step 2. Terms sent that differ from their reference. Which check stops a file. Share of pasted suggestions accepted.

## Assumptions

Not in the brief, so ours: effective date June 22, 2026; number NB-2026-047-SC-006, the one after Palmetto's; scope title "Concrete Work"; retainage 5%, chosen on screen. The catalog gained two entries, effective date and retainage: every contract has both.

AI built the prototype. Every session is in `ai-history/`; the log is in `CLAUDE.md`.
