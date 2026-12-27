import { signsIn } from './detect';
import { danger } from './lm';
import type { History } from './history';
import { parseChat } from './parse';
import { normalise } from './phrases';
import type { Finding, SignId } from './types';

/**
 * The grooming risk indicator. One worrying phrase means little on its own, so this looks at what
 * a person keeps doing across a conversation: asking for secrecy again, going on after a "no",
 * moving from praise to secrets to demands. It describes the messages, never the person.
 */
export const BEHAVIOURS = ['secrecy', 'after_no', 'pressure', 'photos', 'isolation', 'steps', 'meeting', 'timing', 'course'] as const;
export type Behaviour = (typeof BEHAVIOURS)[number];
export type Risk = 'none' | 'watch' | 'strong' | 'urgent';
export const RISKS: Risk[] = ['none', 'watch', 'strong', 'urgent'];

export interface Turn {
  me: boolean;
  text: string;
  signs: SignId[];
  /** Missing for pasted chats, which carry no reliable time. */
  at?: number;
}
export interface Seen {
  behaviour: Behaviour;
  /** Positions of the messages that show it. */
  turns: number[];
}
export interface Pattern {
  risk: Risk;
  seen: Seen[];
  /** There were warning signs, but the whole conversation reads like friends joking. */
  friends?: true;
}

const FIRST: SignId[] = ['flattery', 'personal_details', 'checking_adults'];
const SECOND: SignId[] = ['secrecy', 'isolation', 'private_app'];
const DEMAND: SignId[] = ['sexual', 'meeting', 'money_codes', 'threat'];
/** How a dangerous chat usually grows. The first step alone is ordinary, which is why only the child sees it. */
export const STAGES = ['trust', 'secret', 'demand', 'threat'] as const;
export type Stage = (typeof STAGES)[number];
export function stages(turns: Turn[]): Stage[] {
  const has = (list: SignId[]) => turns.some((t) => !t.me && t.signs.some((s) => list.includes(s)));
  const step: Record<Stage, SignId[]> = { trust: FIRST, secret: SECOND, demand: ['sexual', 'meeting', 'money_codes', 'pressure'], threat: ['threat'] };
  return STAGES.filter((s) => has(step[s]));
}
const PRESSURE: SignId[] = ['pressure', 'threat', 'humiliation'];
/** What a student can say no to. */
const ASKED: SignId[] = ['sexual', 'meeting', 'money_codes', 'private_app', 'personal_details', 'secrecy'];

const PICTURE = /photo|foto|pic|video|vdo|nude|tasbir|फोटो|तस्बिर|भिडियो/i;

const NO = new RegExp(
  [
    "(?<![a-z])(?:no|nope|nah|stop|never|don'?t (?:ask|want|like)|not (?:comfortable|sure|going)|i (?:can'?t|won'?t|don'?t)|leave me|hudaina|hunna|mildaina|sakdina|sakdaina|nagara|nagarnu|man chaina|man xaina|pathaudina|pathaunna|didina|aaudina|jadina|gardina|chahanna|bhayena|pardaina)(?![a-z])",
    'हुंदैन|हुन्न|मिल्दैन|सक्दिन|नगर|मन छैन|पठाउंदिन|दिन्न|आउंदिन|गर्दिन|चाहन्न|पर्दैन',
  ].map(normalise).join('|'),
  'u',
);
export const refuses = (text: string) => NO.test(normalise(text));

const NEPAL = 5.75 * 3600_000;
const hour = (at: number) => new Date(at + NEPAL).getUTCHours();
const RUN = 6;
const HALF_HOUR = 30 * 60_000;

