<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { result, saveStandard, select, signIn, signOut, startNewContract, state } from './store';
import Upload from './screens/Upload.vue';
import Blanks from './screens/Blanks.vue';
import Fill from './screens/Fill.vue';
import Check from './screens/Check.vue';
import ContractDoc from './components/ContractDoc.vue';

/** Each step's name, and the one line in the header that says what to do on it. */
const steps = [
  { name: 'Your contracts', here: 'Add the contracts you already use' },
  { name: 'What changes', here: 'Check what we marked in your contract' },
  { name: 'New contract', here: 'Fill in the new contract, each thing once' },
  { name: 'Check and send', here: 'Read the checks, then send' },
];

function go(step: number) {
  state.step = step;
  state.reached = Math.max(state.reached, step);
}
/** What changes is confirmed: it is saved as her standard contract, and the form opens. */
function confirm() {
  saveStandard();
  go(2);
}
/** The second contract needs only the form and the check: the blanks are already set up. */
function another() {
  startNewContract();
  go(2);
}
/** From the check, straight to the thing that needs fixing. */
async function fix(id: string, step = 2) {
  go(step);
  await nextTick();
  select(id, 'doc');
}

// A new step starts at its top, with nothing picked: the panel keeps no scroll position from the step before.
const panel = ref<HTMLElement>();
watch(
  () => state.step,
  () => {
    select(null);
    panel.value?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  },
  { flush: 'post' },
);

const dark = ref(document.documentElement.classList.contains('dark'));
function toggleTheme() {
  dark.value = !dark.value;
  document.documentElement.classList.toggle('dark', dark.value);
  localStorage.setItem('theme', dark.value ? 'dark' : 'light');
}
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <header class="sticky top-0 z-20 border-b border-line bg-page/85 backdrop-blur">
      <div class="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <span class="grid size-8 shrink-0 place-items-center rounded-md bg-ink font-display text-sm font-extrabold text-page">1</span>
        <span class="font-display text-[17px] font-bold tracking-tight whitespace-nowrap">First contract</span>
        <!-- Where you are, in one line -->
        <p v-if="!state.signedOut" class="hidden min-w-0 truncate border-l border-line-strong pl-3 text-sm text-muted md:block">
          <strong class="font-semibold text-brand-ink">Step {{ state.step + 1 }} of 4.</strong> {{ steps[state.step].here }}.
        </p>
        <span v-if="!state.signedOut" class="ml-auto hidden text-sm whitespace-nowrap text-muted lg:block">Renee Castillo · Northgate Builders</span>
        <button v-if="!state.signedOut" class="btn btn-quiet ml-auto h-9 px-3 text-sm lg:ml-0" @click="signOut">Sign out</button>
        <button class="btn btn-quiet size-9 !px-0" :class="state.signedOut ? 'ml-auto' : ''" :aria-label="dark ? 'Switch to light' : 'Switch to dark'" @click="toggleTheme">
          <svg v-if="dark" viewBox="0 0 24 24" class="size-[18px]" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
          <svg v-else viewBox="0 0 24 24" class="size-[18px]" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
          </svg>
        </button>
      </div>

      <!-- The four steps. Numbers and mono labels follow the product walkthrough on contractsconnected.com. -->
      <nav v-if="!state.signedOut" class="mx-auto flex max-w-6xl items-start px-4 pb-3 sm:px-6" aria-label="Steps">
        <template v-for="(step, i) in steps" :key="step.name">
          <div v-if="i > 0" class="relative mt-[9px] h-px flex-1 transition-colors duration-500" :class="i <= state.reached ? 'bg-brand' : 'bg-line-strong'">
            <!-- Under the line that leads to the step she is on: the way back -->
            <button v-if="i === state.step" aria-label="Back one step" class="absolute top-1.5 left-1/2 -translate-x-1/2 text-xs font-medium whitespace-nowrap text-brand-ink underline-offset-2 hover:underline" @click="go(i - 1)">
              ← Back<span class="hidden sm:inline"> one step</span>
            </button>
          </div>
          <button
            class="group flex flex-col items-center gap-1.5 px-1 disabled:cursor-default sm:px-3"
            :disabled="i > state.reached"
            :aria-current="i === state.step ? 'step' : undefined"
            @click="go(i)"
          >
            <span
              class="size-[18px] rounded-full border-2 transition-colors duration-300"
              :class="i === state.step ? 'beacon border-brand bg-brand' : i <= state.reached ? 'border-ink bg-ink' : 'border-line-strong bg-page'"
            />
            <span class="eyebrow flex gap-1.5" :class="i === state.step ? '!font-semibold !text-brand-ink' : ''">
              <span>0{{ i + 1 }}</span>
              <span :class="i === state.step ? '' : 'hidden sm:inline'">{{ step.name }}</span>
            </span>
          </button>
        </template>
      </nav>
      <p v-if="!state.signedOut" class="px-4 pb-2 text-center text-sm text-muted md:hidden">{{ steps[state.step].here }}.</p>
    </header>

    <!-- Signed out (faked: there is no account behind this prototype) -->
    <main v-if="state.signedOut" class="grid flex-1 place-items-center px-4">
      <div class="card max-w-md animate-rise p-8 text-center shadow-lift">
        <p class="eyebrow">Signed out</p>
        <h1 class="mt-2 font-display text-2xl font-extrabold tracking-tight">Nothing of yours is left in this browser.</h1>
        <p class="mt-3 text-muted">The contracts you used here and the way you set them up were removed from this computer. Signing in is faked in this prototype.</p>
        <button class="btn btn-primary next mt-6" @click="signIn">Sign in again</button>
      </div>
    </main>

    <main v-else class="flex-1">
      <Upload v-if="state.step === 0" @next="go(1)" @skip="go(2)" />
      <!-- From step 2 on: the step's panel beside the contract. The contract is already open by then (see ContractDoc). -->
      <div
        v-if="state.files.length && result?.ok"
        :class="state.step > 0 ? 'mx-auto grid max-w-[1500px] grid-cols-1 items-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(340px,430px)_minmax(0,1fr)]' : 'offstage'"
        :inert="state.step === 0"
      >
        <aside v-if="state.step > 0" ref="panel" class="panel lg:sticky lg:top-32 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto lg:pr-4">
          <Blanks v-if="state.step === 1" @next="confirm" />
          <Fill v-else-if="state.step === 2" @next="go(3)" />
          <Check v-else @another="another" @fix="fix" />
        </aside>
        <ContractDoc />
      </div>
    </main>
  </div>
</template>
