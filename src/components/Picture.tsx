import { useApp } from '../app';
import { PATTERN } from '../content/family';
import { SIGNS } from '../content/signs';
import { signsIn } from '../engine/detect';
import { Avatar } from './Avatar';

const LINES: { text: string; me?: true }[] = [
  { text: 'timi aru vanda mature chau' },
  { text: 'haha thank you', me: true },
  { text: 'hamro kura kasailai nabhana hai' },
  { text: 'euta private photo pathau na' },
];

/** A made-up chat, marked by the real check. */
export function Picture() {
  const { say, t } = useApp();
  return (
    <figure className="hidden justify-self-end lg:block">
      <div className="w-[370px] overflow-hidden rounded-[32px] border border-line bg-paper shadow-[0_24px_60px_-28px_rgb(23_43_58/0.45)]">
        <div className="flex items-center gap-3 border-b border-line bg-white px-5 py-4"><Avatar name="Rohan" size={40} /><p className="font-head text-lg font-bold text-navy">Rohan</p></div>
        <div className="flex flex-col gap-3 px-5 py-6" lang="ne-Latn">
          {LINES.map((m) => {
            const signs = m.me ? [] : signsIn(m.text).map((s) => s.sign);
            const red = signs.includes('sexual');
            return (
              <div key={m.text}>
                <p className={`bubble ${m.me ? 'bubble-me' : ''} ${signs.length ? (red ? 'bubble-red' : 'bubble-flag') : ''}`}>{m.text}</p>
                {signs.length > 0 && <p lang="en" className={`mt-1 pl-3 text-xs font-semibold ${red ? 'text-red-dark' : 'text-teal-dark'}`}>{signs.map((s) => say(SIGNS[s].name)).join(', ')}</p>}
              </div>
            );
          })}
        </div>
        <div className="border-t border-line bg-teal-wash px-5 py-4"><p className="font-head text-lg font-bold text-navy">{say(PATTERN.risk.strong.name)}</p></div>
      </div>
      <figcaption className="who mt-4 text-center">{t.home.demo.caption}</figcaption>
    </figure>
  );
}
