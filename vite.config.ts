import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { api } from './server/index';

export default defineConfig({
  plugins: [vue(), tailwindcss(), api()],
  server: { host: 'localhost', port: 5173, strictPort: true },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
