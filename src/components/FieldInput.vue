<script setup lang="ts">
// The box where one thing is filled in, with the help that fits it: a date gets "Today", money is written out,
// the contract number offers the next one, a long text can start from an earlier contract's wording.
// Used for the blanks and for a term's own value, so both get the same help.
import { computed, ref } from 'vue';
import { dateWarnings, nextNumber, usedBy } from '../engine/checks';
import { moneyFigures, moneyWords } from '../engine/formats';
import type { Blank } from '../engine/types';
import { blanks, earlier, numberSentTo, select, sentContracts, setValue, state, todayIso, useParty, who } from '../store';

const props = defineProps<{ blank: Blank }>();

const value = computed(() => state.values[props.blank.id] ?? '');
const set = (text: string) => setValue(props.blank.id, text);
const typed = (e: Event) => (e.target as HTMLInputElement).value;
const is = (code: string) => props.blank.catalogCode === code;

// Money: typed freely ("$638,000" is fine), kept as a plain amount, shown written out once she leaves the box.
const typing = ref<string | null>(null);
function onMoney(text: string) {
  typing.value = text;
  const amount = Number(text.replace(/[$,\s]/g, ''));
  set(text.trim() && Number.isFinite(amount) && amount > 0 ? amount.toFixed(2) : '');
}
function onPercent(text: string) {
  const n = Number(text);
  set(text.trim() && Number.isFinite(n) && n >= 0 && n <= 100 ? String(n) : '');
}

/** What the uploaded contracts say here, to show what kind of answer is expected. */
const examples = computed(() => [...new Set(props.blank.values)].slice(0, 2));
/** A long text can start from the wording of an earlier contract. It is that contract's own text, never written for her. */
const starts = computed(() => examples.value.map((text) => ({ text, doc: props.blank.values.indexOf(text) })));
const sameAs = computed(() => (props.blank.type === 'long_text' ? usedBy(props.blank, value.value) : -1));

const number = computed(() => (is('scope_contract_number') ? nextNumber(blanks.value, state.values, sentContracts.value) : {}));
const numberTaken = computed(() => (is('scope_contract_number') ? usedBy(props.blank, value.value) : -1));

// A subcontractor she has used before: the last three, or the ones that fit what she has typed so far.
// Picking a name brings that subcontractor's other details along; picking anything else fills only its own box.
const options = computed(() => earlier(props.blank));
const cameAlong = ref('');
function pick(option: { text: string; party: Record<string, string> }) {
  if (is('selling_company_name')) {
    useParty(option.party);
    cameAlong.value = option.text;
  } else set(option.text);
}
const dateWarning = computed(() => dateWarnings(blanks.value, state.values).find((w) => w.blank.id === props.blank.id)?.text);
</script>

<template>
  <div class="mt-1" @focusin="select(blank.id)">
    <!-- A long text -->
    <template v-if="blank.type === 'long_text'">
      <div class="mb-1.5 flex flex-wrap items-center gap-1.5 text-sm">
        <span class="text-muted">Start from</span>
        <button v-for="s in starts" :key="s.doc" type="button" class="tag !normal-case !tracking-normal transition hover:bg-sunken" :title="s.text" @click="set(s.text)">{{ who(s.doc) }}’s wording</button>
        <button v-if="value" type="button" class="tag !normal-case !tracking-normal transition hover:bg-sunken" @click="set('')">Empty</button>
      </div>
      <textarea data-input :aria-label="blank.label" class="field" rows="5" :value="value" @input="set(typed($event).replace(/\s*\n+\s*/g, ' '))" />
      <span v-if="sameAs >= 0" class="mt-1 block text-sm text-warn-ink">Word for word the same as in your contract with {{ who(sameAs) }}: change it to describe this job.</span>
    </template>

    <!-- A date -->
    <template v-else-if="blank.type === 'date'">
      <div class="flex gap-2">
        <input data-input :aria-label="blank.label" type="date" class="field" :value="value" @input="set(typed($event))" />
        <button v-if="is('agreement_effective_date')" type="button" class="btn btn-quiet h-10 shrink-0 px-3 text-sm" @click="set(todayIso())">Today</button>
      </div>
      <span v-if="dateWarning" class="mt-1 block text-sm text-warn-ink">{{ dateWarning }}</span>
    </template>

    <!-- Money -->
    <template v-else-if="blank.type === 'currency'">
      <input data-input :aria-label="blank.label" class="field" inputmode="decimal" :value="typing ?? (value ? moneyFigures(Number(value)) : '')" @input="onMoney(typed($event))" @blur="typing = null" />
      <span v-if="value" class="mt-1 block text-sm text-muted">Written as “{{ moneyWords(Number(value)) }} ({{ moneyFigures(Number(value)) }})”</span>
      <span v-else-if="typing" class="mt-1 block text-sm text-warn-ink">Type the amount in figures, for example 638,000.</span>
      <span v-else class="mt-1 block text-sm text-muted">In figures. We also write it out in words.</span>
    </template>

    <!-- A percentage -->
    <div v-else-if="blank.type === 'percent'" class="flex items-center gap-2">
      <input data-input :aria-label="blank.label" class="field !w-24" inputmode="decimal" :value="value" @input="onPercent(typed($event))" />
      <span class="text-muted">%</span>
    </div>

    <!-- Anything else -->
    <template v-else>
      <input data-input :aria-label="blank.label" class="field" :value="value" @input="set(typed($event))" />
      <template v-if="is('scope_contract_number')">
        <button v-if="number.next && value !== number.next" type="button" class="mt-1.5 block text-left text-sm font-medium text-brand-ink underline-offset-2 hover:underline" @click="set(number.next)">
          Use the next number: {{ number.next }}
        </button>
        <span v-if="number.next" class="mt-0.5 block text-sm text-muted">It follows {{ number.afterSent ? `the contract you sent to ${number.afterSent.to} from here` : `your contract with ${who(number.after!)}` }}: check that one is still the latest.</span>
        <span v-else-if="number.start" class="mt-1 block text-sm text-muted">No earlier contract on this project here. Numbers on it would start with {{ number.start }}</span>
        <span v-if="numberTaken >= 0" class="mt-1 block text-sm text-warn-ink">Already used: your contract with {{ who(numberTaken) }} has this number.</span>
        <span v-else-if="numberSentTo" class="mt-1 block text-sm text-warn-ink">Already used: the contract you sent to {{ numberSentTo.to }} from here has this number.</span>
      </template>
      <div v-else-if="options.length" class="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm">
        <span class="text-muted">{{ value ? 'Do you mean' : 'Used before' }}</span>
        <button v-for="o in options" :key="o.text" type="button" class="tag max-w-full truncate !normal-case !tracking-normal transition hover:bg-sunken" :title="o.text" @click="pick(o)">{{ o.text }}</button>
      </div>
      <span v-else-if="cameAlong && cameAlong === value" class="mt-1 block text-sm text-muted">Their address, license and signer came along from the last contract with them: check them below.</span>
      <span v-else-if="!value && examples.length" class="mt-1 block truncate text-sm text-muted" :title="examples.join(' · ')">In your contracts: {{ examples.join(' · ') }}</span>
    </template>
  </div>
</template>
