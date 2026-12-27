/**
 * Prepares the text for our small language model: builds the shared vocabulary and writes the
 * training lines as numbers. "npm run lm:data -- <Common Voice sentences> <comments.txt> <out>".
 * The comments come from scripts/nepsa.py. Give an earlier output as a fourth argument to keep its
 * vocabulary, so that new training lines don't need the slow first step again.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { finalText, prepare } from '../src/engine/mask';
import { parseChat } from '../src/engine/parse';
import { encode, MARKS, rough, vocabulary } from '../src/engine/words';
import { CHATS, MORE_CHATS } from '../tests/chats';

const [corpus, comments, out, earlier] = process.argv.slice(2);
const read = (f: string) => readFileSync(f, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && l[0] !== '#');
const train = (f: string) => read(`train/${f}`);
const masked = (text: string) => finalText(prepare(`A: ${text}`)).replace(/^Person A: /, '');
const short = (l: string) => l.split(/\s+/).length <= 16;

const en = ['sentence-collector.txt', 'jf99.txt', 'harvsents.txt', 'ajaydee.txt', 'DNGros.txt', 'elleo.txt', 'est31.txt', 'pro.gadget.txt', 'reinhart1010.txt', 'bavencope.txt', 'mlennox.txt', 'james_fortune.txt'].flatMap((f) => read(`${corpus}/en/${f}`)).filter(short);
const ne = read(`${corpus}/ne-NP/sentence-collector.txt`);
const posts = read(comments);
const sms = train('sms.tsv').reduce<Record<string, string[]>>((o, l) => { const [k, t] = l.split('\t'); (o[k] ??= []).push(t); return o; }, {});
const odd = (l: string[]) => l.filter((_, i) => i % 2 === 1);
const calm = train('calm.txt');
let block = '';
const risky = readFileSync('train/risky.txt', 'utf8').split('\n').map((l) => l.trim()).flatMap((l) => {
  if (l.startsWith('## ')) block = l.slice(3);
  if (!l || l[0] === '#') return [];
  const [head, rest] = l.split(' | ');
  return [rest ? { text: rest, signs: head.split('+') } : { text: l, signs: [block] }];
});
for (const c of [...CHATS, ...MORE_CHATS]) {
  const theirs = parseChat(c.chat).filter((m) => m.speaker !== 'me').map((m) => m.text);
  if (!c.expect.length) calm.push(...theirs);
  else if (theirs.length === 1) risky.push({ text: theirs[0], signs: c.expect });
}
const talks = (f: string) => train(f).map((l) => l.split(' / ').map((t) => ({ me: t.startsWith('M:'), text: t.slice(2).trim() })));
// What people ask Sajag, under a heading that says what it is about.
let about = '';
const asks = ['asks', 'asks-more'].flatMap((f) => readFileSync(`train/${f}.txt`, 'utf8').split('\n')).map((l) => l.trim()).flatMap((l) => {
  if (l.startsWith('## ')) about = l.slice(3);
  return l && l[0] !== '#' ? [{ text: l, about }] : [];
});
const topics = [...new Set(asks.map((a) => a.about)), 'chat'];
const [friends, danger] = [talks('friends.txt'), talks('danger.txt')];

// The vocabulary: our own lines and the Nepali sentences count more, because there are fewer of them.
const count = new Map<string, number>();
const tally = (lines: string[], times: number) => lines.forEach((l) => rough(l).forEach((w) => !(MARKS as readonly string[]).includes(w) && count.set(w, (count.get(w) ?? 0) + times)));
tally(en, 1);
tally(ne, 6);
tally(posts, 4);
tally([...odd(sms.ham), ...odd(sms.spam)], 3);
tally([...calm, ...risky.map((r) => r.text), ...asks.map((a) => a.text), ...[...friends, ...danger].flat().map((t) => t.text)], 25);
const SIZE = Number(process.env.VOCAB ?? 3600);
const words = [...count].map(([w, n]) => ({ n, p: [`_${w[0]}`, ...w.slice(1)] }));
const list = new Set<string>([...'abcdefghijklmnopqrstuvwxyz'].flatMap((c) => [c, `_${c}`]));
const merges: string[] = [];
while (!earlier && MARKS.length + list.size < SIZE) {
  const pairs = new Map<string, number>();
  for (const { n, p } of words) for (let i = 0; i < p.length - 1; i++) { const k = `${p[i]} ${p[i + 1]}`; pairs.set(k, (pairs.get(k) ?? 0) + n); }
  let best = '', top = 0;
  for (const [k, n] of pairs) if (n > top || (n === top && k < best)) [best, top] = [k, n];
  if (!best) break;
  merges.push(best);
  const [a, b] = best.split(' ');
  list.add(a + b);
  for (const w of words) for (let i = 0; i < w.p.length - 1; i++) if (w.p[i] === a && w.p[i + 1] === b) w.p.splice(i, 2, a + b);
}
const kept = earlier ? (JSON.parse(readFileSync(earlier, 'utf8')) as { pieces: string[]; merges: string[] }) : null;
const [all, joins] = kept ? [kept.pieces, kept.merges] : [[...MARKS, ...list], merges];
const v = vocabulary(all, joins);
const ids = (t: string) => encode(masked(t), v);
const plain = (t: string) => encode(t, v);
writeFileSync(out, JSON.stringify({
  pieces: all, merges: joins, topics,
  posts: posts.map(ids), asks: asks.map((a) => ({ ids: ids(a.text), topic: topics.indexOf(a.about) })),
  sos: ['help me please', 'k garne hola', 'what should i do', 'k garu', 'please help', 'aba k garne'].map(ids),
  en: en.map(plain), ne: ne.map(plain), ham: odd(sms.ham).map(ids), spam: odd(sms.spam).map(ids),
  calm: calm.map(ids), risky: risky.map((r) => ({ ids: ids(r.text), signs: r.signs })),
  friends: friends.map((t) => t.map((x) => ({ me: x.me, ids: ids(x.text) }))),
  danger: danger.map((t) => t.map((x) => ({ me: x.me, ids: ids(x.text) }))),
}));
console.log({ pieces: all.length, merges: joins.length, en: en.length, ne: ne.length, posts: posts.length, asks: asks.length, topics: topics.length, calm: calm.length, risky: risky.length, friends: friends.length, danger: danger.length });
if (!existsSync(out)) process.exit(1);
