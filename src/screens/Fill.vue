<script setup lang="ts">
// Step 3. Renee fills in the new contract once. Each answer is written everywhere it belongs in the document
// beside the form, in the right written form. A term (retainage) is never filled in for her: she is shown what
// earlier contracts say, the same project first, and chooses.
import { computed, nextTick, ref, watch } from 'vue';
import { termDiffers, termReferences } from '../engine/checks';
import type { Blank } from '../engine/types';
import FieldInput from '../components/FieldInput.vue';
import PasteDeal from '../components/PasteDeal.vue';
import type { Suggestion } from '../engine/paste';
import { centreInPanel } from '../scroll';
import { blanks, clearForm, display, GROUPS, groupOf, select, setValue, state, who } from '../store';

defineEmits<{ next: [] }>();

const byCode = (code: string) => blanks.value.find((b) => b.catalogCode === code);

const groups = computed(() =>
  GROUPS.slice(0, 3)
    .map((name) => ({ name, items: blanks.value.filter((b) => b.kind === 'blank' && groupOf(b) === name) }))
    .filter((g) => g.items.length),
);
const terms = computed(() => blanks.value.filter((b) => b.kind === 'term'));
const signing = computed(() => blanks.value.filter((b) => b.kind === 'signing'));
const toFill = computed(() => blanks.value.filter((b) => b.kind === 'blank' || b.kind === 'term'));
const empty = computed(() => toFill.value.filter((b) => !state.values[b.id]));

// ---- The project: pick one seen in an earlier contract and its details come along ----
const projects = computed(() => {
  const seen = new Map<string, number>();
  byCode('project_name')?.values.forEach((name, doc) => {
    if (!seen.has(name)) seen.set(name, doc);
  });
  return [...seen].map(([name, doc]) => ({ name, doc }));
});
const projectFrom = ref<number | null>(null);
function useProject(doc: number) {
  for (const b of blanks.value) if (b.kind === 'blank' && groupOf(b) === 'The project') setValue(b.id, b.values[doc]);
  projectFrom.value = doc;
}
function clear() {
  clearForm();
  projectFrom.value = null;
}
/** Something found in a pasted note was accepted. A project she already has a contract for brings its details along. */
function accept({ blank, value, known }: Suggestion) {
  if (known !== undefined) useProject(known);
  else setValue(blank.id, value);
}

// ---- Terms ----
const references = (term: Blank) => termReferences(blanks.value, term, state.values);
/** For a percentage, the values seen in her contracts are offered as buttons. Nothing is ever pre-selected. */
const choices = (term: Blank) => (term.type === 'percent' ? [...new Set(term.values)].sort((a, b) => Number(a) - Number(b)) : []);

// A click on a mark in the contract (or on something to fix at the check) brings its box here and puts the cursor in it.
watch(
  () => state.picks,
  async () => {
    if (state.selectedFrom !== 'doc' || !state.selected) return;
    await nextTick();
    const row = document.getElementById(`fill-${state.selected}`);
    centreInPanel(row);
    row?.querySelector<HTMLElement>('[data-input]')?.focus({ preventScroll: true });
  },
);
</script>

