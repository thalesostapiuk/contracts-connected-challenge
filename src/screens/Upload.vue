<script setup lang="ts">
// Step 1. Renee drops in the Word subcontracts she already has. One is enough. No setup questions.
import { computed, nextTick, ref, watch } from 'vue';
import type { Blank } from '../engine/types';
import { addFiles, addRecent, blanks, fact, recent, removeFile, result, shown, state } from '../store';

const emit = defineEmits<{ next: []; skip: [] }>();

const dragging = ref(false);
const picker = ref<HTMLInputElement>();

function onDrop(e: DragEvent) {
  dragging.value = false;
  addFiles([...(e.dataTransfer?.files ?? [])]);
}
function onPick(e: Event) {
  const input = e.target as HTMLInputElement;
  addFiles([...(input.files ?? [])]);
  input.value = '';
}

/** Contracts used here before and not added yet: the last three, newest first. */
const others = computed(() => recent.value.filter((r) => !state.files.some((f) => f.name === r.name)).slice(0, 3));
const when = (time: number) => new Date(time).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });

/**
 * No file at hand: a new contract from the ones used here before. They are set up already,
 * so this goes straight to the empty form (or to "what changes", if this standard was never confirmed here).
 */
const starting = ref(false);
async function startNew() {
  starting.value = true;
  if (!state.files.length) for (const name of others.value.map((r) => r.name)) await addRecent(name);
  await nextTick();
  starting.value = false;
  if (!result.value?.ok) return;
  if (state.remembered) emit('skip');
  else emit('next');
}

const ready = computed(() => result.value?.ok === true);
const many = computed(() => state.files.length > 1);
const of = (kind: Blank['kind']) => blanks.value.filter((b) => b.kind === kind);
const places = (list: Blank[]) => list.reduce((n, b) => n + b.places.length, 0);
/** "5% on Lakewood ..." once per project, with how many contracts say so. */
function whereSeen(term: Blank) {
  const seen = new Map<string, number>();
  state.files.forEach((file, i) => {
    const line = `${shown(term, i)} on ${fact('project_name', i) || file.name}`;
    seen.set(line, (seen.get(line) ?? 0) + 1);
  });
  return [...seen].map(([line, n]) => (n > 1 ? `${line} (${n} contracts)` : line));
}
const wordingDiffers = computed(() => (result.value?.textDifferences.length ?? 0) > 0);

// As soon as the contracts are read, the answer and the button to go on come into view.
const found = ref<HTMLElement>();
watch(
  () => (ready.value ? state.files.length : 0),
  async (n) => {
    if (!n) return;
    await nextTick();
    found.value?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  },
);
</script>

