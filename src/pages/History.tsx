import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleAlert, FileText } from 'lucide-react';
import { digits, fill, go, useApp } from '../app';
import { Noted } from '../components/Bits';
import { day, ToolHead } from '../components/Page';
import { PatternPanel } from '../components/Pattern';
import { SAMPLE_HISTORY } from '../content/sample-history';
import { SIGNS } from '../content/signs';
import { HISTORY as T } from '../content/toolkit';
import { MAX_CHARS } from '../engine/check';
import { excerpt, HistoryError, readHistory, tell, type History } from '../engine/history';
import { isMe } from '../engine/parse';
import { ready, soon } from '../engine/lm';
import { findPattern, turnsFromHistory } from '../engine/pattern';
import type { SignId } from '../engine/types';
import { useDraft } from '../session';

const SERIOUS: SignId[] = ['threat', 'meeting', 'sexual'];
const DAY = 86_400_000;
const midnight = (at: number) => new Date(at).setHours(0, 0, 0, 0);

export function HistoryPage() {
  const { say, lang, incoming, setIncoming } = useApp();
  const [file, setFile] = useDraft<History | null>('history', null);
  const [me, setMe] = useDraft<string | null>('history-me', null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<HistoryError['kind'] | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const n = (x: number) => digits(x.toLocaleString('en-US'), lang);

  const open = async (blob: Blob | undefined) => {
    if (!blob) return;
    setBusy(true);
    setProblem(null);
    try {
      const h = await readHistory(blob);
      setFile(h);
      setMe(h.people.find(isMe) ?? null);
      requestAnimationFrame(() => top.current?.focus());
    } catch (e) {
      setProblem(e instanceof HistoryError ? e.kind : 'format');
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (incoming?.kind !== 'history') return;
    setIncoming(null);
    void open(incoming.file);
  }, [incoming]);

  const story = useMemo(() => (file && me ? tell(file, me) : null), [file, me]);

  const [model, setModel] = useState(ready);
  useEffect(() => void soon().then(() => setModel(ready())), []);
  const pattern = useMemo(() => (file && me ? findPattern(turnsFromHistory(file, me)) : null), [file, me, model]);

  return (
    <div className="wrap pt-6 pb-20 lg:pt-10 lg:pb-28">
      <ToolHead title={say(T.title)} intro={say(T.intro)} />

      {!file ? (
        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] lg:gap-20">
          <div>
            <div className="border border-dashed border-[#9aa6ab] bg-white p-7 text-center sm:p-10">
              <FileText size={30} strokeWidth={1.7} className="mx-auto text-teal" aria-hidden="true" />
              <label className={`btn btn-main mt-5 focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-teal ${busy ? 'opacity-60' : ''}`}>
                {busy ? say(T.reading) : say(T.choose)}
                <input type="file" disabled={busy} accept=".txt,.zip,.json,text/plain,application/zip,application/json" className="sr-only" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              <p className="hint mt-4">{say(T.types)}</p>
              <button type="button" className="link link-row mt-2 text-sm" onClick={() => void open(new Blob([SAMPLE_HISTORY]))}>{say(T.example)}</button>
            </div>
            {problem && <p role="alert" className="problem mt-4"><CircleAlert size={18} aria-hidden="true" />{say(T.errors[problem])}</p>}
          </div>
          <section>
            <h2 className="text-[1.5rem]">{say(T.how)}</h2>
            <dl className="rows mt-4">
              {T.ways.map((w) => (
                <div key={w.app} className="py-4">
                  <dt className="font-semibold text-navy">{w.app}</dt>
                  <dd className="mt-1 max-w-[64ch] text-sm">{say(w.steps)}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      ) : (
        <div ref={top} tabIndex={-1} className="mt-10 outline-none">
          <div className="border-y border-line bg-white px-5 py-6 max-md:-mx-5 md:border md:px-8">
            <p className="font-semibold text-navy">{fill(say(T.found), { n: n(file.entries.length), a: day(file.entries[0].at, lang), b: day(file.entries[file.entries.length - 1].at, lang) })}</p>
            {file.unsureDates && <p className="mt-1 text-sm">{say(T.dates)}</p>}
            <fieldset className="mt-5">
              <legend className="label mb-2">{say(T.who)}</legend>
              <div className="choices">
                {file.people.slice(0, 12).map((p) => (
                  <label key={p}><input type="radio" name="me" checked={me === p} onChange={() => setMe(p)} />{p}</label>
                ))}
              </div>
              <p className="hint mt-2">{say(T.whoHint)}</p>
            </fieldset>
            <button type="button" className="link link-row mt-2 text-sm" onClick={() => { setFile(null); setMe(null); }}>{say(T.another)}</button>
          </div>

          {pattern && file && <div className="mt-14"><PatternPanel pattern={pattern} quotes={(i) => file.entries[i].text} /></div>}

          {story && (
            <div className="mt-14 grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-20">
              <section aria-labelledby="story">
                <h2 id="story">{say(T.storyTitle)}</h2>
                {story.firsts.length === 0 ? (
                  <div className="mt-6 border-y border-line py-7">
                    <h3>{say(T.none)}</h3>
                    <p className="mt-1.5 max-w-[60ch]">{say(T.noneBody)}</p>
                  </div>
                ) : (
                  <>
                    <p className="lead mt-2">{say(T.storyBody)}</p>
                    <ol className="mt-8 flex flex-col gap-9" data-testid="story" style={{ '--split': 'minmax(0,1fr) minmax(0,1fr)' } as React.CSSProperties}>
                      {story.firsts.map((f) => {
                        const red = SERIOUS.includes(f.sign);
                        return (
                          <li key={f.sign} data-sign={f.sign}>
                            <p className="mb-2 text-sm">
                              <span className="font-semibold text-navy">{fill(say(T.start), { n: n(Math.round((midnight(f.at) - midnight(story.from)) / DAY) + 1) })}</span>
                              <span className="text-quiet">, {day(f.at, lang)}</span>
                            </p>
                            <Noted
                              red={red}
                              note={
                                <>
                                  <strong className={`font-semibold ${red ? 'text-red-dark' : 'text-navy'}`}>{SIGNS[f.sign].name[lang]}</strong>
                                  {f.times > 1 && <span className="block">{fill(say(T.times), { n: n(f.times) })}</span>}
                                </>
                              }
                            >
                              <p className="msg"><span className={`mark ${red ? 'mark-red' : ''}`}>{f.quote}</span></p>
                            </Noted>
                          </li>
                        );
                      })}
                    </ol>
                  </>
                )}
              </section>
              <aside className="lg:sticky lg:top-24 lg:self-start">
                <h2 className="text-h3">{say(T.facts)}</h2>
                <dl className="rows mt-3">
                  {(
                    [
                      [story.theirs ? `${n(Math.round((100 * story.night) / story.theirs))}%` : '', say(T.night)],
                      [`${n(Math.round((100 * story.theirs) / story.total))}%`, say(T.share)],
                      [story.firsts[0] ? n(Math.round((midnight(story.firsts[0].at) - midnight(story.from)) / DAY)) : '', say(T.gap)],
                    ] as const
                  ).filter(([v]) => v).map(([v, label]) => (
                    <div key={label} className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-3 py-3">
                      <dt className="font-head text-[1.375rem] font-bold text-navy">{v}</dt>
                      <dd className="text-sm">{label}</dd>
                    </div>
                  ))}
                </dl>
                <p className="hint mt-3">{say(T.factsNote)}</p>
                <button type="button" className="btn btn-main mt-7 w-full" onClick={() => { setIncoming({ kind: 'text', text: excerpt(file, me!, MAX_CHARS) }); go('check'); }}>{say(T.check)}</button>
                <p className="hint mt-3">{say(T.checkBody)}</p>
              </aside>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
