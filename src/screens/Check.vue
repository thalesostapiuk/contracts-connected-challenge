<script setup lang="ts">
// Step 4. Before anything goes out: the Word file is exported, read back raw, and checked against the
// contract Renee uploaded. Then a faked send, with a short summary copied to the project manager.
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { dateWarnings, emptyBlanks, keptText, proveOutput, staleInTitle, termDiffers, termReferences, usedBy, type Proof } from '../engine/checks';
import { readDocx } from '../engine/docxfile';
import { blanks, display, fillPlan, numberSentTo, rememberSentContract, REVIEWER, saveStandard, settled, shown, startingContract, state, who } from '../store';
import { exportDocx } from '../writer';

defineEmits<{ another: []; fix: [id: string, step: number] }>();

const running = ref(true);
const problem = ref('');
const file = shallowRef<Uint8Array | null>(null);
const proof = shallowRef<Proof | null>(null);
const title = ref('');
const stale = ref<string[]>([]);

const empties = computed(() => emptyBlanks(blanks.value, state.values));
const terms = computed(() => blanks.value.filter((b) => b.kind === 'term'));
const kept = computed(() => keptText(blanks.value, 0));
const byCode = (code: string) => blanks.value.find((b) => b.catalogCode === code);

/** The value Renee entered for a catalog fact, as it reads in the contract. */
const said = (code: string) => {
  const blank = byCode(code);
  return blank && state.values[blank.id] ? display(blank, state.values[blank.id]) : '';
};

async function run() {
  running.value = true;
  try {
    await settled(); // everything she typed is in the document
    if (empties.value.length) return;
    const bytes = await exportDocx('flatten'); // fields become plain text again: this is the file that goes out
    const output = readDocx('output.docx', bytes); // read raw, without the tool that wrote it
    proof.value = proveOutput(startingContract().raw, output, fillPlan());
    title.value = output.title;
    stale.value = staleInTitle(output.title, blanks.value, state.values);
    file.value = bytes;
  } catch (e: any) {
    problem.value = `The contract could not be checked (${e?.message ?? e}).`;
  } finally {
    running.value = false;
  }
}
onMounted(run);

// ---- The checks, as a person reads them ----
type Level = 'ok' | 'look' | 'stop' | 'wait';
interface Check {
  level: Level;
  title: string;
  detail: string;
  items?: string[];
  /** Things she can fix: a click goes to that thing on the step where it is changed (2 the form, 1 what changes). */
  fix?: { id: string; label: string; step: number }[];
}
const inForm = (list: { id: string; label: string }[]) => list.map((b) => ({ id: b.id, label: b.label, step: 2 }));

const termChecks = computed<Check[]>(() =>
  terms.value.map((term) => {
    const refs = termReferences(blanks.value, term, state.values);
    const onProject = refs.filter((r) => r.sameProject);
    const chosen = state.values[term.id];
    const list = (rs: typeof refs) => rs.map((r) => `${display(term, r.value)} (${who(r.doc)})`).join(', ');
    const name = `${term.label} ${chosen ? display(term, chosen) : ''}`;
    if (!chosen) return { level: 'stop', title: `${term.label}: not decided`, detail: 'It is never filled in for you.', fix: [{ id: term.id, label: `Decide ${term.label}`, step: 2 }] };
    if (termDiffers(refs, chosen))
      return { level: 'look', title: `${name}: different from this project`, detail: `Earlier on this project: ${list(onProject)}. You can still send; your project manager will see this.`, fix: inForm([term]) };
    if (onProject.length) return { level: 'ok', title: `${name}: same as this project`, detail: `Earlier on this project: ${list(onProject)}. Other projects: ${list(refs.filter((r) => !r.sameProject)) || 'none'}.` };
    return { level: 'look', title: `${name}: nothing to compare with`, detail: `No earlier contract on this project. Other projects: ${list(refs)}.`, fix: inForm([term]) };
  }),
);

