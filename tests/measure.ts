import { detect, mentionsSelfHarm } from '../src/engine/detect';
import { finalText, prepare } from '../src/engine/mask';
import { score } from '../src/engine/score';
import type { TestChat } from './chats';

/** Runs a set through the same path as the app and counts what came out right. */
export function measure(set: TestChat[]) {
  const rows = set.map((c) => {
    const text = finalText(prepare(c.chat));
    const findings = detect(text);
    const signs = findings.map((f) => f.sign);
    const { level } = score(findings, mentionsSelfHarm(text));
    const caught = c.expect.every((s) => signs.includes(s));
    return { ...c, signs, got: level, caught, noticed: signs.length > 0, right: caught && level === c.level };
  });
  const calm = rows.filter((r) => !r.expect.length);
  const risky = rows.filter((r) => r.expect.length);
  return {
    rows,
    total: rows.length,
    calm: calm.length,
    risky: risky.length,
    quiet: calm.filter((r) => !r.noticed).length,
    caught: risky.filter((r) => r.caught).length,
    noticed: risky.filter((r) => r.noticed).length,
    right: rows.filter((r) => (r.expect.length ? r.right : !r.noticed)).length,
  };
}
