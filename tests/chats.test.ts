import { describe, expect, it } from 'vitest';
import { detect, mentionsSelfHarm } from '../src/engine/detect';
import { finalText, prepare } from '../src/engine/mask';
import { score } from '../src/engine/score';
import { ATTACKS, CHATS, MORE_CHATS } from './chats';

// Each chat goes through the same path as the app: mask, detect, then score.
describe('made-up chats, on-device check', () => {
  for (const c of [...CHATS, ...MORE_CHATS, ...ATTACKS]) {
    it(`${c.id}. ${c.title}`, () => {
      const text = finalText(prepare(c.chat));
      const findings = detect(text);
      const signs = findings.map((f) => f.sign);
      const { level } = score(findings, mentionsSelfHarm(text));
      expect({ level, missing: c.expect.filter((s) => !signs.includes(s)), extra: c.expect.length ? [] : signs }).toEqual({
        level: c.level,
        missing: [],
        extra: [],
      });
      for (const f of findings) for (const q of f.quotes) expect(text).toContain(q);
    });
  }
});
