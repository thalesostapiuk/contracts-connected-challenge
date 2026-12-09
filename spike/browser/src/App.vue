<script setup lang="ts">
import { ref } from 'vue';
import { SuperDocEditor } from '@superdoc/vue';
import '@superdoc/vue/style.css'; // re-exports 'superdoc/style.css'
import { runProbe, safeJson, exportFlattened } from './probe';

const probeText = ref('(waiting for SuperDoc ready...)');
const status = ref('');
let sd: any = null;

async function doProbe() {
  probeText.value = '(running...)';
  const result = await runProbe(sd, __SUPERDOC_PKG_VERSION__, __SUPERDOC_VUE_PKG_VERSION__);
  const json = safeJson(result);
  probeText.value = json;
  console.log('SUPERDOC PROBE', result);
}

// `ready` event payload carries the live SuperDoc instance ({ superdoc }).
async function onReady(e: any) {
  sd = e?.superdoc ?? e;
  (window as any).__sd = sd;
  await doProbe();
}
function onException(e: any) { console.error('SuperDoc exception', e); status.value = 'exception: see console'; }
function onContentError(e: any) { console.error('SuperDoc content error', e); status.value = 'content error: see console'; }

async function download() {
  try {
    status.value = 'exporting...';
    const n = await exportFlattened(sd);
    status.value = `exported ${n} bytes`;
  } catch (e: any) { status.value = 'export failed: ' + (e?.message ?? e); console.error(e); }
}
</script>

<template>
  <div class="bar">
    <button type="button" id="btn-probe" @click="doProbe">Run probe again</button>
    <button type="button" id="btn-export" @click="download">Download export</button>
    <span>{{ status }}</span>
  </div>
  <div class="editor-wrap">
    <SuperDocEditor
      document="/subcontract-palmetto-drywall.docx"
      document-mode="editing"
      @ready="onReady"
      @exception="onException"
      @content-error="onContentError"
    >
      <template #loading>Opening document...</template>
      <template #error>Could not open this document.</template>
    </SuperDocEditor>
  </div>
  <pre id="probe">{{ probeText }}</pre>
</template>

<style>
html, body { margin: 0; padding: 0; width: 100%; font-family: system-ui, sans-serif; }
.bar { display: flex; gap: 8px; align-items: center; padding: 8px 12px; background: #f3f3f3; border-bottom: 1px solid #ccc; }
.editor-wrap { width: 100%; height: 85vh; overflow: auto; background: #e9e9e9; }
#probe { margin: 0; padding: 12px; background: #111; color: #cfc; font-size: 12px; white-space: pre-wrap; word-break: break-word; }
</style>