/** Worth a second look, never a stop: a number used before, dates out of order, a description copied unchanged. */
const warnings = computed<Check[]>(() => {
  const out: Check[] = [];
  const number = byCode('scope_contract_number');
  const taken = number ? usedBy(number, state.values[number.id]) : -1;
  if (taken >= 0) out.push({ level: 'look', title: 'This contract number was used before', detail: `Your contract with ${who(taken)} has the number ${state.values[number!.id]}.`, fix: inForm([number!]) });
  else if (numberSentTo.value) out.push({ level: 'look', title: 'This contract number was used before', detail: `The contract you sent to ${numberSentTo.value.to} from here has the number ${numberSentTo.value.number}.`, fix: inForm([number!]) });
  for (const w of dateWarnings(blanks.value, state.values)) out.push({ level: 'look', title: 'The dates are out of order', detail: w.text, fix: inForm([w.blank]) });
  for (const b of blanks.value.filter((x) => x.kind === 'blank' && x.type === 'long_text')) {
    const doc = usedBy(b, state.values[b.id]);
    if (doc >= 0) out.push({ level: 'look', title: `${b.label} is copied unchanged`, detail: `Word for word the same as in your contract with ${who(doc)}: check that it describes this job.`, fix: inForm([b]) });
  }
  return out;
});

const checks = computed<Check[]>(() => {
  const waiting: Check = { level: 'wait', title: '', detail: 'Checked once nothing is empty.' };
  const p = proof.value;
  const toFill = empties.value.filter((b) => b.kind === 'blank');
  const keptPlaces = kept.value.reduce((n, k) => n + k.blank.places.length, 0);
  const disagreed = kept.value.filter((k) => !k.agreed);
  return [
    toFill.length
      ? { level: 'stop', title: `${toFill.length} still empty`, detail: 'Click one to fill it in:', fix: inForm(toFill) }
      : { level: 'ok', title: 'Nothing is empty', detail: 'Everything you fill in has a value. The signing dates are left as a line on purpose.' },
    ...termChecks.value,
    ...warnings.value,
    !p
      ? { ...waiting, title: 'Everything you entered is in the Word file' }
      : p.badPlaces.length
        ? { level: 'stop', title: 'Not everything you entered is in the Word file', detail: 'These do not read as they should:', items: p.badPlaces }
        : {
            level: 'ok',
            title: 'Everything you entered is in the Word file',
            detail: `All ${p.placesRead} places were read back from the file. Each holds what you entered, in the look of the text it replaced.${keptPlaces ? ` The other ${keptPlaces} are kept as they were (below).` : ''}`,
          },
    ...(kept.value.length
      ? [
          {
            level: disagreed.length ? 'look' : 'ok',
            title: disagreed.length ? 'Kept from the old contract, though your contracts differ' : 'Kept as always the same',
            detail: disagreed.length ? `Your contracts do not agree on ${disagreed.map((k) => k.blank.label).join(', ')}. This one says what ${startingContract().name} says. Click one to change that:` : 'These stay as they read in the contract you uploaded:',
            items: disagreed.length ? undefined : kept.value.map((k) => `${k.blank.label}: ${shown(k.blank, 0)}`),
            fix: disagreed.length ? kept.value.filter((k) => !k.agreed).map((k) => ({ id: k.blank.id, label: `${k.blank.label}: ${shown(k.blank, 0)}`, step: 1 })) : undefined,
          } as Check,
        ]
      : []),
    !p
      ? { ...waiting, title: 'Nothing left over from the old contract' }
      : stale.value.length
        ? { level: 'stop', title: 'Something of the old contract is hidden in the file', detail: `The name stored inside the file reads “${title.value}”. Left over:`, items: stale.value }
        : { level: 'ok', title: 'Nothing left over from the old contract', detail: `Also where nobody looks: the name stored inside the file reads “${title.value}”.` },
    !p
      ? { ...waiting, title: 'The wording is unchanged' }
      : p.differences.length
        ? {
            level: 'stop',
            title: 'The wording changed',
            detail: `Outside what you filled in, this is no longer ${startingContract().name}:`,
            items: p.differences.map((d) => (d.what === 'structure' ? 'The file does not have the same paragraphs.' : `${d.what === 'text' ? 'Words' : 'Formatting'} in paragraph ${d.paragraph + 1}: “${d.output.slice(0, 120)}”`)),
          }
        : { level: 'ok', title: 'The wording is unchanged', detail: `${p.compared.toLocaleString('en-US')} characters outside what you filled in were compared with ${startingContract().name}, formatting included. Identical.` },
    state.approval
      ? { level: 'ok', title: 'Wording approved by legal', detail: `${state.approval.by}, ${state.approval.on}.` }
      : state.review
        ? { level: 'look', title: 'Legal has not answered yet', detail: `${state.review.email} was asked on ${state.review.askedOn}. The wording is exactly what you uploaded. You can still send.` }
        : { level: 'look', title: 'Wording not yet approved by legal', detail: 'It is exactly what you uploaded, but nobody from legal has confirmed it here. You can still send.' },
  ];
});

