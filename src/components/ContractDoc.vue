<script setup lang="ts">
// The contract on screen. SuperDoc shows it and is the only thing that ever writes into it.
// Each blank is a Word field; SuperDoc draws a field as an element carrying data-sdt-tag, which is our hook
// for the colour and for the click.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { SuperDocEditor } from '@superdoc/vue';
import '@superdoc/vue/style.css';
import { PAPER, PAPER_DONE, PAPER_PICKED } from '../kinds';
import { sideBySide } from '../scroll';
import { blanks, select, shown, state } from '../store';
import { marked, onDocumentReady, superdoc, tagOf, writerProblem } from '../writer';
import KindButtons from './KindButtons.vue';

/** The contract Renee starts from: the first one she uploaded. Any change to the uploads reopens it. */
const file = computed(() => {
  const first = state.files[0];
  return first ? new File([first.bytes as BlobPart], first.name) : null;
});
const uploads = computed(() => state.files.map((f) => f.name).join('|'));

// The contract is opened while Renee is still on step 1, so step 2 does not start with a wait.
// Files usually arrive together: a short pause lets the last one land before the document is opened.
const opened = ref('');
let pause = 0;
watch(
  [uploads, () => state.step],
  ([now, step]) => {
    clearTimeout(pause);
    if (opened.value === now) return;
    opened.value = '';
    pause = window.setTimeout(() => (opened.value = now), step > 0 ? 0 : 600);
  },
  { immediate: true },
);

// Fit the page to the space there is (a Letter page is 816px wide at 100%).
const box = ref<HTMLElement>();
// She can also zoom in and out herself; "Fit" goes back to following the space.
const zoom = ref(0);
const byHand = ref(false);
function fit() {
  const width = box.value?.clientWidth ?? 0;
  if (!width || !superdoc.value || byHand.value) return;
  zoom.value = Math.max(30, Math.min(100, Math.floor(((width - 24) / 816) * 100)));
  superdoc.value.setZoom(zoom.value);
}
function zoomBy(step: number) {
  byHand.value = true;
  zoom.value = Math.max(30, Math.min(200, Math.round((zoom.value + step) / 10) * 10));
  superdoc.value?.setZoom(zoom.value);
}
function zoomToFit() {
  byHand.value = false;
  fit();
}
let observer: ResizeObserver | undefined;
onMounted(() => {
  observer = new ResizeObserver(fit);
  observer.observe(box.value!);
  window.addEventListener('pointerdown', closeCard);
  window.addEventListener('scroll', closeCard, true);
  window.addEventListener('keydown', closeCard);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  clearTimeout(pause);
  window.removeEventListener('pointerdown', closeCard);
  window.removeEventListener('scroll', closeCard, true);
  window.removeEventListener('keydown', closeCard);
});
watch(superdoc, fit);

// One style rule per blank: its kind's colour, green once it has its value, dark ink while it is being looked at.
const fieldStyles = computed(() =>
  blanks.value
    .map((b) => {
      const field = `.contract-doc [data-sdt-tag="${tagOf(b)}"]`;
      if (state.selected === b.id)
        return `${field},${field} *{background:${PAPER_PICKED} !important;color:#fff !important;}${field}{box-shadow:0 0 0 2px ${PAPER_PICKED};animation:field-pulse 0.9s ease-out;}`;
      const done = state.started && (b.kind === 'blank' || b.kind === 'term') && state.values[b.id];
      const [fill, line] = done ? PAPER_DONE : PAPER[b.kind];
      return `${field}{background:${fill};box-shadow:inset 0 -2px 0 ${line};}`;
    })
    .join('\n'),
);