export function findPattern(turns: Turn[]): Pattern {
  const found = new Map<Behaviour, Set<number>>();
  const add = (b: Behaviour, ...at: number[]) => at.forEach((i) => found.set(b, (found.get(b) ?? new Set()).add(i)));
  const theirs = turns.map((t, i) => ({ ...t, i })).filter((t) => !t.me);
  const having = (...signs: SignId[]) => theirs.filter((t) => t.signs.some((s) => signs.includes(s))).map((t) => t.i);

  const secret = having('secrecy');
  if (secret.length >= 2) add('secrecy', ...secret);
  add('pressure', ...having(...PRESSURE));
  add('photos', ...having('sexual'));
  add('isolation', ...having('isolation'));
  add('meeting', ...having('meeting'));

  // They ask, the student says no, and they ask again or push.
  turns.forEach((t, r) => {
    if (!t.me || !refuses(t.text)) return;
    const before = theirs.filter((x) => x.i < r).slice(-4).flatMap((x) => x.signs).filter((s) => ASKED.includes(s));
    if (!before.length) return;
    const again = theirs.filter((x) => x.i > r).slice(0, 6).filter((x) => x.signs.some((s) => before.includes(s) || PRESSURE.includes(s)));
    add('after_no', ...again.map((x) => x.i));
  });

  // Trust first, then secrets, then a demand, in that order and in separate messages.
  const one = having(...FIRST)[0];
  const two = one === undefined ? undefined : having(...SECOND).find((i) => i > one);
  const three = two === undefined ? undefined : having(...DEMAND).find((i) => i > two);
  if (three !== undefined) add('steps', one, two!, three);

  // Habits that need no particular words: a pile of unanswered messages, or mostly late at night.
  let run: number[] = [];
  const crowd = () => {
    const timed = run.every((i) => turns[i].at !== undefined);
    if (run.length >= RUN && timed && turns[run[run.length - 1]].at! - turns[run[0]].at! <= HALF_HOUR) add('timing', ...run);
    run = [];
  };
  turns.forEach((t, i) => (t.me ? crowd() : run.push(i)));
  crowd();
  const night = theirs.filter((t) => t.at !== undefined && (hour(t.at) >= 22 || hour(t.at) < 5));
  if (night.length >= 5 && night.length >= theirs.length / 2) add('timing', ...night.map((t) => t.i));

  const seen = BEHAVIOURS.filter((b) => found.has(b)).map((b) => ({ behaviour: b, turns: [...found.get(b)!].sort((x, y) => x - y) }));
  return weigh({ risk: rate(seen, having('threat').length > 0), seen }, turns, theirs.some((t) => t.signs.includes('sexual') || (t.signs.includes('threat') && PICTURE.test(t.text))));
}

/**
 * The limits for our language model, chosen on conversations it had not learned from. Below FRIENDS a
 * chat reads like friends. Above DANGER it reads like the chats that ended badly, and where the rules
 * have already seen something, WATCHED is enough.
 */
export const FRIENDS = 0;
export const DANGER = 3.5;
export const WATCHED = 1;

/** The rules read message by message. The language model reads the conversation, and has the last word on jokes. */
function weigh(p: Pattern, turns: Turn[], photos: boolean): Pattern {
  const last = turns.map((t) => t.me).lastIndexOf(false);
  const d = danger(turns.slice(0, last + 1));
  if (d === null) return p;
  const strong = p.risk === 'strong' || p.risk === 'urgent';
  // A request for private photos, or a threat with one, is never taken as a joke.
  if (d < FRIENDS && strong && !photos) return { risk: 'watch', seen: p.seen, friends: true };
  // A course needs more than one message. The other person's messages must also read that way on their own, or it may be the student who pushes.
  if (turns.filter((t) => !t.me).length > 1 && d > (p.risk === 'watch' ? WATCHED : DANGER) && !strong && (danger(turns.filter((t) => !t.me)) ?? 0) > FRIENDS) return { risk: 'strong', seen: [...p.seen, { behaviour: 'course', turns: [last] }] };
  return p;
}

function rate(seen: Seen[], threat: boolean): Risk {
  const has = (b: Behaviour) => seen.some((s) => s.behaviour === b);
  // Being messaged at night is common between friends, so it never raises the reading alone.
  const kinds = seen.filter((s) => s.behaviour !== 'timing').length;
  if (threat || (has('meeting') && kinds >= 2)) return 'urgent';
  if (kinds >= 3 || has('steps') || (has('photos') && kinds >= 2)) return 'strong';
  return kinds ? 'watch' : 'none';
}

/** From a pasted chat and the signs already found in it, by the phrase check, the AI or both. */
export function turnsFromChat(text: string, findings: Finding[]): Turn[] {
  return parseChat(text).map((m) => {
    const line = normalise(m.text);
    const me = m.speaker === 'me';
    return { me, text: m.text, signs: me ? [] : findings.filter((f) => f.quotes.some((q) => line.includes(normalise(q)))).map((f) => f.sign) };
  });
}

export function turnsFromHistory(history: History, me: string): Turn[] {
  return history.entries.map((e) => ({ me: e.who === me, text: e.text, at: e.at, signs: e.who === me ? [] : signsIn(e.text).map((s) => s.sign) }));
}
