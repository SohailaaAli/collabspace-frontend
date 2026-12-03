import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  optimizeDeps: {
    entries: ['index.html'],
  },
  server: {
    // Browser profiles, preview builds and QA snapshots are not app sources.
    watch: { ignored: ['**/.local/**'] },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'validation', test: /[\\/]node_modules[\\/]zod[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    exclude: [...configDefaults.exclude, '**/.local/**'],
    environment: 'jsdom',
    setupFiles: ['./src/app/validation-config.ts'],
    pool: 'threads',
    maxWorkers: 1,
  },
});
