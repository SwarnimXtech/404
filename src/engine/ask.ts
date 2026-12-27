import { ANSWERS, NOTICED, READ, TOPIC_OF, type Topic } from '../content/ask';
import { CONTACTS } from '../content/contacts';
import { PRIORITY } from '../content/signs';
import { about as fromWords } from './about';
import { detect, mentionsSelfHarm, signsIn } from './detect';
import { topics } from './lm';
import { parseChat } from './parse';
import { findPattern, turnsFromChat } from './pattern';
import { tongueOf } from './tongue';
import type { ReplyLang, SignId, Text3 } from './types';

/**
 * Answers what a person types, on the device. Our language model works out what it is about, and the
 * answer itself is one that was written beforehand. So it can misunderstand, but it cannot invent
 * advice or a phone number.
 */
export interface Said {
  me: boolean;
  text: string;
  topic?: Topic;
}
export interface Reply {
  tongue: ReplyLang;
  topic: Topic | null;
  text: string;
  steps: string[];
  /** Signs found, when the text was a message or a chat. */
  signs: SignId[];
  /** It was a whole chat, which the check page can show in full. */
  chat: boolean;
  /** Someone may be in danger. The person sees help first, and nothing is sent to an AI service. */
  danger: boolean;
  /** What it may have been about, when it was not understood. The person can tap one. */
  maybe?: Topic[];
  from: 'device' | 'ai';
}

const NE = '०१२३४५६७८९';
/** Phone numbers come from the checked list only. */
export function fillNumbers(text: string, tongue: ReplyLang): string {
  return text.replace(/\{(\w+)\}/g, (whole, id: string) => {
    const n = CONTACTS.find((c) => c.id === id)?.number;
    return n ? (tongue === 'ne' ? n.replace(/\d/g, (d) => NE[+d]) : n) : whole;
  });
}

