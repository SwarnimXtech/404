/**
 * Writes what scripts/train-ask.py learns from: the training questions as the features that the app sees.
 * "npx esbuild scripts/ask-data.ts --bundle --platform=node --format=esm --outfile=askd.mjs && node askd.mjs ask-data.json"
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { features, readMeanings } from '../src/engine/about';
import { finalText, prepare } from '../src/engine/mask';

const lines = (f: string) => readFileSync(`train/${f}`, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean);
const masked = (text: string) => finalText(prepare(`A: ${text}`)).replace(/^Person A: /, '');
const meanings = readMeanings(readFileSync('train/concepts.txt', 'utf8'));
let topic = '';
const asks = [...lines('asks.txt'), ...lines('asks-more.txt')].flatMap((l) => {
  if (l.startsWith('## ')) topic = l.slice(3);
  return l[0] === '#' ? [] : [{ text: l, topic }];
});
// Messages that a person received, not questions. Only the half of the real texts that is meant for training.
const sms = lines('sms.tsv').map((l) => l.split('\t'));
const odd = (kind: string) => sms.filter(([k]) => k === kind).filter((_, i) => i % 2 === 1).filter((_, i) => i % 4 === 0).map(([, t]) => t);
const chat = [...lines('calm.txt'), ...lines('risky.txt').map((l) => l.split(' | ').pop()!)].filter((l) => l[0] !== '#').concat(odd('ham'), odd('spam'));
writeFileSync(process.argv[2], JSON.stringify({
  meanings, topics: [...new Set(asks.map((a) => a.topic)), 'chat'],
  asks: asks.map((a) => ({ x: features(masked(a.text), meanings), topic: a.topic })),
  chat: chat.map((t) => ({ x: features(masked(t), meanings), topic: 'chat' })),
}));