<template>
  <section class="relative overflow-hidden">
    <div class="dots pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />

    <div class="relative mx-auto max-w-6xl px-4 pt-10 pb-20 sm:px-6 sm:pt-14">
      <span class="tag">About 10 minutes in all</span>
      <h1 class="mt-5 max-w-3xl font-display text-4xl leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl">
        Start with a contract <span class="whitespace-nowrap">you already use.</span>
      </h1>
      <p class="mt-4 max-w-2xl text-base text-muted sm:text-lg">
        Drop in one of your signed subcontracts, or a few. We work out what changes from one contract to the next. Nothing in them is rewritten.
      </p>

      <!-- Drop zone -->
      <div
        class="card mt-8 border-2 border-dashed p-6 text-center transition-all duration-300 ease-soft sm:p-10"
        :class="dragging ? 'scale-[1.01] border-brand bg-brand-soft shadow-lift' : 'border-line-strong'"
        @dragover.prevent="dragging = true"
        @dragleave.prevent="dragging = false"
        @drop.prevent="onDrop"
      >
        <svg viewBox="0 0 24 24" class="mx-auto size-9 text-brand" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5M12 17v-6M9.5 13.5 12 11l2.5 2.5" />
        </svg>
        <p class="mt-3 font-display text-lg font-bold">Drag your Word contracts here</p>
        <p class="mt-1 text-sm text-muted">One is enough. With two or more we also compare them and point out any wording that differs.</p>
        <div class="mt-5 flex flex-wrap justify-center gap-3">
          <button class="btn btn-primary" :class="{ next: !state.files.length }" @click="picker?.click()">Choose files</button>
          <button v-if="others.length || state.files.length" class="btn btn-quiet" :disabled="starting" @click="startNew">
            {{ starting ? 'Opening…' : 'Start a new contract' }}
          </button>
        </div>
        <p v-if="others.length && !state.files.length" class="mt-3 text-sm text-muted">No file at hand? A new contract starts from the ones you used before.</p>
        <input ref="picker" type="file" accept=".docx" multiple class="hidden" @change="onPick" />
      </div>

      <!-- The last contracts used here: one click adds one -->
      <div v-if="others.length" class="mt-6 animate-rise">
        <p class="eyebrow">Used here before</p>
        <ul class="card mt-2 divide-y divide-line">
          <li v-for="r in others" :key="r.name" class="flex items-center gap-3 px-4 py-2.5">
            <svg viewBox="0 0 24 24" class="size-5 shrink-0 text-muted" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
            </svg>
            <span class="min-w-0 flex-1 truncate" :title="r.name">{{ r.about || r.name }}</span>
            <span class="hidden text-sm whitespace-nowrap text-muted sm:block">Used {{ when(r.usedOn) }}</span>
            <button class="btn btn-quiet h-8 px-3 text-sm" @click="addRecent(r.name)">Add</button>
          </li>
        </ul>
        <p class="mt-1.5 text-sm text-muted">Kept in this browser, on this computer only. Signing out removes them. For this demo the three sample contracts stand in for earlier visits; the dates are made up.</p>
      </div>

      <!-- Files left out, in plain words -->
      <ul v-if="state.notes.length" class="mt-4 space-y-2">
        <li v-for="note in state.notes" :key="note" class="animate-rise rounded-md bg-warn-soft px-4 py-2.5 text-sm text-warn-ink">{{ note }}</li>
      </ul>

      <!-- The contracts read so far -->
      <TransitionGroup
        tag="ul"
        class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        enter-active-class="transition-all duration-500 ease-soft"
        enter-from-class="opacity-0 translate-y-3"
        leave-active-class="transition-all duration-200"
        leave-to-class="opacity-0 scale-95"
      >
        <li v-for="(file, i) in state.files" :key="file.name" class="card p-5 transition-shadow duration-300 hover:shadow-lift">
          <div class="flex items-start gap-3">
            <span class="eyebrow min-w-0 flex-1 truncate" :title="file.name">{{ file.name }}</span>
            <button class="-mt-1 -mr-1 grid size-7 place-items-center rounded-md text-muted transition hover:bg-sunken hover:text-ink" :aria-label="`Remove ${file.name}`" @click="removeFile(i)">
              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
          <template v-if="ready">
            <p class="mt-3 font-display text-[17px] leading-snug font-bold">{{ fact('selling_company_name', i) }}</p>
            <p class="mt-1 text-sm text-muted">{{ fact('project_name', i) }}</p>
            <div class="mt-4 flex flex-wrap items-center gap-2">
              <span class="font-mono text-sm">{{ fact('scope_amount', i) }}</span>
              <span v-if="fact('retainage_percent', i)" class="tag">Retainage {{ fact('retainage_percent', i) }}</span>
            </div>
          </template>
          <p v-else class="mt-3 text-sm text-muted">Read.</p>
        </li>
      </TransitionGroup>

      <!-- These are not the same contract -->
      <div v-if="result && !result.ok" class="mt-6 animate-rise rounded-[10px] bg-bad-soft p-5 text-bad-ink">
        <p class="font-display font-bold">These contracts do not line up.</p>
        <p class="mt-1 text-sm">{{ result.problem }} Remove the one that does not belong and try again.</p>
      </div>

      <!-- What we found -->
      <div v-if="ready" ref="found" class="wash mt-8 animate-rise scroll-mb-6 rounded-[10px] p-px shadow-lift">
        <div class="rounded-[9px] bg-surface/90 p-6 backdrop-blur sm:p-8">
          <p class="eyebrow">What we found</p>
          <h2 class="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            {{ wordingDiffers ? 'Almost the same contract.' : many ? `The same contract, ${state.files.length === 2 ? 'twice' : `${state.files.length} times`}.` : 'One contract is enough to start.' }}
          </h2>

          <div class="mt-6 grid gap-4 md:grid-cols-2">
            <div class="rounded-lg p-4" :class="wordingDiffers ? 'bg-bad-soft' : many ? 'bg-ok-soft' : 'bg-sunken'">
              <p class="eyebrow" :class="wordingDiffers ? '!text-bad-ink' : many ? '!text-ok-ink' : ''">The wording</p>
              <p v-if="wordingDiffers" class="mt-1.5 text-sm">{{ result!.textDifferences.length }} paragraph(s) are worded differently. You will see them on the next step, before anything is filled in.</p>
              <p v-else-if="many" class="mt-1.5 text-sm">Identical in {{ state.files.length === 2 ? 'both' : `all ${state.files.length}` }}. It stays exactly as it is.</p>
              <p v-else class="mt-1.5 text-sm">It stays exactly as it is. With a second contract we would also point out any wording that differs between them.</p>
            </div>
            <div class="rounded-lg bg-brand-soft p-4">
              <p class="eyebrow !text-brand-ink">You fill in</p>
              <p class="mt-1.5 text-sm">
                <strong>{{ of('blank').length }} details</strong> that change from contract to contract, written in {{ places(of('blank')) }} places. You fill each one in once.
                <template v-if="of('signing').length"> The {{ of('signing').length }} signing dates stay empty, for each signer to date.</template>
              </p>
            </div>
            <div v-for="term in of('term')" :key="term.id" class="rounded-lg bg-warn-soft p-4">
              <p class="eyebrow !text-warn-ink">You decide, every time</p>
              <p class="mt-1.5 text-sm"><strong>{{ term.label }}</strong> is never copied from an old contract. We ask, and show what your contracts say:</p>
              <ul class="mt-2 space-y-1 text-sm">
                <li v-for="line in whereSeen(term)" :key="line" class="flex gap-2"><span class="text-warn">●</span>{{ line }}</li>
              </ul>
            </div>
            <div v-if="of('fixed').length" class="rounded-lg bg-fixed-soft p-4">
              <p class="eyebrow !text-fixed-ink">Always the same</p>
              <p class="mt-1.5 text-sm">
                <strong>{{ of('fixed').length }} details</strong> stay as they are, in {{ places(of('fixed')) }} places: {{ of('fixed').map((b) => b.label).join(', ') }}. You can change that on the next step.
              </p>
            </div>
          </div>

          <p v-if="state.remembered" class="mt-6 rounded-md bg-ok-soft px-4 py-2.5 text-sm text-ok-ink">
            You set this contract up here on {{ state.remembered }}. It is the way you left it, so you can go straight to the new contract.
          </p>
          <div class="mt-6 flex flex-wrap items-center gap-4">
            <template v-if="state.remembered">
              <button class="btn btn-primary next" @click="$emit('skip')">
                Start a new contract
                <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
              <button class="btn btn-quiet" @click="$emit('next')">See what changes first</button>
            </template>
            <button v-else class="btn btn-primary next" @click="$emit('next')">
              See what changes
              <svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
            <span class="text-sm text-muted">Your files stay on this computer.</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
