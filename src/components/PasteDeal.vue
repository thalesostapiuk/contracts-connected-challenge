<script setup lang="ts">
// Renee usually has the deal in an email or a note. She pastes it here. Claude points at the words in it that answer
// each box; plain code keeps only words that really are in what she pasted (engine/paste.ts); and nothing goes into
// the contract until she accepts it. This is the only place the product uses an AI model, and it works without one.
import { onMounted, ref } from 'vue';
import { keepPicks, type Suggestion } from '../engine/paste';
import { blanks, catalog, display, who } from '../store';

const emit = defineEmits<{ accept: [suggestion: Suggestion] }>();

/** Is there an API key? Without one this box explains itself and the form works as before. */
const available = ref<boolean | null>(null);
onMounted(async () => {
  try {
    available.value = (await (await fetch('/api/suggest')).json()).available === true;
  } catch {
    available.value = false;
  }
});

const note = ref('');
const busy = ref(false);
const problem = ref('');
const found = ref<Suggestion[] | null>(null);
const dropped = ref(0);
const used = ref(0);

async function read() {
  busy.value = true;
  problem.value = '';
  found.value = null;
  used.value = 0;
  try {
    // The boxes are described by their names and the catalog's own descriptions. Nothing of the contract is sent.
    const fields = blanks.value
      .filter((b) => b.kind === 'blank')
      .map((b) => ({ id: b.id, label: b.label, description: catalog.find((c) => c.code === b.catalogCode)?.description ?? '' }));
    const response = await fetch('/api/suggest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: note.value, fields }) });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error);
    const { kept, dropped: left } = keepPicks(note.value, blanks.value, body.picks ?? []);
    found.value = kept;
    dropped.value = left;
  } catch (e: any) {
    problem.value = e?.message || 'The details could not be read.';
  } finally {
    busy.value = false;
  }
}
function use(list: Suggestion[]) {
  list.forEach((s) => emit('accept', s));
  used.value += list.length;
  found.value = found.value!.filter((s) => !list.includes(s));
}
</script>

<template>
  <div class="card p-4">
    <p class="font-medium">Have the details in an email or a note?</p>
    <template v-if="available">
      <textarea v-model="note" class="field mt-2" rows="3" aria-label="Paste the details of the deal" placeholder="Paste it here: who it is for, the work, the amount, the dates…" />
      <div class="mt-2 flex flex-wrap items-center gap-3">
        <button class="btn btn-primary h-9 px-4 text-sm" :disabled="busy || !note.trim()" @click="read">{{ busy ? 'Reading…' : 'Find the details' }}</button>
        <span v-if="problem" class="text-sm text-bad-ink">{{ problem }}</span>
      </div>

      <div v-if="found" class="mt-3 animate-rise">
        <template v-if="found.length">
          <div class="flex items-center gap-3">
            <p class="eyebrow flex-1">Found in your note</p>
            <button class="btn btn-primary next h-8 px-3 text-sm" @click="use(found)">Use all {{ found.length }}</button>
          </div>
          <ul class="mt-2 divide-y divide-line text-sm">
            <li v-for="s in found" :key="s.blank.id" class="flex items-center gap-3 py-1.5">
              <span class="min-w-0 flex-1">
                <span class="block text-muted">{{ s.blank.label }}</span>
                <span class="block break-words">{{ display(s.blank, s.value) }}</span>
                <span v-if="s.known !== undefined" class="block text-muted">Your project{{ s.value === s.quote ? '' : ` (“${s.quote}” in your note)` }}: its details come from your contract with {{ who(s.known) }}</span>
              </span>
              <button class="btn btn-quiet h-8 px-3 text-sm" @click="use([s])">Use</button>
            </li>
          </ul>
        </template>
        <p v-else-if="used" class="rounded-md bg-ok-soft px-3 py-2 text-sm text-ok-ink">{{ used }} filled in from your note. Check them below; the rest is still yours to fill in.</p>
        <p v-else class="text-sm text-muted">Nothing in that note matched a box of this form.</p>
        <p v-if="dropped" class="mt-2 text-sm text-warn-ink">{{ dropped }} {{ dropped === 1 ? 'suggestion was' : 'suggestions were' }} left out: not word for word in your note, or not a full date or amount.</p>
      </div>

      <p class="mt-2 text-sm text-muted">Your note is sent to Claude (Anthropic) to find the details in it. The contract is not sent. Only words that are in your note are offered, or the name of a project you already have a contract for.</p>
    </template>
    <p v-else-if="available === false" class="mt-1 text-sm text-muted">Pasting it here to fill the form needs an API key (see the README). Everything else works without one.</p>
  </div>
</template>
