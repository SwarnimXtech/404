// Copies the screenshot reader into public/ocr so it is served from our own site.
// Nothing is fetched from a third party while a student uses the app.
import { cpSync, mkdirSync } from 'node:fs';
const out = 'public/ocr';
mkdirSync(out, { recursive: true });
const nm = 'node_modules';
cpSync(`${nm}/tesseract.js/dist/worker.min.js`, `${out}/worker.min.js`);
for (const v of ['', '-simd', '-relaxedsimd']) {
  cpSync(`${nm}/tesseract.js-core/tesseract-core${v}-lstm.wasm.js`, `${out}/tesseract-core${v}-lstm.wasm.js`);
}
for (const l of ['eng', 'nep']) {
  cpSync(`${nm}/@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, `${out}/${l}.traineddata.gz`);
}
