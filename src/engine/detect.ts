import { parseChat } from './parse';
import { judge, phraseSigns } from './model';
import { normalise, SELF_HARM } from './phrases';
import { SIGN_IDS, type Finding, type SignId } from './types';

const sentences = (text: string) => text.split(/(?<=[.!?।])\s+/u).filter(Boolean);

/** Long messages are read a few sentences at a time, so words far apart are not taken together. */
const WINDOW = 28;
function parts(text: string): string[] {
  const out: string[] = [];
  for (const s of sentences(text)) {
    const last = out[out.length - 1];
    if (last && `${last} ${s}`.split(/\s+/).length <= WINDOW) out[out.length - 1] = `${last} ${s}`;
    else out.push(s);
  }
  return out;
}

/** A link says little about the words around it, but its letters can drown them. So the words are also read alone. */
const LINK = /\b(?:https?:\/\/|www\.)\S+/gi;
const read = (part: string): SignId[] => {
  const words = part.replace(LINK, ' ').trim();
  return words === part || words.length < 4 ? judge(part) : [...new Set([...judge(part), ...judge(words)])];
};

/** The signs in one message, each with the sentence that shows it, or the whole part if it takes several. */
export function signsIn(text: string): { sign: SignId; quote: string }[] {
  const found = new Map<SignId, string>();
  for (const part of parts(text)) {
    for (const sign of read(part)) {
      if (found.has(sign)) continue;
      const single = sentences(part);
      found.set(sign, single.find((s) => phraseSigns(s).includes(sign)) ?? single.find((s) => read(s).includes(sign)) ?? part);
    }
  }
  return SIGN_IDS.filter((s) => found.has(s)).map((sign) => ({ sign, quote: found.get(sign)! }));
}

/** Finds warning signs with fixed phrases and a small trained model. Runs in the browser and sends nothing. */
export function detect(chat: string): Finding[] {
  const found = new Map<SignId, string[]>();
  for (const message of parseChat(chat)) {
    // The student's own words are not evidence against the other person.
    if (message.speaker === 'me') continue;
    for (const { sign, quote } of signsIn(message.text)) found.set(sign, [...(found.get(sign) ?? []), quote]);
  }
  return [...found].map(([sign, quotes]) => ({ sign, quotes }));
}

export function mentionsSelfHarm(chat: string): boolean {
  return parseChat(chat).some((m) => SELF_HARM.test(normalise(m.text)));
}

/** Joins two sets of findings without counting the same line twice. */
export function merge(a: Finding[], b: Finding[]): Finding[] {
  const out = new Map<SignId, string[]>(a.map((f) => [f.sign, [...f.quotes]]));
  for (const f of b) {
    const quotes = out.get(f.sign) ?? [];
    for (const q of f.quotes) {
      const same = quotes.some((x) => normalise(x).includes(normalise(q)) || normalise(q).includes(normalise(x)));
      if (!same) quotes.push(q);
    }
    out.set(f.sign, quotes);
  }
  return [...out].map(([sign, quotes]) => ({ sign, quotes }));
}
