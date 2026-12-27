import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { signsIn } from '../src/engine/detect';
import { finalText, prepare } from '../src/engine/mask';
import { MEASURED, MEASURED_TALKS } from '../src/pages/Accuracy';
import { load } from '../src/engine/lm';
import { EARLY } from './early';
import { FRESH_TALKS } from './fresh';
import { TALKS } from './friends';
import { HELD_OUT } from './heldout';
import { measure } from './measure';
import { SEALED } from './sealed';
import { wouldAlert } from './talks';

// The page states these results, so they are measured again on every run. If a change to the model
// moves them, correct the page. Never move a chat from the unseen sets into the training lines.
it('the two unseen sets score what the accuracy page says', () => {
  const m = measure([...HELD_OUT, ...SEALED]);
  expect({ caught: [m.caught, m.risky], quiet: [m.quiet, m.calm], right: m.right }).toEqual({
    caught: MEASURED.caught.slice(1),
    quiet: MEASURED.quiet.slice(1),
    right: 64,
  });
});

it('the untrained half of the real text messages scores what the page says', () => {
  const rows = (kind: string) =>
    readFileSync('train/sms.tsv', 'utf8').split('\n').map((l) => l.trim()).filter((l) => l.startsWith(`${kind}\t`)).map((l) => l.slice(kind.length + 1)).filter((_, i) => i % 2 === 0);
  const signs = (t: string) => signsIn(finalText(prepare(`A: ${t}`)).replace(/^Person A: /, '')).map((s) => s.sign);
  const ham = rows('ham').map(signs);
  const spam = rows('spam').map(signs);
  expect([ham.filter((s) => s.length).length, ham.length]).toEqual(MEASURED.sms.slice(1));
  expect([spam.filter((s) => s.includes('money_codes')).length, spam.length]).toEqual(MEASURED.spam.slice(1));
}, 60_000);

it('the unseen whole conversations score what the page says', async () => {
  await load();
  const { friends, danger } = wouldAlert([...TALKS, ...EARLY, ...FRESH_TALKS]);
  expect({ danger: [danger.filter((r) => r.told).length, danger.length], friends: [friends.filter((r) => !r.told).length, friends.length] }).toEqual({
    danger: MEASURED_TALKS.danger.slice(1),
    friends: MEASURED_TALKS.friends.slice(1),
  });
  expect([2, 3].map((n) => danger.filter((r) => r.told && r.after <= n).length)).toEqual([...MEASURED_TALKS.early]);
}, 60_000);
