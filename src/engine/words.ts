import { normalise } from './phrases';
import { sound } from './sound';

/**
 * Cuts text into the word pieces that our small language model reads. Every word is first reduced
 * to its rough sound, so English, Nepali and Roman Nepali share one vocabulary and one spelling.
 */
const LAUGH = /[\u{1F600}-\u{1F606}\u{1F609}\u{1F60B}\u{1F60E}\u{1F61B}-\u{1F61D}\u{1F638}\u{1F639}\u{1F648}\u{1F921}\u{1F923}\u{1F929}\u{1F973}]|(?<![a-z])(?:a?(?:ha|he|hi){2,}h?|lol+|lmao+|rofl|hehe+|xd+|jk)(?![a-z])|(?:हा){2,}|हाहा|हिहि/gu;
const UPSET = /[\u{1F620}\u{1F621}\u{1F624}\u{1F62D}\u{1F614}\u{1F622}\u{1F97A}]/gu;
const HEART = /[\u{2764}\u{1F60D}\u{1F618}\u{1F495}-\u{1F49F}\u{1F970}]/gu;
export const MARKS = ['<pad>', '<them>', '<me>', '<end>', '<laugh>', '<upset>', '<heart>', '<num>', '<mask>', '?', '!', '<unk>'] as const;

/** Words and marks, before they are cut into pieces. */
export function rough(text: string): string[] {
  const marked = text.toLowerCase().replace(LAUGH, ' ⓛ ').replace(UPSET, ' ⓤ ').replace(HEART, ' ⓗ ').replace(/\[[a-z ]+\]/g, ' ⓜ ').replace(/[\d०-९][\d०-९,.]*/g, ' ⓝ ');
  const out: string[] = [];
  for (const w of normalise(marked).match(/[a-z']+|[\u0900-\u097f]+|[ⓛⓤⓗⓜⓝ?!]/gu) ?? []) {
    const mark = ({ 'ⓛ': '<laugh>', 'ⓤ': '<upset>', 'ⓗ': '<heart>', 'ⓜ': '<mask>', 'ⓝ': '<num>', '?': '?', '!': '!' } as Record<string, string>)[w];
    const next = mark ?? sound(w);
    if (next && !(mark && out[out.length - 1] === mark)) out.push(next);
  }
  return out;
}

export interface Vocabulary { ids: Map<string, number>; ranks: Map<string, number>; seen: Map<string, number[]> }
export function vocabulary(pieces: string[], merges: string[]): Vocabulary {
  return { ids: new Map(pieces.map((p, i) => [p, i])), ranks: new Map(merges.map((m, i) => [m, i])), seen: new Map() };
}

/** Byte-pair encoding. A piece that starts a word carries "_" in front. */
export function pieces(word: string, v: Vocabulary): number[] {
  const known = v.seen.get(word);
  if (known) return known;
  const mark = v.ids.get(word);
  if (mark !== undefined && mark < MARKS.length) return [mark];
  let parts = [`_${word[0]}`, ...word.slice(1)];
  while (parts.length > 1) {
    let best = Infinity, at = -1;
    for (let i = 0; i < parts.length - 1; i++) {
      const r = v.ranks.get(`${parts[i]} ${parts[i + 1]}`) ?? Infinity;
      if (r < best) [best, at] = [r, i];
    }
    if (at < 0) break;
    parts = [...parts.slice(0, at), parts[at] + parts[at + 1], ...parts.slice(at + 2)];
  }
  const out = parts.map((p) => v.ids.get(p) ?? MARKS.indexOf('<unk>'));
  if (v.seen.size < 5000) v.seen.set(word, out);
  return out;
}
export const encode = (text: string, v: Vocabulary) => rough(text).flatMap((w) => pieces(w, v));
