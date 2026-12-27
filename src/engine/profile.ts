import { signsIn } from './detect';
import { firstLink, readLink } from './link';
import type { SignId } from './types';

/** What a pasted bio, a line of counts or the first messages say about a profile. Read on the device. */
export type ProfileMark = 'follows_many' | 'few_posts' | 'link' | 'bad_link' | 'other_app' | 'offer' | 'digits' | 'famous' | 'moves_fast' | 'asks';
export interface ProfileReading {
  marks: ProfileMark[];
  signs: SignId[];
}
/** How much each one counts, on the same scale as the questions. */
export const MARK_WEIGHT: Record<ProfileMark, number> = { follows_many: 1, few_posts: 1, link: 0, bad_link: 2, other_app: 1, offer: 2, digits: 0.5, famous: 1, moves_fast: 2, asks: 4 };

const ASKS: SignId[] = ['sexual', 'money_codes', 'threat', 'meeting'];
const FAST: SignId[] = ['private_app', 'secrecy', 'flattery', 'checking_adults', 'isolation', 'pressure'];

const latin = (s: string) => s.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));
/** "1,204", "3.4k", "2m" as a number. */
const amount = (s: string) => {
  const n = parseFloat(s.replace(/,/g, ''));
  return /k$/i.test(s) ? n * 1e3 : /m$/i.test(s) ? n * 1e6 : n;
};
function count(text: string, name: string): number | null {
  const m = text.match(new RegExp(`([\\d][\\d.,]*\\s?[km]?)\\s*(?:${name})(?![a-z])|(?:${name})\\s*[:：-]?\\s*([\\d][\\d.,]*[km]?)`, 'i'));
  return m ? amount((m[1] ?? m[2]).replace(/\s/g, '')) : null;
}

export function readProfile(raw: string): ProfileReading {
  const text = latin(raw).slice(0, 4000);
  const marks = new Set<ProfileMark>();
  const followers = count(text, 'followers?|फलोअर्स?|friends|साथी');
  const following = count(text, 'following|फलोइङ');
  const posts = count(text, 'posts?|पोस्ट');
  if (followers !== null && following !== null && following >= 200 && following > followers * 5) marks.add('follows_many');
  if (posts !== null && posts <= 5) marks.add('few_posts');
  if (firstLink(text)) {
    const link = readLink(firstLink(text)!);
    marks.add(link?.signs.some((s) => s.serious) ? 'bad_link' : 'link');
  }
  if (/(?:telegram|whats ?app|snap(?:chat)?|viber|wechat|signal|t\.me|imo)\b.{0,24}(?:@|\d|[:👉➡])|(?:dm|msg|text|add|inbox) (?:me |ma )?(?:on|at|in|ma) (?:telegram|whats ?app|snap|viber|imo)/iu.test(text)) marks.add('other_app');
  if (/\b(?:crypto|bitcoin|forex|invest(?:ment|or)?|double your|passive income|earn (?:daily|\$|rs|money|from home)|giveaway|free (?:uc|diamonds?|followers?|iphone)|sugar (?:daddy|mommy)|sponsor|model(?:l?ing)? (?:agency|scout|needed|wanted)|work from home|loan|visa|lottery)\b|घरमै बसेर|लगानी|सित्तैमा|चिठ्ठा/iu.test(text)) marks.add('offer');
  if (/(?:^|\s|@)[a-z._]{3,}\d{4,}\b/i.test(text)) marks.add('digits');
  if (/\b(?:official|real|verified|fan ?page)\b.{0,20}|(?:_|\.)(?:official|real)\b/i.test(text) && /official|verified/i.test(text)) marks.add('famous');
  const signs = [...new Set(text.split(/\n+/).filter((l) => l.trim()).flatMap((l) => signsIn(l.replace(/^[^:]{1,30}:\s+/, '')).map((s) => s.sign)))];
  if (signs.some((s) => ASKS.includes(s))) marks.add('asks');
  if (signs.some((s) => FAST.includes(s))) marks.add('moves_fast');
  return { marks: [...marks], signs };
}
