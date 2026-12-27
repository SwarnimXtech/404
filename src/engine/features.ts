import { conceptsOf } from './concepts';
import { sound } from './sound';

const words = (text: string) =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200b-\u200d\u2060]/g, '')
    .replace(/[’‘`]/g, "'")
    .match(/\[[a-z]+\]|[\p{L}\p{M}']+|\d+/gu) ?? [];

/** Words, neighbouring pairs, and pairs of ideas found anywhere in the text. */
export function features(text: string): string[] {
  const list = words(text).map((w) => (w[0] === '[' ? w : /^\d/.test(w) ? (w.length > 2 ? '[number]' : '[digit]') : sound(w)));
  const out = new Set<string>();
  list.forEach((w, i) => {
    out.add(`w:${w}`);
    if (list[i + 1]) out.add(`p:${w} ${list[i + 1]}`);
  });
  const ideas = [...new Set(list.flatMap(conceptsOf))].sort();
  ideas.forEach((a, i) => {
    out.add(`i:${a}`);
    for (const b of ideas.slice(i + 1)) out.add(`j:${a}+${b}`);
  });
  return [...out];
}

export const SIZE = 16384;

/** FNV-1a, folded into the size of the weight table. */
export function slot(feature: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < feature.length; i++) h = Math.imul(h ^ feature.charCodeAt(i), 0x01000193);
  h ^= h >>> 15;
  return (h >>> 0) % SIZE;
}
