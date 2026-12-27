/**
 * Trains the on-device model: one logistic regression per sign over hashed word and letter
 * features. Run with "npm run train". It is deterministic, so the same lines give the same file.
 *
 *   npm run train -- --check   only prints the cross-validated scores
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { SIZE } from '../src/engine/features';
import { evidence, VETO } from '../src/engine/model';
import { parseChat } from '../src/engine/parse';
import { finalText, prepare } from '../src/engine/mask';
import { CHATS, MORE_CHATS } from '../tests/chats';
import { SIGN_IDS, type SignId } from '../src/engine/types';

interface Line { text: string; slots: number[]; phrases: SignId[]; signs: Set<SignId>; real: boolean }

const read = (f: string) => readFileSync(new URL(`../train/${f}`, import.meta.url), 'utf8').split('\n').map((l) => l.trim());
// The same masking as in the app, so the model sees "[number]" and "[link]" as it will later.
const masked = (text: string) => finalText(prepare(`A: ${text}`)).replace(/^Person A: /, '');
const line = (text: string, signs: SignId[], real = false): Line => {
  const m = masked(text);
  return { text: m, ...evidence(m), signs: new Set(signs), real };
};

function load(): Line[] {
  const out: Line[] = [];
  let block = '';
  for (const l of read('risky.txt')) {
    if (l.startsWith('## ')) block = l.slice(3);
    else if (l && l[0] !== '#') {
      const [head, rest] = l.split(' | ');
      out.push(rest ? line(rest, head.split('+') as SignId[]) : line(l, [block as SignId]));
    }
  }
  // The older test chats, which now only guard against going backwards. The unseen sets are never read here.
  for (const c of [...CHATS, ...MORE_CHATS]) {
    const theirs = parseChat(c.chat).filter((m) => m.speaker !== 'me').map((m) => m.text);
    if (!c.expect.length) theirs.forEach((text) => out.push(line(text, [])));
    else if (theirs.length === 1) out.push(line(theirs[0], c.expect));
  }
  for (const l of read('calm.txt')) if (l && l[0] !== '#') out.push(line(l, []));
  return out;
}

/** Real, ordinary English messages. Only the odd rows are trained on; the even rows are the false alarm test. */
export function realMessages(kind: 'ham' | 'spam', part: 0 | 1): string[] {
  return read('sms.tsv').filter((l) => l.startsWith(`${kind}\t`)).map((l) => l.slice(kind.length + 1)).filter((_, i) => i % 2 === part);
}

const EPOCHS = 30;
const RATE = 0.35;
const DECAY = Number(process.env.DEC ?? 2e-3);
/** Near misses count more than the many ordinary messages, because they are the hard ones. */
const NEAR_MISS = Number(process.env.NM ?? 3);

