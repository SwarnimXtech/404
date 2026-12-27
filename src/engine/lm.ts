import { installWords, type Words } from './about';
import { finalText, prepare } from './mask';
import type { Turn } from './pattern';
import { encode, vocabulary, type Vocabulary } from './words';

/**
 * Our own small language model. It learned English, Nepali and Roman Nepali by guessing the next
 * word piece, and then which conversations end in danger. It reads the whole conversation in order,
 * so it can tell a joke between friends from the same words said by someone who means them.
 * It runs here, on the device or on the family's server. No text goes to any AI service.
 */
interface Row { name: string; rows: number; cols: number; at: number }
export interface Packed { d: number; heads: number; layers: number; ctx: number; topics: string[]; pieces: string[]; merges: string[]; table: Row[]; scales: string; weights: string }
interface Matrix { rows: number; cols: number; v: Float32Array }
interface Model { p: Packed; m: Record<string, Matrix>; words: Vocabulary }

let model: Model | null = null;
let loading: Promise<void> | undefined;
export const ready = () => model !== null;

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Each row of a matrix is stored as whole numbers from -127 to 127 and one scale. */
export function install(p: Packed) {
  const raw = new Int8Array(bytes(p.weights).buffer);
  const scales = new Float32Array(bytes(p.scales).buffer);
  const m: Model['m'] = {};
  let row = 0;
  for (const { name, rows, cols, at } of p.table) {
    const v = new Float32Array(rows * cols);
    for (let i = 0; i < rows; i++, row++) for (let j = 0; j < cols; j++) v[i * cols + j] = raw[at + i * cols + j] * scales[row];
    m[name] = { rows, cols, v };
  }
  model = { p, m, words: vocabulary(p.pieces, p.merges) };
}

/** Fetches the model the first time it is needed. Until then, everything works without it. */
export const load = (): Promise<void> => (loading ??= Promise.all([import('./lm.json'), import('./ask.json')]).then(([lm, ask]) => { install(lm.default as Packed); installWords(ask.default as unknown as Words); }).catch(() => { loading = undefined; }));

/** Waits for the model, but never long. A slow connection must not hold up a check. */
export const soon = (ms = 6000) => (model ? Promise.resolve() : Promise.race([load(), new Promise<void>((r) => setTimeout(r, ms))]));

function times(a: Matrix, x: Float32Array, bias: Float32Array): Float32Array {
  const out = new Float32Array(a.rows);
  for (let i = 0; i < a.rows; i++) {
    let t = bias[i];
    const at = i * a.cols;
    for (let j = 0; j < a.cols; j++) t += a.v[at + j] * x[j];
    out[i] = t;
  }
  return out;
}

function norm(x: Float32Array, scale: Float32Array, bias: Float32Array): Float32Array {
  let mean = 0;
  for (const v of x) mean += v;
  mean /= x.length;
  let sq = 0;
  for (const v of x) sq += (v - mean) ** 2;
  const s = 1 / Math.sqrt(sq / x.length + 1e-5);
  return x.map((v, i) => (v - mean) * s * scale[i] + bias[i]);
}

/** The state after the last piece. One piece at a time, each looking back at the ones before it. */
export function run({ p, m }: Pick<Model, 'p' | 'm'>, ids: number[]): Float32Array {
  const { d, heads, layers } = p;
  const size = d / heads;
  const past = Array.from({ length: layers }, () => ({ k: [] as Float32Array[], v: [] as Float32Array[] }));
  let x: Float32Array = new Float32Array(d);
  ids.forEach((id, t) => {
    x = m.tok.v.slice(id * d, (id + 1) * d);
    for (let i = 0; i < d; i++) x[i] += m.pos.v[t * d + i];
    for (let l = 0; l < layers; l++) {
      const w = (name: string) => m[`${l}.${name}`];
      const qkv = times(w('qkv'), norm(x, w('n1').v, w('n1b').v), w('qkvb').v);
      const q = qkv.subarray(0, d);
      past[l].k.push(qkv.slice(d, 2 * d));
      past[l].v.push(qkv.slice(2 * d));
      const mix = new Float32Array(d);
      for (let h = 0; h < heads; h++) {
        const from = h * size;
        const s = new Float32Array(t + 1);
        let top = -Infinity;
        for (let u = 0; u <= t; u++) {
          const k = past[l].k[u];
          let dot = 0;
          for (let i = from; i < from + size; i++) dot += q[i] * k[i];
          s[u] = dot / Math.sqrt(size);
          if (s[u] > top) top = s[u];
        }
        let sum = 0;
        for (let u = 0; u <= t; u++) sum += s[u] = Math.exp(s[u] - top);
        for (let u = 0; u <= t; u++) {
          const v = past[l].v[u];
          const a = s[u] / sum;
          for (let i = from; i < from + size; i++) mix[i] += a * v[i];
        }
      }
      const seen = times(w('out'), mix, w('outb').v);
      for (let i = 0; i < d; i++) x[i] += seen[i];
      const up = times(w('up'), norm(x, w('n2').v, w('n2b').v), w('upb').v);
      for (let i = 0; i < up.length; i++) if (up[i] < 0) up[i] = 0;
      const down = times(w('down'), up, w('downb').v);
      for (let i = 0; i < d; i++) x[i] += down[i];
    }
  });
  return norm(x, m.norm.v, m.normb.v);
}

const THEM = 1;
const ME = 2;
const END = 3;
/** The conversation as numbers, newest kept when it is too long. Personal details are hidden first. */
export function tokens(turns: Pick<Turn, 'me' | 'text'>[], words: Vocabulary, ctx: number): number[] {
  const out: number[] = [];
  for (let i = turns.length - 1; i >= 0 && out.length < ctx; i--) {
    const line = finalText(prepare(`A: ${turns[i].text.replace(/\s+/g, ' ').slice(0, 400)}`)).replace(/^Person A: /, '');
    out.unshift(turns[i].me ? ME : THEM, ...encode(line, words));
  }
  return out.slice(-ctx);
}

/**
 * What something typed to Sajag is about, as shares that add up to 1. "chat" means
 * that it reads like a message the person received. Null until the model has loaded.
 */
export function topics(text: string): { topic: string; share: number }[] | null {
  if (!model) return null;
  const { p, m, words } = model;
  const [, ...ids] = tokens([{ me: true, text }], words, 400);
  const out = times(m.topic, run(model, [ME, ...ids.slice(0, 60), END]), m.topicb.v);
  const top = Math.max(...out);
  const e = [...out].map((v) => Math.exp(v - top));
  const sum = e.reduce((a, b) => a + b, 0);
  return p.topics.map((topic, i) => ({ topic, share: e[i] / sum }));
}

/** Open chats are read again every few seconds, so the last answers are kept, under numbers and not words. */
const known = new Map<string, number>();

/**
 * How much this conversation reads like the dangerous ones it learned from. Above 0 is more like
 * those than like friends. Not a probability, and null until the model has loaded.
 */
export function danger(turns: Pick<Turn, 'me' | 'text'>[]): number | null {
  if (!model || !turns.length) return null;
  const { p, m, words } = model;
  const ids = tokens(turns, words, p.ctx);
  const key = ids.join();
  let answer = known.get(key);
  if (answer === undefined) {
    answer = times(m.danger, run(model, ids), m.dangerb.v)[0];
    if (known.size > 200) known.clear();
    known.set(key, answer);
  }
  return answer;
}
