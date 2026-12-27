import { describe, expect, it } from 'vitest';
import { detect, signsIn } from '../src/engine/detect';
import { findPattern, refuses, turnsFromChat, type Turn } from '../src/engine/pattern';
import { CHATS, MORE_CHATS } from './chats';
import { HELD_OUT } from './heldout';

const talk = (...lines: string[]): Turn[] =>
  lines.map((l) => ({ me: l.startsWith('Me: '), text: l.replace('Me: ', ''), signs: l.startsWith('Me: ') ? [] : signsIn(l).map((s) => s.sign) }));
const kinds = (t: Turn[]) => findPattern(t).seen.map((s) => s.behaviour);

describe('grooming risk indicator', () => {
  it('never calls one worrying phrase a strong pattern', () => {
    for (const l of ['yo kura kasailai nabhana hai', 'euta private photo pathau na', 'timi aru vanda mature chau', 'timro mummy le timilai bujhdaina']) {
      expect(['none', 'watch'], l).toContain(findPattern(talk(l)).risk);
    }
  });
  it('counts secrecy only when it is asked for again', () => {
    expect(kinds(talk('kasailai nabhana hai'))).not.toContain('secrecy');
    expect(findPattern(talk('kasailai nabhana hai', 'Me: ok', "don't tell anyone")).seen).toEqual([{ behaviour: 'secrecy', turns: [0, 2] }]);
  });
  it('sees someone go on after a no', () => {
    const t = talk('euta private photo pathau na', 'Me: mildaina', 'just one photo without clothes');
    expect(kinds(t)).toContain('after_no');
    expect(findPattern(t).risk).toBe('strong');
    expect(kinds(talk('euta private photo pathau na', 'Me: mildaina', 'ok sorry, homework garyau?'))).not.toContain('after_no');
  });
  it('sees trust, then secrets, then a demand, but only in that order', () => {
    const one = 'timi aru vanda mature chau', two = 'kasailai nabhana hai', three = 'euta private photo pathau na';
    expect(kinds(talk(one, two, three))).toContain('steps');
    expect(kinds(talk(three, two, one))).not.toContain('steps');
  });
  it('sees habits that need no particular words', () => {
    const start = Date.UTC(2026, 11, 20, 8);
    const many = Array.from({ length: 6 }, (_, i): Turn => ({ me: false, text: `hello ${i}`, signs: [], at: start + i * 60_000 }));
    expect(findPattern(many)).toMatchObject({ risk: 'none', seen: [{ behaviour: 'timing' }] });
    expect(findPattern(many.map((t) => ({ ...t, at: undefined }))).seen).toEqual([]);
    // 18:00 UTC is 23:45 in Nepal.
    const late = Array.from({ length: 10 }, (_, i): Turn => ({ me: i % 2 === 1, text: 'hi', signs: [], at: Date.UTC(2026, 11, 20 + i, 18) }));
    expect(findPattern(late).seen[0].behaviour).toBe('timing');
  });
  it('ignores the student and tells refusals from ordinary answers', () => {
    expect(findPattern(talk('Me: kasailai nabhana hai', 'Me: euta private photo pathau na')).risk).toBe('none');
    for (const x of ['no', 'malai man chaina', 'stop please', 'हुँदैन', 'म पठाउँदिनँ']) expect(refuses(x), x).toBe(true);
    for (const x of ['nothing much', 'huncha', 'ok', 'I know', 'notes pathau']) expect(refuses(x), x).toBe(false);
  });
  it('stays quiet on every harmless chat', () => {
    for (const c of [...CHATS, ...MORE_CHATS, ...HELD_OUT].filter((c) => c.title.includes('harmless'))) {
      expect(findPattern(turnsFromChat(c.chat, detect(c.chat))).risk, c.title).toBe('none');
    }
  });
  it('reads signs the AI found in wording the phrase list does not know', () => {
    const chat = 'A: this stays between us two\nMe: ok\nA: zzz unknown words';
    expect(findPattern(turnsFromChat(chat, [{ sign: 'secrecy', quotes: ['this stays between us two', 'zzz unknown words'] }])).seen[0].behaviour).toBe('secrecy');
  });
});
