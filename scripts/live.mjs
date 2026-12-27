// Runs the real server and database on this computer, without a Cloudflare account.
//   npm run live              for this computer
//   npm run live -- --phones  also gives an https address for real phones, through a free Cloudflare tunnel
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const phones = process.argv.includes('--phones');
const run = (args, quiet) => {
  const r = spawnSync(process.execPath, args, { stdio: quiet ? ['ignore', 'ignore', 'inherit'] : 'inherit', env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' } });
  if (r.status) process.exit(r.status);
};
const wrangler = 'node_modules/wrangler/bin/wrangler.js';

if (!existsSync(wrangler)) {
  console.error('Run "npm install" first.');
  process.exit(1);
}
if (!existsSync('dist/index.html')) {
  console.error('Run "npm run build" first.');
  process.exit(1);
}
// The key that locks the database. This file is never committed.
const vars = existsSync('.dev.vars') ? readFileSync('.dev.vars', 'utf8') : '';
if (!/^DATA_KEY=/m.test(vars)) {
  const key = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64');
  writeFileSync('.dev.vars', `${vars}${vars && !vars.endsWith('\n') ? '\n' : ''}DATA_KEY=${key}\n`, { mode: 0o600 });
}
run([wrangler, 'd1', 'migrations', 'apply', 'sajag-live', '--local', '-c', 'wrangler.live.jsonc'], true);

console.log(`\nSajag starts at http://localhost:8787. Stop it with Ctrl+C.`);
if (phones) console.log('Open the https address that ends in trycloudflare.com on the phones. It works until you stop.\nAnyone with the address can open the site, so share it only with the people in the room.\n');
run([wrangler, 'dev', '-c', 'wrangler.live.jsonc', '--port', '8787', '--local', ...(phones ? ['--tunnel'] : [])]);
