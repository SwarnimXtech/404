import { normalise } from './phrases';
import type { Turn } from './pattern';
import type { SignId } from './types';

/**
 * Notices when someone gives in to a serious request: a private photo, a meeting, a secret or money.
 * Nobody can stop a person from agreeing, so this is only used to remind them, privately, that a yes
 * can be taken back.
 */
export const SERIOUS_ASK: SignId[] = ['sexual', 'meeting', 'money_codes', 'secrecy', 'private_app'];

const YES = new RegExp(
  `^(?:${[
    '(?:ok|okay|okey|okie|k|kk|yes|yeah|yea|yep|yup|ya|sure|fine|alright|all right|deal|done|promise|i promise|i will|i can|ill (?:send|come|do)|let me|sent|sending|coming)',
    '(?:hunchha|hunxa|huncha|huncha ni|hus|hajur|la|la hai|la huncha|thik cha|thikai cha|thik xa|pathauchu|pathaidinchu|pathaula|aauchu|auchu|aaula|garchu|garula|bhandina|bhanninna|bhanna bhandina)',
    'हुन्छ|हस्|ठीक छ|ठिक छ|हजुर|पठाउँछु|पठाउंछु|आउँछु|आउंछु|गर्छु|भन्दिन',
  ].map(normalise).join('|')})(?![a-z\\u0900-\\u097f])`,
  'u',
);
const BUT = new RegExp(`(?<![a-z])(?:${["no|not|never|nope|don'?t|won'?t|can'?t|but|later|why|what|kina|hoina|hudaina|hunna|sakdina|mildaina|aaudina|pathaudina|tara"].map(normalise).join('|')})(?![a-z])|हुंदैन|हुन्न|सक्दिन|मिल्दैन|किन|तर`, 'u');

export function saysYes(text: string): boolean {
  const t = normalise(text).replace(/^[^\p{L}]+/u, '');
  return t.length <= 90 && YES.test(t) && !BUT.test(t);
}

/** What the last message agreed to, if it agreed to something serious that was just asked. */
export function gaveIn(turns: Turn[]): SignId | null {
  const last = turns.at(-1);
  if (!last?.me || !saysYes(last.text)) return null;
  // Only what they wrote just before this answer counts.
  const asked: SignId[] = [];
  for (let i = turns.length - 2, n = 0; i >= 0 && n < 3 && !turns[i].me; i--, n++) asked.push(...turns[i].signs);
  return SERIOUS_ASK.find((s) => asked.includes(s)) ?? null;
}
