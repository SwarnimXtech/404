#!/bin/sh
# Builds a copy for a static preview host: no Worker, no offline support, unpacked language files.
set -e
out=${1:-preview}
npm run assets
VITE_OCR_BLOB=1 npx vite build --outDir "$out" --emptyOutDir
for l in eng nep; do
  gunzip -c "$out/ocr/$l.traineddata.gz" | base64 -w0 > "$out/ocr/$l.txt"
  rm "$out/ocr/$l.traineddata.gz"
done
base64 -w0 "$out/sajag-extension.zip" > "$out/sajag-extension.txt"
rm -f "$out"/sajag-extension.zip "$out"/icon-512.png "$out"/icon-maskable.png
rm -f "$out"/_headers "$out"/sw.js "$out"/manifest.webmanifest "$out"/ocr/*relaxedsimd* "$out"/ocr/tesseract-core-lstm*
rm -f "$out"/assets/*cyrillic* "$out"/assets/*greek* "$out"/assets/*vietnamese*
sed -i '/rel="manifest"/d' "$out"/index.html
