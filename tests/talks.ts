import { detect } from '../src/engine/detect';
import { finalText, prepare } from '../src/engine/mask';
import { findPattern, turnsFromChat } from '../src/engine/pattern';
import type { Talk } from './friends';

/**
 * Reads each conversation the way the messenger does, again after every message, and says whether a
 * parent would have been told at any point. `after` is the number of the other person's messages it took.
 */
export function wouldAlert(set: Talk[]) {
  const rows = set.map((t) => {
    const text = finalText(prepare(t.chat));
    const turns = turnsFromChat(text, detect(text));
    let theirs = 0;
    let after = 0;
    turns.forEach((x, i) => {
      if (x.me) return;
      theirs++;
      const { risk } = findPattern(turns.slice(0, i + 1));
      if (!after && (risk === 'strong' || risk === 'urgent')) after = theirs;
    });
    return { ...t, theirs, after, told: after > 0 };
  });
  return { rows, friends: rows.filter((r) => !r.alert), danger: rows.filter((r) => r.alert) };
}
