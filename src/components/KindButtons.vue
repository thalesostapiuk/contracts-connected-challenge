<script setup lang="ts">
// What a marked piece of the contract is, as four buttons. Used in the list on step 2 and in the small card
// that opens when a mark is clicked in the contract itself.
import type { Blank } from '../engine/types';
import { DOT, KINDS } from '../kinds';
import { setKind } from '../store';

defineProps<{ blank: Blank }>();
</script>

<template>
  <div class="grid grid-cols-2 gap-1.5" role="group" aria-label="What is it?">
    <button
      v-for="k in KINDS"
      :key="k.kind"
      type="button"
      class="flex h-9 items-center gap-2 rounded-md border px-2.5 text-left text-[13px] font-medium transition duration-200"
      :class="blank.kind === k.kind ? 'border-ink bg-ink text-page' : 'border-line-strong bg-surface hover:bg-sunken'"
      :aria-pressed="blank.kind === k.kind"
      :title="k.hint"
      @click="setKind(blank.id, k.kind)"
    >
      <span class="size-2 shrink-0 rounded-full" :class="DOT[k.kind]" />
      {{ k.name }}
    </button>
  </div>
</template>
