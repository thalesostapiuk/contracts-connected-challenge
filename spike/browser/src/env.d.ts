/// <reference types="vite/client" />
declare const __SUPERDOC_PKG_VERSION__: string;
declare const __SUPERDOC_VUE_PKG_VERSION__: string;
declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const c: DefineComponent<{}, {}, any>;
  export default c;
}
