// Turns the database and the timer on in wrangler.jsonc.
// Usage: node scripts/connect-db.mjs <the id that "wrangler d1 create sajag" printed>
import { readFileSync, writeFileSync } from 'node:fs';

const id = process.argv[2] ?? '';
if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
  console.error('Give the database id, for example: npm run connect -- 1a2b3c4d-1234-1234-1234-1a2b3c4d5e6f');
  process.exit(1);
}
const file = new URL('../wrangler.jsonc', import.meta.url);
const before = readFileSync(file, 'utf8');
const after = before
  .replace(/^(\s*)(?:\/\/ )?("d1_databases": .*?"database_id": ")[^"]*"/m, `$1$2${id}"`)
  .replace(/^(\s*)\/\/ ("triggers": )/m, '$1$2');
if (!after.includes(`"database_id": "${id}"`)) {
  console.error('wrangler.jsonc has no d1_databases line to fill in. Add it by hand, see docs/CLOUDFLARE.md.');
  process.exit(1);
}
writeFileSync(file, after);
console.log('wrangler.jsonc now uses this database. Next: npm run db, then npm run deploy.');
