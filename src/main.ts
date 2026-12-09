import { createApp } from 'vue';
import '@fontsource-variable/montserrat';
import '@fontsource-variable/geist';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './style.css';
import App from './App.vue';

createApp(App).mount('#app');

// While developing: reach the app's own modules from the browser console (window.__app.store, window.__app.writer).
if (import.meta.env.DEV) {
  Promise.all([import('./store'), import('./writer')]).then(([store, writer]) => Object.assign(window, { __app: { store, writer } }));
}
