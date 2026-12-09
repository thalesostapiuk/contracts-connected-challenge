<script setup lang="ts">
// Step 2. Her own contract with everything we found marked in it. She checks the names, changes what a thing is
// if we got it wrong, and moves on. What she confirms here is her standard contract, though we never call it a template.
import { computed, nextTick, ref, watch } from 'vue';
import type { Blank } from '../engine/types';
import KindButtons from '../components/KindButtons.vue';
import { DOT, kindOf, KINDS, TAG } from '../kinds';
import { centreInPanel } from '../scroll';
import { approve, askLegal, blanks, display, GROUPS, groupOf, rename, resetEdits, result, select, shown, state } from '../store';
import { marked, writerProblem } from '../writer';

defineEmits<{ next: [] }>();

const groups = computed(() =>
  GROUPS.map((name) => ({ name, items: blanks.value.filter((b) => groupOf(b) === name) })).filter((g) => g.items.length),
);
const places = computed(() => blanks.value.reduce((n, b) => n + b.places.length, 0));
/** How many of each kind, in the same words and colours as the marks. */
const counts = computed(() => KINDS.map((k) => ({ ...k, n: blanks.value.filter((b) => b.kind === k.kind).length })).filter((k) => k.n));
const changed = computed(() => Object.keys(state.edits).length > 0);

/** What the contract on screen says there: the uploaded contract's value, or the new one once she has entered it. */
function says(b: Blank) {
  if (b.kind === 'signing') return state.started ? 'A line, for the signer to date' : shown(b, 0);
  return state.started && b.kind !== 'fixed' && state.values[b.id] ? display(b, state.values[b.id]) : shown(b, 0);
}
const agreed = (b: Blank) => b.values.every((v) => v === b.values[0]);

// A click on a mark in the contract opens its row here, in the middle of the panel.
watch(
  () => state.picks,
  async () => {
    if (state.selectedFrom !== 'doc') return;
    await nextTick();
    centreInPanel(document.getElementById(`blank-${state.selected}`));
  },
);

// Changing what a thing is moves its row to another group: the list follows it.
watch(
  () => [state.selected, blanks.value.find((b) => b.id === state.selected)?.kind],
  async ([id, kind], [oldId, oldKind]) => {
    if (!id || id !== oldId || kind === oldKind) return;
    await nextTick();
    centreInPanel(document.getElementById(`blank-${id}`));
  },
);

// Asking legal to approve the wording (faked).
const email = ref('');
const validEmail = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()));
</script>

