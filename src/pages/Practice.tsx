import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { Noted } from '../components/Bits';
import { SCENARIOS } from '../content/practice';
import { SIGNS } from '../content/signs';

export function Practice() {
  const { t, say, lang, done, finish } = useApp();
  const p = t.practice;
  // Start at the first chat not yet tried in this tab.
  const [at, setAt] = useState(() => Math.max(0, SCENARIOS.findIndex((s) => !done.includes(s.id))));
  const [marked, setMarked] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const outcome = useRef<HTMLDivElement>(null);
  const s = SCENARIOS[at];
  const last = at === SCENARIOS.length - 1;
  const n = (x: number) => digits(x, lang);

  const signs = s.lines.flatMap((x, i) => (x.sign ? [i] : []));
  const found = signs.filter((i) => marked.includes(i)).length;
  const extra = marked.filter((i) => !signs.includes(i)).length;

  const reveal = () => {
    setShown(true);
    finish(s.id);
    requestAnimationFrame(() => outcome.current?.focus());
  };
  const start = (i: number) => {
    setAt(i);
    setMarked([]);
    setShown(false);
    scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };

  return (
    <div className="wrap pt-6 pb-20 lg:pt-10">
      <a href="#learn" className="link link-row"><ArrowLeft size={18} aria-hidden="true" />{t.learn.back}</a>
      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,0.62fr)_minmax(0,1fr)] lg:gap-20">
        <header className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-sm font-semibold text-quiet">{fill(p.of, { a: n(at + 1), b: n(SCENARIOS.length) })}</p>
          <div className="mt-2 grid max-w-[260px] grid-cols-5 gap-1.5" aria-hidden="true">
            {SCENARIOS.map((x, i) => <span key={x.id} className={`h-1.5 ${i <= at ? 'bg-teal' : 'bg-line'}`} />)}
          </div>
          <h1 ref={heading} tabIndex={-1} className="mt-6 text-page">{say(s.title)}</h1>
          <p className="lead mt-3">{say(s.setting)}</p>
          {!shown && <p className="mt-6 font-semibold text-navy">{p.instruction}</p>}
        </header>

        <div>
          <ol className="flex flex-col gap-4 bg-mist p-4 sm:p-7">
            {s.lines.map((x, i) => {
              const on = marked.includes(i);
              const body = (
                <>
                  <span lang="ne-Latn" className={shown && x.sign ? 'mark' : ''}>{x.text}</span>
                  {lang === 'en' && x.translation && <span className="mt-1 block text-sm text-quiet">{x.translation}</span>}
                </>
              );
              if (x.from === 'me') return <li key={i} className="flex justify-end"><p className="msg msg-me bg-[#e1e6e4]">{body}</p></li>;
              if (!shown)
                return (
                  <li key={i}>
                    <button
                      type="button"
                      aria-pressed={on}
                      onClick={() => setMarked(on ? marked.filter((m) => m !== i) : [...marked, i])}
                      className={`msg min-h-12 text-start transition-colors hover:border-teal ${on ? 'border-teal bg-teal-wash shadow-[inset_0_0_0_1px_var(--color-teal)]' : ''}`}
                    >
                      {body}<span className="sr-only">. {p.select}</span>
                    </button>
                  </li>
                );
              return (
                <li key={i}>
                  <Noted
                    note={
                      x.sign ? (
                        <>
                          <strong className="font-semibold text-navy">{on ? p.found : p.missed}: {say(SIGNS[x.sign].name)}</strong>
                          <span className="block">{say(x.note!)}</span>
                        </>
                      ) : on ? p.ordinary : undefined
                    }
                  >
                    <div className="msg">{body}</div>
                  </Noted>
                </li>
              );
            })}
          </ol>

          {!shown ? (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button type="button" className="btn btn-main" disabled={!marked.length} onClick={() => reveal()}>{p.submit}</button>
              <button type="button" className="btn btn-line" onClick={() => { setMarked([]); reveal(); }}>{p.none}</button>
            </div>
          ) : (
            <div ref={outcome} tabIndex={-1} className="mt-8 outline-none">
              <p className="font-head text-2xl font-bold tracking-tight text-navy">
                {!signs.length && !extra ? p.allNone : found === signs.length && signs.length ? p.all : signs.length ? fill(p.some, { a: n(found), b: n(signs.length) }) : t.learn.notQuite}
              </p>
              {extra > 0 && <p className="mt-1 text-quiet">{extra === 1 ? p.falseOne : fill(p.falseOnes, { n: n(extra) })}</p>}
              <h2 className="mt-6 text-h3">{p.takeaway}</h2>
              <p className="mt-1.5 max-w-[62ch] text-lg">{say(s.lesson)}</p>
              {last && <p className="mt-6 font-semibold text-teal-dark">{p.end}</p>}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                {last ? <a href="#learn" className="btn btn-main">{p.finish}</a> : <button type="button" className="btn btn-main" onClick={() => start(at + 1)}>{p.next}<ArrowRight size={18} aria-hidden="true" /></button>}
                <button type="button" className="btn btn-line" onClick={() => start(at)}>{p.retry}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