/** A small seeded shuffle keeps runs identical. */
function order(n: number, seed: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = seed * 7919 + 1;
  for (let i = n - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const sum = (w: Float64Array, l: Line, b: number) => l.slots.reduce((t, s) => t + w[s], 0) / Math.sqrt(l.slots.length || 1) + b;

function fit(lines: Line[], sign: SignId): { w: Float64Array; b: number } {
  const w = new Float64Array(SIZE);
  const g = new Float64Array(SIZE).fill(1e-2);
  let b = -2;
  const wanted = lines.filter((l) => l.signs.has(sign) && !l.real).length;
  const weight = Math.min(8, Math.sqrt((lines.length - wanted) / wanted));
  for (let e = 0; e < EPOCHS; e++) {
    for (const i of order(lines.length, e + 1)) {
      const l = lines[i];
      const y = l.signs.has(sign) ? 1 : 0;
      const p = 1 / (1 + Math.exp(-sum(w, l, b)));
      const err = (p - y) * (y ? (l.real ? 1 : weight) : l.real ? 1 : NEAR_MISS);
      const scale = err / Math.sqrt(l.slots.length || 1);
      for (const s of l.slots) {
        const d = scale + DECAY * w[s];
        g[s] += d * d;
        w[s] -= (RATE * d) / Math.sqrt(g[s]);
      }
      b -= 0.02 * err;
    }
  }
  return { w, b };
}

const lines = [
  ...load(),
  ...realMessages('ham', 1).map((t) => line(t, [], true)),
  ...realMessages('spam', 1).map((t) => line(t, ['money_codes'], true)),
];
const FOLDS = 5;
const scores = new Map<SignId, Float64Array>();
for (const sign of SIGN_IDS) {
  const s = new Float64Array(lines.length);
  for (let f = 0; f < FOLDS; f++) {
    const m = fit(lines.filter((_, i) => i % FOLDS !== f), sign);
    lines.forEach((l, i) => { if (i % FOLDS === f) s[i] = sum(m.w, l, m.b); });
  }
  scores.set(sign, s);
}

/** How many everyday lines each sign may wrongly mark, out of all everyday lines. */
const ALLOWED = Number(process.env.ALLOWED ?? 0.002);
const FLOOR = Number(process.env.FLOOR ?? -1.5);
const calm = lines.map((l, i) => [l, i] as const).filter(([l]) => !l.signs.size);
const cut: Partial<Record<SignId, number>> = {};
const marked = (x: number, c: number, l: Line, sign: SignId) => x > c || (l.phrases.includes(sign) && x > c + veto);
const veto = Number(process.env.VETO ?? VETO);
const any = new Set<number>();
const hit = new Set<number>();
for (const sign of SIGN_IDS) {
  const s = scores.get(sign)!;
  const wrong = calm.map(([, i]) => s[i]).sort((a, b) => b - a);
  cut[sign] = Math.max(FLOOR, wrong[Math.floor(calm.length * ALLOWED)] + 1e-6);
  const mine = lines.map((l, i) => [l, i] as const).filter(([l]) => l.signs.has(sign));
  const got = mine.filter(([, i]) => marked(s[i], cut[sign]!, lines[i], sign));
  got.forEach(([l, i]) => { if (!l.real) hit.add(i); });
  calm.forEach(([, i]) => { if (marked(s[i], cut[sign]!, lines[i], sign)) any.add(i); });
  console.log(sign.padEnd(18), `cut ${cut[sign]!.toFixed(2)}`.padEnd(12), `found ${got.length}/${mine.length}`);
}
const risky = lines.filter((l) => l.signs.size && !l.real).length;
const made = (real: boolean) => calm.filter(([l]) => l.real === real);
console.log(`cross-validated: right sign on ${hit.size}/${risky} risky lines`);
for (const real of [false, true]) console.log(real ? 'real SMS' : 'made-up calm', `${made(real).filter(([, i]) => any.has(i)).length}/${made(real).length} wrongly marked`);

if (process.argv.includes('--show')) {
  lines.forEach((l, i) => {
    const got = SIGN_IDS.filter((s) => marked(scores.get(s)![i], cut[s]!, l, s));
    if (!l.signs.size && !l.real && got.length) console.log('FALSE', got.join('+'), '|', l.text);
    if (l.signs.size && !got.some((s) => l.signs.has(s))) console.log('MISS', [...l.signs].join('+'), '->', got.join('+') || '-', '|', l.text);
  });
}

if (!process.argv.includes('--check')) {
  const table: Record<string, { b: number; k: number; w: string }> = {};
  for (const sign of SIGN_IDS) {
    const m = fit(lines, sign);
    const top = Math.max(...m.w.map(Math.abs));
    const small = Int8Array.from(m.w, (x) => { const q = Math.round((x / top) * 127); return Math.abs(q) > 2 ? q : 0; });
    // The bias already holds the cut, so a score above zero means "marked".
    table[sign] = { b: +(m.b - cut[sign]!).toFixed(4), k: +(top / 127).toFixed(6), w: Buffer.from(small.buffer).toString('base64') };
  }
  writeFileSync(new URL('../src/engine/model.json', import.meta.url), JSON.stringify(table));
}