<template>
  <section class="animate-rise space-y-5">
    <div>
      <h1 class="font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] sm:text-[28px]">This is what we marked in your contract.</h1>
      <p class="mt-2 text-muted">
        <strong class="text-ink">{{ blanks.length }} things in {{ places }} places.</strong> Check that each name makes sense and that it is the right kind. Everything that is
        not marked stays word for word.
      </p>
      <ul class="mt-3 flex flex-wrap gap-1.5">
        <li v-for="k in counts" :key="k.kind" class="tag" :class="TAG[k.kind]" :title="k.hint"><span class="size-2 rounded-full" :class="DOT[k.kind]" />{{ k.n }} {{ k.name }}</li>
      </ul>
      <p v-if="!marked && !writerProblem" class="eyebrow mt-3 animate-pulse">Marking them in your contract…</p>
      <p v-if="state.remembered && !changed" class="mt-3 text-sm text-muted">Set up the way you left it on {{ state.remembered }}.</p>
      <p v-if="changed" class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        You changed {{ Object.keys(state.edits).length }} of them.
        <button class="font-medium text-brand-ink underline-offset-2 hover:underline" @click="resetEdits">Undo my changes</button>
      </p>
    </div>

    <!-- Wording that differs between the uploaded contracts: a problem to look at, never a blank -->
    <div v-if="result?.textDifferences.length" class="rounded-[10px] bg-bad-soft p-4 text-sm text-bad-ink">
      <p class="font-display font-bold">The wording is not the same in every contract.</p>
      <div v-for="d in result.textDifferences" :key="d.part + d.paragraph" class="mt-3 space-y-1.5">
        <p v-for="(text, i) in d.texts" :key="i"><span class="eyebrow !text-bad-ink">{{ state.files[i].name }}</span><br />{{ text }}</p>
      </div>
      <p class="mt-3">The contract on screen uses the first version. Ask legal which one is right before you send anything.</p>
    </div>

    <div v-for="group in groups" :key="group.name">
      <h2 class="eyebrow mb-2">{{ group.name }}</h2>
      <ul class="card divide-y divide-line overflow-hidden">
        <li v-for="b in group.items" :id="`blank-${b.id}`" :key="b.id" class="transition-colors duration-200" :class="state.selected === b.id ? 'bg-sunken' : ''">
          <button class="flex w-full items-center gap-3 px-4 py-3 text-left" :aria-expanded="state.selected === b.id" @click="select(state.selected === b.id ? null : b.id)">
            <span class="size-2.5 shrink-0 rounded-full" :class="DOT[b.kind]" />
            <span class="min-w-0 flex-1">
              <span class="block font-medium">{{ b.label }}</span>
              <span class="block truncate text-sm text-muted">{{ says(b) }}</span>
            </span>
            <span class="tag" :class="TAG[b.kind]">{{ kindOf(b.kind).short }}</span>
            <span class="w-5 text-right font-mono text-xs text-muted" :title="`Written in ${b.places.length} ${b.places.length === 1 ? 'place' : 'places'}`">×{{ b.places.length }}</span>
          </button>

          <div v-if="state.selected === b.id" class="animate-rise space-y-3 px-4 pb-4">
            <div>
              <span class="eyebrow">What is it?</span>
              <KindButtons class="mt-1" :blank="b" />
              <p class="mt-1.5 text-sm text-muted">{{ kindOf(b.kind).hint }}</p>
            </div>
            <p v-if="b.kind === 'fixed'" class="rounded-md px-3 py-2 text-sm" :class="agreed(b) ? 'bg-fixed-soft text-fixed-ink' : 'bg-warn-soft text-warn-ink'">
              Every new contract will say “{{ shown(b, 0) }}”, as in {{ state.files[0].name }}.
              <template v-if="!agreed(b)"> The contracts you added do not agree on this.</template>
            </p>
            <label class="block">
              <span class="eyebrow">Call it</span>
              <input class="field mt-1" :value="b.label" @change="rename(b.id, ($event.target as HTMLInputElement).value)" />
            </label>
          </div>
        </li>
      </ul>
    </div>

    <!-- Legal's review of the wording. Faked in this prototype: no email is sent. -->
    <div class="card p-4">
      <p class="eyebrow">Legal review of the wording</p>
      <template v-if="state.approval">
        <p class="mt-1.5 font-medium text-ok-ink">Approved by {{ state.approval.by }}</p>
        <p class="text-sm text-muted">{{ state.approval.on }}. Changing what a marked thing is asks for approval again.</p>
      </template>
      <template v-else-if="state.review">
        <p class="mt-1.5 font-medium text-warn-ink">Waiting for {{ state.review.email }}</p>
        <p class="text-sm text-muted">Asked on {{ state.review.askedOn }}. You can send contracts meanwhile: each summary says the wording is not yet approved.</p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn btn-quiet h-9 px-3 text-sm" @click="approve">Pretend they approved</button>
          <button class="btn btn-quiet h-9 px-3 text-sm" @click="state.review = null">Ask someone else</button>
        </div>
      </template>
      <template v-else>
        <p class="mt-1.5 font-medium">Not yet approved by legal</p>
        <p class="text-sm text-muted">The wording is exactly what you uploaded. That is not the same as legal having approved it. You can still send.</p>
        <form class="mt-3 flex gap-2" @submit.prevent="validEmail && askLegal(email)">
          <input v-model="email" type="email" class="field" placeholder="Your lawyer’s email" aria-label="Your lawyer’s email" />
          <button class="btn btn-quiet h-10 shrink-0 px-3 text-sm" :disabled="!validEmail">Ask to approve</button>
        </form>
      </template>
      <p v-if="!state.approval" class="mt-2 text-xs text-muted">Demonstration: no email is sent from this prototype.</p>
    </div>

    <div class="sticky bottom-0 -mx-1 bg-page/90 px-2 py-3 backdrop-blur">
      <button class="btn btn-primary next w-full" :disabled="!marked" @click="$emit('next')">
        This is right. Start a new contract
        <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </button>
    </div>
  </section>
</template>