<template>
  <section class="animate-rise space-y-5">
    <div>
      <h1 class="font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] sm:text-[28px]">Who is this contract for?</h1>
      <p class="mt-2 text-muted">Fill each thing in once. It is written everywhere it belongs in the contract beside this form.</p>
      <div class="mt-3 flex items-center gap-3">
        <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
          <div class="h-full rounded-full bg-ok transition-all duration-500 ease-soft" :style="{ width: `${((toFill.length - empty.length) / Math.max(1, toFill.length)) * 100}%` }" />
        </div>
        <button v-if="empty.length" class="tag !border-warn !bg-warn-soft !text-warn-ink transition hover:brightness-95" title="Go to the first one" @click="select(empty[0].id, 'doc')">
          {{ empty.length }} still empty
        </button>
        <span v-else class="tag !border-ok !bg-ok-soft !text-ok-ink">All filled in</span>
      </div>
      <button v-if="empty.length < toFill.length" class="mt-2 text-sm font-medium text-brand-ink underline-offset-2 hover:underline" @click="clear">Clear the form</button>
    </div>

    <PasteDeal @accept="accept" />

    <div v-for="group in groups" :key="group.name">
      <h2 class="eyebrow mb-2">{{ group.name }}</h2>
      <div class="card space-y-4 p-4">
        <!-- Same project as an earlier contract? Its details come along. -->
        <div v-if="group.name === 'The project' && projects.length" class="rounded-md bg-brand-soft p-3">
          <p class="text-sm">On a project you already have a contract for?</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <button v-for="p in projects" :key="p.name" class="btn btn-quiet h-auto min-h-9 bg-surface px-3 py-1.5 text-left text-sm" @click="useProject(p.doc)">{{ p.name }}</button>
          </div>
          <p v-if="projectFrom !== null" class="mt-2 text-sm text-muted">Filled in from your contract with {{ who(projectFrom) }}: check them below.</p>
        </div>

        <div v-for="b in group.items" :id="`fill-${b.id}`" :key="b.id">
          <p class="flex items-center gap-2 text-sm font-medium">
            <span class="size-2 shrink-0 rounded-full transition-colors duration-300" :class="state.values[b.id] ? 'bg-ok' : 'bg-warn'" />
            {{ b.label }}
            <span v-if="b.places.length > 1" class="font-normal text-muted">· {{ b.places.length }} places</span>
          </p>
          <FieldInput :blank="b" />
        </div>
      </div>
    </div>

    <!-- Terms: a decision, every time. Nothing is chosen for her. -->
    <div v-for="term in terms" :id="`fill-${term.id}`" :key="term.id">
      <h2 class="eyebrow mb-2 !text-warn-ink">Needs your decision</h2>
      <div class="rounded-[10px] border border-warn bg-warn-soft p-4">
        <p class="font-display text-lg font-bold">{{ term.label }}</p>
        <p class="text-sm text-muted">Not copied from an old contract. This is what your contracts say:</p>

        <ul class="mt-3 space-y-2 text-sm">
          <li v-for="r in references(term)" :key="r.doc" class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span class="font-mono font-medium break-all">{{ display(term, r.value) }}</span>
            <span class="min-w-0 flex-1 basis-40">{{ who(r.doc) }}</span>
            <span class="tag" :class="r.sameProject ? '!border-ok !text-ok-ink' : ''">{{ r.sameProject ? 'Same project' : 'Other project' }}</span>
          </li>
        </ul>
        <p v-if="!references(term).some((r) => r.sameProject)" class="mt-2 text-sm text-muted">
          None of them is on the project you entered above{{ byCode('project_number') && !state.values[byCode('project_number')!.id] ? ' (no project yet)' : '' }}.
        </p>

        <div class="mt-4">
          <div v-if="choices(term).length" class="flex flex-wrap items-center gap-2">
            <button
              v-for="c in choices(term)"
              :key="c"
              class="btn h-10 px-4"
              :class="state.values[term.id] === c ? 'bg-ink text-page' : 'btn-quiet bg-surface'"
              :aria-pressed="state.values[term.id] === c"
              @click="setValue(term.id, c)"
            >
              {{ display(term, c) }}
            </button>
            <span class="text-sm text-muted">or another:</span>
          </div>
          <FieldInput :blank="term" />
        </div>

        <p v-if="termDiffers(references(term), state.values[term.id])" class="mt-3 animate-rise rounded-md bg-surface px-3 py-2 text-sm text-warn-ink">
          <strong>{{ display(term, state.values[term.id]) }} is not what the earlier contract on this project says.</strong>
          You can go on. It will be pointed out before sending and in the summary to your project manager.
        </p>
        <p v-else-if="!state.values[term.id]" class="mt-3 text-sm font-medium text-warn-ink">Nothing is chosen yet.</p>
      </div>
    </div>

    <div v-if="signing.length">
      <h2 class="eyebrow mb-2">Dated by hand at signing</h2>
      <ul class="card divide-y divide-line text-sm">
        <li v-for="b in signing" :key="b.id" class="flex items-center gap-3 px-4 py-2.5">
          <span class="size-2 shrink-0 rounded-full bg-signing" />
          <span class="flex-1">{{ b.label }}</span>
          <span class="text-muted">left as a line</span>
        </li>
      </ul>
      <p class="mt-1.5 text-sm text-muted">Each signer writes their own date, so they can sign on different days.</p>
    </div>

    <div class="sticky bottom-0 -mx-1 bg-page/90 px-2 py-3 backdrop-blur">
      <button class="btn btn-primary w-full" :class="{ next: !empty.length }" @click="$emit('next')">
        Check before sending
        <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </button>
    </div>
  </section>
</template>
