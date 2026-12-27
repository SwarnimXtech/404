import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

/** Writes sw.js with the exact list of built files, so the site opens offline after one visit. */
function offline(): Plugin {
  return {
    name: 'offline-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter(
        (f) => !f.endsWith('.map') && !(f.endsWith('.woff2') && /cyrillic|greek|vietnamese|latin-ext/.test(f)),
      );
      const shell = ['./', ...files.filter((f) => f !== 'index.html'), 'icon.svg', 'icon-192.png', 'manifest.webmanifest'];
      const version = createHash('sha256').update(shell.join()).digest('hex').slice(0, 10);
      const source = readFileSync('src/sw.template.js', 'utf8')
        .replace('__VERSION__', version)
        .replace('__SHELL__', JSON.stringify(shell));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwind(), offline()],
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