const blocked = computed(() => checks.value.filter((c) => c.level === 'stop').length);
const toLookAt = computed(() => checks.value.filter((c) => c.level === 'look').length);
const validEmail = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.signerEmail.trim()));
const checked = computed(() => !running.value && !problem.value && !!file.value && blocked.value === 0);
const canSend = computed(() => checked.value && validEmail.value);

const MARK: Record<Level, { sign: string; tone: string }> = {
  ok: { sign: '✓', tone: 'bg-ok-soft text-ok-ink' },
  look: { sign: '!', tone: 'bg-warn-soft text-warn-ink' },
  stop: { sign: '✕', tone: 'bg-bad-soft text-bad-ink' },
  wait: { sign: '…', tone: 'bg-sunken text-muted' },
};

// ---- Sending (faked) ----
const signer = computed(() => [said('selling_company_default_signer_name'), said('selling_company_default_signer_title'), said('selling_company_name')].filter(Boolean).join(', '));
const fileName = computed(() => `subcontract-${said('selling_company_name').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'new'}`);
const summary = computed(() =>
  [
    `Subcontract ${said('scope_contract_number')} for ${said('selling_company_name')}`,
    `Project: ${said('project_name')} (${said('project_number')})`,
    `Amount: ${said('scope_amount')}. Start ${said('project_estimated_start_date')}, completion ${said('project_estimated_end_date')}.`,
    '',
    ...checks.value.map((c) => `${c.level === 'ok' ? 'OK  ' : c.level === 'look' ? 'LOOK' : 'STOP'}  ${c.title}. ${c.detail}${[...(c.items ?? []), ...(c.fix ?? []).map((f) => f.label)].map((x) => `\n        - ${x}`).join('')}`),
  ].join('\n'),
);

const downloadUrl = computed(() => (file.value ? URL.createObjectURL(new Blob([file.value as BlobPart])) : ''));
onBeforeUnmount(() => downloadUrl.value && URL.revokeObjectURL(downloadUrl.value));

