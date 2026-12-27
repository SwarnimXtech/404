// Prints how the on-device check does on chats it was not built around.
import { HELD_OUT } from '../tests/heldout';
import { detect, mentionsSelfHarm } from '../src/engine/detect';
import { finalText, prepare } from '../src/engine/mask';
import { score } from '../src/engine/score';
let right = 0;
for (const c of HELD_OUT) {
  const t = finalText(prepare(c.chat));
  const f = detect(t);
  const { level } = score(f, mentionsSelfHarm(t));
  const ok = level === c.level && c.expect.every((s) => f.some((x) => x.sign === s));
  if (ok) right++;
  console.log(ok ? 'ok  ' : 'MISS', c.id, c.title, '| expected', c.level, c.expect.join(',') || '-', '| got', level, f.map((x) => x.sign).join(',') || '-');
}
console.log(`${right} of ${HELD_OUT.length}`);