// A click on a mark picks that blank. On step 2 a small card opens right there, with the same choices as the list.
const card = ref<{ id: string; left: string; top: string } | null>(null);
const cardBox = ref<HTMLElement>();
const picked = computed(() => blanks.value.find((b) => b.id === card.value?.id));
function onClick(e: MouseEvent) {
  const tag = (e.target as HTMLElement).closest?.('[data-sdt-tag]')?.getAttribute('data-sdt-tag');
  const blank = blanks.value.find((b) => tagOf(b) === tag);
  if (!blank) return;
  select(blank.id, 'doc');
  if (state.step === 1) card.value = { id: blank.id, left: `${Math.min(e.clientX, innerWidth - 340)}px`, top: `${Math.min(e.clientY + 16, innerHeight - 210)}px` };
}
function closeCard(e: Event) {
  if (!card.value || (e instanceof KeyboardEvent && e.key !== 'Escape')) return;
  if (e.target instanceof Element && (cardBox.value?.contains(e.target) || (e.type === 'scroll' && e.target.closest('.panel')))) return; // the list scrolling to the same thing is not a reason to close

  card.value = null;
}
watch(() => state.step, () => (card.value = null));

/** Picking a blank in the side panel brings its first place into view. Not on a narrow screen, where that would pull the page away from the form. */
watch(
  () => state.picks,
  () => {
    const blank = blanks.value.find((b) => b.id === state.selected);
    const field = blank && box.value?.querySelector(`[data-sdt-tag="${tagOf(blank)}"]`);
    if (!field || state.selectedFrom === 'doc' || !sideBySide()) return;
    const { top, bottom } = field.getBoundingClientRect();
    if (top < 150 || bottom > window.innerHeight - 20) field.scrollIntoView({ behavior: 'smooth', block: 'center' });
  },
);
</script>

<template>
  <div class="min-w-0">
  <!-- Zoom: stays in view while the contract scrolls under it -->
  <div v-if="state.step > 0 && zoom" class="sticky top-32 z-10 flex h-0 justify-end pr-3">
    <div class="card mt-3 flex h-9 items-center gap-0.5 px-1 shadow-lift">
      <button class="grid size-7 place-items-center rounded-md text-lg leading-none transition hover:bg-sunken disabled:opacity-40" aria-label="Zoom out" :disabled="zoom <= 30" @click="zoomBy(-10)">−</button>
      <span class="w-11 text-center font-mono text-xs text-muted" aria-live="polite">{{ zoom }}%</span>
      <button class="grid size-7 place-items-center rounded-md text-lg leading-none transition hover:bg-sunken disabled:opacity-40" aria-label="Zoom in" :disabled="zoom >= 200" @click="zoomBy(10)">+</button>
      <button v-if="byHand" class="rounded-md px-2 text-xs font-medium text-brand-ink transition hover:bg-sunken" @click="zoomToFit">Fit</button>
    </div>
  </div>
  <div ref="box" class="contract-doc dots min-w-0 overflow-x-auto rounded-[10px] border border-line bg-sunken py-3" :class="{ 'is-marked': marked }" @click.capture="onClick">
    <component :is="'style'">{{ fieldStyles }}</component>
    <p v-if="writerProblem" class="mx-3 mb-3 rounded-md bg-bad-soft px-4 py-2.5 text-sm text-bad-ink">{{ writerProblem }}</p>
    <SuperDocEditor
      v-if="file && opened === uploads"
      :key="uploads"
      :document="file"
      document-mode="editing"
      :ui="{ toolbar: false }"
      :config="{ telemetry: { enabled: false } }"
      @ready="(e: any) => onDocumentReady(e.superdoc)"
    >
      <template #loading><p class="p-10 text-center text-muted">Opening your contract…</p></template>
      <template #error><p class="p-10 text-center text-bad-ink">This contract could not be opened.</p></template>
    </SuperDocEditor>
    <p v-else class="p-10 text-center text-muted">Opening your contract…</p>

    <div v-if="card && picked" ref="cardBox" class="card animate-rise fixed z-30 w-80 space-y-2 p-3 shadow-lift" :style="{ left: card.left, top: card.top }">
      <p class="leading-tight font-medium">{{ picked.label }}</p>
      <p class="truncate text-sm text-muted">{{ picked.kind === 'signing' ? 'Left as a line to sign' : shown(picked, 0) }} · {{ picked.places.length }} {{ picked.places.length === 1 ? 'place' : 'places' }}</p>
      <KindButtons :blank="picked" />
    </div>
  </div>
  </div>
</template>

<style>
.contract-doc [data-sdt-tag] {
  border-radius: 2px;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    box-shadow 0.2s ease;
}
@keyframes field-pulse {
  0% {
    box-shadow: 0 0 0 9px transparent;
  }
}
</style>