const sending = ref(false);
const receipt = ref<{ savedAs: string; summarySavedAs: string; took: string } | null>(null);
async function send() {
  sending.value = true;
  try {
    let binary = '';
    for (let i = 0; i < file.value!.length; i += 0x8000) binary += String.fromCharCode(...file.value!.subarray(i, i + 0x8000));
    const response = await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: fileName.value, docxBase64: btoa(binary), to: `${signer.value} <${state.signerEmail.trim()}>`, copy: REVIEWER, summary: summary.value }),
    });
    const saved = await response.json();
    if (!response.ok) throw new Error(saved.error);
    const seconds = Math.round((Date.now() - state.clockStart) / 1000);
    receipt.value = { ...saved, took: `${Math.floor(seconds / 60)} min ${seconds % 60} s` };
    state.sent++;
    saveStandard(); // how this contract is set up is kept for the next one
    rememberSentContract(); // and so are its number and who it went to
  } catch (e: any) {
    problem.value = `The contract could not be sent (${e?.message ?? e}). You can still download it.`;
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <section class="animate-rise space-y-5">
    <div>
      <h1 class="font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] sm:text-[28px]">
        {{ running ? 'Checking the Word file…' : blocked ? `${blocked} to fix before sending.` : 'Ready to send.' }}
      </h1>
      <p class="mt-2 text-muted">
        We saved the contract as a Word file, opened that file again and compared it with the one you uploaded.
        <template v-if="!running && !blocked && toLookAt"> <strong class="text-warn-ink">{{ toLookAt }} worth a look</strong>, none of them stops you.</template>
      </p>
    </div>

    <p v-if="problem" class="rounded-md bg-bad-soft px-4 py-2.5 text-sm text-bad-ink">{{ problem }}</p>

    <ul class="card divide-y divide-line">
      <li v-for="(c, i) in checks" :key="c.title" class="animate-rise flex gap-3 p-4" :style="{ animationDelay: `${i * 60}ms` }">
        <span class="grid size-6 shrink-0 place-items-center rounded-full text-sm font-bold" :class="[MARK[c.level].tone, running && c.level === 'wait' ? 'animate-pulse' : '']">{{ MARK[c.level].sign }}</span>
        <div class="min-w-0 flex-1">
          <p class="font-medium">{{ c.title }}</p>
          <p class="text-sm text-muted">{{ c.detail }}</p>
          <ul v-if="c.items" class="mt-1 list-disc pl-5 text-sm break-words">
            <li v-for="item in c.items" :key="item">{{ item }}</li>
          </ul>
          <div v-if="c.fix" class="mt-2 flex flex-wrap gap-1.5">
            <button v-for="f in c.fix" :key="f.id" class="btn btn-quiet h-auto min-h-8 px-2.5 py-1 text-left text-sm" @click="$emit('fix', f.id, f.step)">
              {{ f.label }}
              <svg viewBox="0 0 24 24" class="size-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </div>
        </div>
      </li>
    </ul>

    <!-- Sent -->
    <div v-if="receipt" class="wash animate-rise rounded-[10px] p-px shadow-lift">
      <div class="rounded-[9px] bg-surface/90 p-5">
        <p class="eyebrow !text-ok-ink">Sent (demonstration)</p>
        <p class="mt-1.5 font-display text-xl font-extrabold">Your contract is on its way to {{ said('selling_company_default_signer_name') }}.</p>
        <p class="mt-2 text-sm text-muted">
          No email left this computer: sending is faked in this prototype. The contract was saved as <strong class="text-ink">{{ receipt.savedAs }}</strong> and the summary for
          {{ REVIEWER.split(',')[0] }} as <strong class="text-ink">{{ receipt.summarySavedAs }}</strong>.
        </p>
        <p class="mt-3 text-sm">This contract took <strong>{{ receipt.took }}</strong>, from adding your files to here.</p>
        <p class="mt-3 rounded-md bg-ok-soft px-3 py-2 text-sm text-ok-ink">
          <strong>Saved for next time,</strong> in this browser: what changes in this contract and what you called it, where legal's review stands, and the contracts you used. The next contract starts at the form.
        </p>
        <div class="mt-4 flex flex-wrap gap-3">
          <button class="btn btn-primary next" @click="$emit('another')">Start another contract</button>
          <a class="btn btn-quiet" :href="downloadUrl" :download="`${fileName}.docx`">Download the Word file</a>
        </div>
      </div>
    </div>

    <!-- Send -->
    <div v-else class="card space-y-3 p-4" :class="checked ? '' : 'opacity-60'">
      <p class="eyebrow">Send for signature</p>
      <dl class="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-sm">
        <dt class="text-muted">To</dt>
        <dd>{{ signer || 'The subcontractor’s signer' }}</dd>
        <dt class="text-muted">Email</dt>
        <dd><input v-model="state.signerEmail" type="email" class="field" placeholder="Their email address" aria-label="The signer’s email address" :disabled="!checked" /></dd>
        <dt class="text-muted">Copy</dt>
        <dd>{{ REVIEWER }}, with this summary</dd>
      </dl>
      <pre class="max-h-56 overflow-auto rounded-md bg-sunken p-3 font-mono text-[12px] leading-relaxed whitespace-pre-wrap">{{ summary }}</pre>
      <div class="flex flex-wrap gap-3">
        <button class="btn btn-primary next flex-1" :disabled="!canSend || sending" @click="send">{{ sending ? 'Sending…' : 'Send for signature' }}</button>
        <a v-if="checked" class="btn btn-quiet" :href="downloadUrl" :download="`${fileName}.docx`">Download the Word file</a>
      </div>
      <p class="text-xs text-muted">{{ checked && !validEmail ? 'Add the signer’s email address to send. ' : '' }}Demonstration: nothing is emailed. The file and the summary are saved in the “output” folder.</p>
    </div>
  </section>
</template>
