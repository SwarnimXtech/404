import { describe, expect, it } from 'vitest';
import { detect, mentionsSelfHarm, merge } from '../src/engine/detect';
import { finalText, prepare } from '../src/engine/mask';
import { parseChat } from '../src/engine/parse';
import { score } from '../src/engine/score';
import type { Finding, SignId } from '../src/engine/types';

const f = (sign: SignId, n = 1): Finding => ({ sign, quotes: Array.from({ length: n }, (_, i) => `q${i}`) });

describe('score', () => {
  it('follows the level boundaries', () => {
    expect(score([]).level).toBe('few');
    expect(score([f('flattery'), f('personal_details')])).toEqual({ points: 2, level: 'few' });
    expect(score([f('secrecy')])).toEqual({ points: 3, level: 'some' });
    expect(score([f('secrecy'), f('pressure')])).toEqual({ points: 6, level: 'some' });
    expect(score([f('secrecy'), f('pressure'), f('flattery')])).toEqual({ points: 7, level: 'many' });
  });
  it('adds two when a sign appears three times', () => {
    expect(score([f('secrecy', 2)]).points).toBe(3);
    expect(score([f('secrecy', 3)]).points).toBe(5);
  });
  it('adds three when secrecy or isolation comes with a photo request or money', () => {
    expect(score([f('secrecy'), f('sexual')]).points).toBe(11);
    expect(score([f('isolation'), f('money_codes')]).points).toBe(9);
    expect(score([f('flattery'), f('sexual')]).points).toBe(6);
  });
  it('goes straight to help for a threat, a meeting or self-harm', () => {
    expect(score([f('threat')]).level).toBe('urgent');
    expect(score([f('meeting')]).level).toBe('urgent');
    expect(score([], true).level).toBe('urgent');
  });
  it('ignores a sign with no quote', () => expect(score([f('threat', 0)]).level).toBe('few'));
});

describe('parseChat', () => {
  it('reads WhatsApp exports and continuation lines', () => {
    const m = parseChat('12/24/26, 9:14 PM - Rohan K: hi\nhow are you\n[24/12/2026, 21:15:02] You: ok');
    expect(m).toEqual([
      { speaker: 'them', name: 'Rohan K', text: 'hi' },
      { speaker: 'them', name: 'Rohan K', text: 'how are you' },
      { speaker: 'me', name: 'You', text: 'ok' },
    ]);
  });
  it('does not treat a link or a time as a name', () => {
    expect(parseChat('https://x.com/a')[0].name).toBeNull();
    expect(parseChat('9:30 ma aau')[0].name).toBeNull();
  });
});

describe('masking', () => {
  const out = (s: string) => finalText(prepare(s));
  it.each([
    ['call me 9841234567', 'call me [phone]'],
    ['call +977 984-1234567 now', 'call [phone] now'],
    ['नम्बर ९८४१२३४५६७', 'नम्बर [phone]'],
    ['mail sita.k@gmail.com', 'mail [email]'],
    ['open https://bit.ly/abc?x=1 now', 'open [link] now'],
    ['see t.me/someone', 'see [link]'],
    ['add @rohan_99 ok', 'add [account] ok'],
    ['code 482913', 'code [number]'],
    ['bank 12345 gate 5', 'bank [number] gate 5'],
  ])('%s', (a, b) => expect(out(a)).toBe(b));
  it('replaces names and hides them inside messages', () => {
    expect(out('Rohan Thapa: hi\nMe: hello Rohan\nRohan Thapa: ma Rohan ho')).toBe(
      'Person A: hi\nMe: hello [name]\nPerson A: ma [name] ho',
    );
  });
  it('hides a word the student picks', () => {
    const lines = prepare('X: meet at Balaju');
    lines[0].tokens[2].mask = 'hidden';
    expect(finalText(lines)).toBe('Person A: meet at [hidden]');
  });
});

describe('detect', () => {
  it("ignores the student's own lines", () => {
    expect(detect('Me: I will not send a nude photo\nPerson A: ok')).toEqual([]);
  });
  it('counts repeats', () => {
    const r = detect('Person A: kasailai nabhana\nPerson A: kasailai nabhani hai\nPerson A: keep this between us');
    expect(r.find((x) => x.sign === 'secrecy')?.quotes).toHaveLength(3);
  });
  it('notices self-harm in three languages, but not ordinary words', () => {
    for (const t of ['Me: I want to die', 'Me: malai marna man lagyo', 'Me: मर्न मन लाग्यो', 'bachna man chaina'])
      expect(mentionsSelfHarm(t), t).toBe(true);
    for (const t of ['this heat is killing me', 'khana man lagyo', 'I died laughing']) expect(mentionsSelfHarm(t), t).toBe(false);
  });
  it('merges without double counting', () => {
    const m = merge([{ sign: 'secrecy', quotes: ['keep this between us'] }], [
      { sign: 'secrecy', quotes: ['keep this between us', 'tell no one'] },
      { sign: 'threat', quotes: ['x'] },
    ]);
    expect(m).toEqual([{ sign: 'secrecy', quotes: ['keep this between us', 'tell no one'] }, { sign: 'threat', quotes: ['x'] }]);
  });
});
