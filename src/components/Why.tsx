import { useState } from 'react';
import { useApp } from '../app';
import { SOURCES } from '../content/contacts';
import { LEVELS } from '../content/signs';
import { detect } from '../engine/detect';
import { finalText, prepare } from '../engine/mask';
import { score } from '../engine/score';
import { Scale } from './Bits';

const PATTERN = [
  { text: 'timi dherai mature chau', en: "You’re very mature" },
  { text: 'Telegram ma aau na', en: 'Come to Telegram' },
  { text: 'yo kura kasailai nabhana hai', en: "Don’t tell anyone about this" },
  { text: 'euta private photo pathau na', en: 'Send me one private photo' },
];

/** The reading changes as messages are added. Runs the same rules as the real check. */
export function Why() {
  const { t, lang } = useApp();
  const w = t.home.why;
  const [on, setOn] = useState([true, false, false, false]);
  const text = PATTERN.filter((_, i) => on[i]).map((p) => `X: ${p.text}`).join('\n');
  const { level } = score(detect(finalText(prepare(text))));
  const any = on.some(Boolean);
  return (
    <section className="band border-y border-line bg-white">
      <div className="wrap grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <h2>{w.title}</h2>
          <p className="lead mt-4">{w.body}</p>
          <dl className="mt-10 grid gap-8 sm:grid-cols-2 lg:mt-14">
            {[
              [w.statFigure, w.stat, w.source, SOURCES.worldVision],
              [w.stat2Figure, w.stat2, w.source2, SOURCES.nimjn],
            ].map(([figure, body, source, url]) => (
              <div key={figure} className="flex flex-col">
                <dt className="font-head text-[2.5rem] leading-none font-bold tracking-tight text-navy">{figure}</dt>
                <dd className="mt-3 text-sm">
                  {body}{' '}
                  <a href={url} target="_blank" rel="noreferrer" className="text-quiet underline underline-offset-3 hover:text-navy">{source}</a>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="self-start overflow-hidden rounded-(--radius-m) border border-line bg-paper">
          <ul>
            {PATTERN.map((p, i) => (
              <li key={p.text} className="border-b border-line">
                <label className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
                  <span>
                    <span lang="ne-Latn" className={`font-medium ${on[i] ? 'text-navy' : 'text-quiet'}`}>{p.text}</span>
                    {lang === 'en' && <span className="block text-sm text-quiet">{p.en}</span>}
                  </span>
                  <input type="checkbox" className="switch" checked={on[i]} aria-label={`${w.toggle}: ${p.text}`} onChange={() => setOn(on.map((v, j) => (j === i ? !v : v)))} />
                </label>
              </li>
            ))}
          </ul>
          <div className="px-4 py-6 sm:px-6" aria-live="polite">
            <p className="text-sm text-quiet">{w.reading}</p>
            <p className="mt-0.5 mb-4 font-head text-2xl font-bold tracking-tight text-navy">{any ? LEVELS[level].name[lang] : w.none}</p>
            <Scale level={any ? level : 'few'} names={t.result.scale} />
          </div>
        </div>
      </div>
    </section>
  );
}
