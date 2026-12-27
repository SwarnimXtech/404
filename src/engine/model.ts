import { features, SIZE, slot } from './features';
import { signsFromIdeas } from './ideas';
import table from './model.json';
import { normalise, RULES } from './phrases';
import { SIGN_IDS, type SignId } from './types';

/** Signs whose fixed phrases appear in the text. */
export function phraseSigns(text: string): SignId[] {
  const whole = normalise(text);
  return RULES.filter((r) => r.any.test(whole) && !r.unless?.test(whole)).map((r) => r.sign);
}

/** Everything the model looks at: words, ideas, and which fixed rules matched. */
export function evidence(text: string): { slots: number[]; phrases: SignId[] } {
  const phrases = phraseSigns(text);
  const all = [...features(text), ...phrases.map((s) => `r:${s}`), ...signsFromIdeas(text).map((s) => `g:${s}`)];
  return { slots: [...new Set(all.map(slot))], phrases };
}

type Weights = Record<SignId, { b: number; k: number; w: string }>;
type Table = Record<SignId, { b: number; w: Float32Array }>;
let ready: Table | undefined;

function weights(): Table {
  if (!ready) {
    const made = {} as Table;
    for (const sign of SIGN_IDS) {
      const { b, k, w } = (table as Weights)[sign];
      const raw = atob(w);
      const out = new Float32Array(SIZE);
      for (let i = 0; i < SIZE; i++) out[i] = ((raw.charCodeAt(i) << 24) >> 24) * k;
      made[sign] = { b, w: out };
    }
    ready = made;
  }
  return ready;
}

/** A fixed phrase counts unless the model is this sure that the line is ordinary. */
export const VETO = -1;

/** The signs one short piece of text shows, according to the model and the fixed phrases together. */
export function judge(text: string): SignId[] {
  const { slots, phrases } = evidence(text);
  if (!slots.length) return [];
  const all = weights();
  return SIGN_IDS.filter((sign) => {
    const { b, w } = all[sign];
    const total = slots.reduce((t, s) => t + w[s], 0) / Math.sqrt(slots.length) + b;
    return total > 0 || (phrases.includes(sign) && total > VETO);
  });
}
