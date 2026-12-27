/**
 * Works out what a question is about from its words. Spellings of Roman Nepali are brought together
 * first, and words that mean the same in the three languages share one meaning (train/concepts.txt).
 * It answers together with the language model, because each of them catches what the other misses.
 */
export interface Words {
  topics: string[];
  /** One meaning per entry: its name, the words it starts with, and the words it must be equal to. */
  meanings: [name: string, starts: string[], whole: string[]][];
  features: string[];
  scale: number;
  bias: number[];
  /** One row for each feature and one column for each topic, in whole numbers from -127 to 127. */
  weights: string;
}

const roman = (w: string) =>
  (w.length < 7 ? w.replace(/chh/g, 'ch').replace(/x/g, 'ch') : w)
    .replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/[wv]/g, 'b').replace(/ph/g, 'f').replace(/z/g, 'j');

/** One spelling for the many ways that people write the same word. */
export function plainWords(text: string): string[] {
  return text.normalize('NFC').toLowerCase().replace(/['’]/g, '').replace(/[^\p{L}\p{M}\p{N}\s?]/gu, ' ').replace(/(.)\1{2,}/gu, '$1$1').replace(/\?/g, ' ? ')
    .split(/\s+/).filter(Boolean).map((w) => (/^[a-z]/.test(w) ? roman(w) : w));
}

/** Reads train/concepts.txt. */
export function readMeanings(file: string): Words['meanings'] {
  return file.split('\n').filter((l) => l.trim() && l[0] !== '#').map((l) => {
    const [name, list] = l.split(': ');
    const [starts, whole]: [Set<string>, Set<string>] = [new Set(), new Set()];
    for (const w of list.trim().split(/\s+/)) for (const p of plainWords(w)) (w[0] === '=' || p.length < 3 ? whole : starts).add(p);
    return [name, [...starts], [...whole]];
  });
}

/** What the model looks at: words, pairs of words, pieces of words, meanings, and pairs of meanings. */
export function features(text: string, meanings: Words['meanings']): string[] {
  const words = plainWords(text);
  if (!words.length) return [];
  const out = new Set<string>();
  words.forEach((w, i) => {
    out.add(`w${w}`);
    if (i) out.add(`b${words[i - 1]} ${w}`);
    const p = [...`_${w}_`];
    for (const n of [3, 4]) if (p.length > n) for (let k = 0; k + n <= p.length; k++) out.add(`c${p.slice(k, k + n).join('')}`);
  });
  const found = meanings.filter(([, starts, whole]) => words.some((w) => whole.includes(w) || starts.some((s) => w.startsWith(s)))).map(([name]) => name);
  found.forEach((a, i) => {
    out.add(`m${a}`);
    for (const b of found.slice(i + 1)) out.add(`p${a}+${b}`);
  });
  out.add(`s${words[0]}`);
  out.add(`l${words.length < 3 ? 1 : words.length < 6 ? 2 : words.length < 14 ? 3 : 4}`);
  return [...out];
}

let model: (Words & { at: Map<string, number>; raw: Int8Array }) | null = null;
export function installWords(w: Words) {
  model = { ...w, at: new Map(w.features.map((f, i) => [f, i])), raw: new Int8Array(Uint8Array.from(atob(w.weights), (c) => c.charCodeAt(0)).buffer) };
}

/** Shares that add up to 1, in the order of the topics. Null until the model has loaded. */
export function about(text: string): number[] | null {
  if (!model) return null;
  const { topics, at, raw, scale, bias } = model;
  const list = features(text, model.meanings);
  const sum = bias.slice();
  // Features that it never learned still count for the length, as they did in training.
  const each = scale / Math.sqrt(Math.max(1, list.length));
  for (const f of list) {
    const row = at.get(f);
    if (row !== undefined) for (let i = 0; i < topics.length; i++) sum[i] += raw[row * topics.length + i] * each;
  }
  const top = Math.max(...sum);
  const e = sum.map((v) => Math.exp(v - top));
  const all = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / all);
}
