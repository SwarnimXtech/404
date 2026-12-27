import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

/** Builds the browser extension from the same rules and words as the site. */
export default defineConfig({
  root: 'extension',
  base: './',
  publicDir: false,
  plugins: [react(), tailwind()],
  build: {
    outDir: '../dist-extension',
    emptyOutDir: true,
    target: 'chrome116',
    assetsInlineLimit: 0,
    modulePreload: false,
    rolldownOptions: {
      input: { panel: 'extension/panel.html', background: 'extension/background.ts' },
      output: { entryFileNames: '[name].js' },
    },
  },
});