const W = String.raw`(?<![\p{L}\p{M}])`;
const child = new RegExp(`${W}(?:my (?:son|daughter|child|kids?|boy|girl|teenager|brother|sister)|mero (?:chora|chori|baccha|bachcha|bhai|bahini)|chora|chori|छोरा|छोरी|बच्चा|नानी|बाबु|भाइ|बहिनी)`, 'iu');
const shut = /(?<![\p{L}\p{M}])(?:locks?|locked|lock\s|hid(?:e|es|den|ing)|secret (?:code|chat)|disappear|vanish|password|won'?t (?:show|let)|refuses?|doesn'?t (?:show|let)|lukau|lukayo|lukaeko|luka|dekhaudaina|dekhauna mandaina|dina mandaina|लक|लुका|देखाउँदैन|देखाउँदिन|देखाउन मान्दैन|पासवर्ड)/iu;
const chatty = /(?<![\p{L}\p{M}])(?:chats?|messages?|msgs?|whats ?app|messenger|insta(?:gram)?|snap(?:chat)?|phone|mobile|access|च्याट|सन्देश|म्यासेज|मेसेज|फोन|मोबाइल|ह्वाट्सएप|मेसेन्जर)/iu;
const both = /\bwe(?:'re| are)? both (?:said|agreed?|want(?:ed)?|consent|like|love)|\bi (?:said yes|agreed|consented|gave consent|wanted (?:it|to) too)|\bboth (?:of us )?(?:agreed?|consent)|\bconsent|(?:hami )?dub?ai(?: jana)?(?: le)? (?:raji|manjur|huncha|consent)|(?:maile|ma) (?:pani )?(?:huncha bhane|raji|maneko)|हामी दुवै|दुवै (?:जना )?राजी|मैले (?:पनि )?(?:हुन्छ भने|मानेको|मानेँ)|म (?:पनि )?राजी|सहमति/iu;
/** Two subjects the model never learned, found by plain rules: a parent shut out of a chat, and "but we both agreed". */
export function ruled(text: string): Topic | null {
  if (text.length > 300) return null;
  if (child.test(text) && shut.test(text) && chatty.test(text)) return 'locked';
  return both.test(text) ? 'agreed' : null;
}

const SMALL: Topic[] = ['hi', 'thanks', 'bye', 'how', 'who', 'can', 'private', 'yes', 'no', 'rude', 'bored', 'good', 'other'];
/** Below this share the model is guessing, and asking back is better than a wrong answer. */
export const SURE = 0.3;
const NEXT = 0.4;
/** Help is shown sooner when someone may hurt themselves, because missing it is far worse. */
const HURT = 0.15;

const plain = { steps: [] as string[], signs: [] as SignId[], chat: false, danger: false, from: 'device' as const };

type Guess = { topic: Topic | 'chat'; share: number };
/** How much each model counts, and how much less a "message they received" does. Chosen on questions that neither had learned from. */
const TRUST = { model: 0.3, words: 1, chat: 1 };

/** Both models together: what the text may be about, likeliest first. "chat" means a message they received. */
export function guesses(text: string): Guess[] | null {
  // Being called by name says nothing about the subject.
  const bare = text.replace(/(?<![\p{L}\p{M}])(?:sajag|rohan|सजग|रोहन)(?![\p{L}\p{M}])/giu, ' ').trim() || text;
  const list = topics(bare);
  const words = fromWords(bare);
  if (!list || !words) return null;
  const sums = list.map(({ topic, share }, i) => TRUST.model * Math.log(share + 1e-6) + TRUST.words * Math.log(words[i] + 1e-6) - (topic === 'chat' ? TRUST.chat : 0));
  const top = Math.max(...sums);
  const e = sums.map((v) => Math.exp(v - top));
  const all = e.reduce((a, b) => a + b, 0);
  return list.map(({ topic }, i) => ({ topic: topic as Guess['topic'], share: e[i] / all })).sort((a, b) => b.share - a.share);
}

/** What the text is about, or "chat" when it reads like something they received. */
export const understand = (text: string): Guess | null => guesses(text)?.[0] ?? null;

/** `picked` is set when the person tapped a suggestion, so there is nothing to work out. */
export function reply(text: string, before: Said[], fallback: ReplyLang, picked?: Topic): Reply {
  const tongue = picked ? fallback : tongueOf(text, fallback);
  const say = (x: Text3) => fillNumbers(x[tongue], tongue);
  const answer = (topic: Topic, extra: Partial<Reply> = {}): Reply => ({ ...plain, tongue, topic, text: say(ANSWERS[topic].say), steps: (ANSWERS[topic].steps ?? []).map(say), ...extra });
  const lines = parseChat(text);
  const talk = lines.length > 1 && lines.some((l) => l.name);

  if (mentionsSelfHarm(text)) return answer('hurt', { danger: true });
  if (talk) return read(text, tongue, say, true);

  const rule = picked ? null : ruled(text);
  const about = picked ? { topic: picked, share: 1 } : understand(text);
  const last = [...before].reverse().find((s) => !s.me && s.topic && !SMALL.includes(s.topic))?.topic;
  if (about && about.topic === 'hurt' && about.share > HURT) return answer('hurt', { danger: true });
  if (rule) return answer(rule);
  if (about?.topic === 'yes' && last) {
    const told = before.some((s) => !s.me && s.text === say(ANSWERS[last].more ?? ANSWERS[last].say));
    return { ...plain, tongue, topic: last, text: told ? say(READ.end) : say(ANSWERS[last].more ?? ANSWERS[last].say) };
  }
  const signs = signsIn(text).map((s) => s.sign);
  const unsure = (): Reply => ({ ...plain, tongue, topic: null, text: say(READ.unsure), maybe: (guesses(text) ?? []).map((g) => g.topic).filter((x): x is Topic => x !== 'chat' && x !== 'yes' && x !== 'no').slice(0, 4) });
  if (!about) return signs.length ? read(text, tongue, say, false) : unsure();
  if (about.topic === 'chat') {
    if (signs.length) return read(text, tongue, say, false);
    // Nothing in it is a warning sign, so it may still be a question. The next best guess decides.
    const next = guesses(text)![1];
    if (next.share / (1 - about.share) >= NEXT && next.topic !== 'chat') return answer(next.topic);
    return text.split(/\s+/).length > 3 ? read(text, tongue, say, false) : unsure();
  }
  if (about.share < SURE) return signs.length ? read(text, tongue, say, false) : unsure();
  return answer(about.topic);
}

/** Reads a message or a chat back in the person's own language. */
function read(text: string, tongue: ReplyLang, say: (x: Text3) => string, chat: boolean): Reply {
  const findings = detect(text);
  const { risk, friends } = findPattern(turnsFromChat(text, findings));
  const signs = PRIORITY.filter((s) => findings.some((f) => f.sign === s));
  if (friends) return { ...plain, tongue, topic: null, text: say(READ.friends), signs, chat };
  if (!signs.length) return { ...plain, tongue, topic: null, text: say(READ.calm), chat };
  const named = signs.slice(0, 3).map((s) => NOTICED[s][tongue]);
  const list = named.length > 1 ? `${named.slice(0, -1).join(', ')}${READ.and[tongue]}${named[named.length - 1]}` : named[0];
  const topic = TOPIC_OF[signs[0]];
  const first = say(READ.found).replace('{list}', list);
  const grave = risk === 'urgent' || risk === 'strong' ? ` ${say(READ.urgent)}` : '';
  return { ...plain, tongue, topic, text: `${first}${grave} ${say(ANSWERS[topic].say)}`, steps: (ANSWERS[topic].steps ?? []).map(say), signs, chat };
}
