#!/bin/sh
# Builds the extension and puts a zip of it in public/, so the site can offer it.
set -e
npx vite build --config vite.extension.config.ts
# The guard runs inside pages, where imports do not work, so it is one file of its own.
npx esbuild extension/guard.ts --bundle --format=iife --target=chrome116 --minify --outfile=dist-extension/guard.js --log-level=error
cp extension/manifest.json extension/icon-128.png dist-extension/
rm -f dist-extension/assets/*cyrillic* dist-extension/assets/*greek* dist-extension/assets/*vietnamese*
rm -f public/sajag-extension.zip
node scripts/zip.mjs dist-extension public/sajag-extension.zip
