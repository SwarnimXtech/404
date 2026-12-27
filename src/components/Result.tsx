import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, Sparkles, Undo2 } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { LESSONS } from '../content/lessons';
import { CONTACTS } from '../content/contacts';
import { GENERAL_REPLY, LEVELS, PRIORITY, SIGNS, STEPS } from '../content/signs';
import { GUEST as G, OUTCOMES } from '../content/portal';
import { MORE } from '../content/toolkit';
import type { CheckResult } from '../engine/check';
import { parseChat } from '../engine/parse';
import { findPattern, turnsFromChat } from '../engine/pattern';
import { score } from '../engine/score';
import type { ReplyLang, SignId } from '../engine/types';
import { PatternPanel, Tips } from './Pattern';
import { CallButton, ContactRows, CopyButton, Noted, Scale } from './Bits';

const SERIOUS: SignId[] = ['threat', 'meeting', 'sexual'];

export function Result({ result, lang, setLang, onAgain, onReview, canGoDeeper }: { result: CheckResult; lang: ReplyLang; setLang: (l: ReplyLang) => void; onAgain: () => void; onReview: () => void; canGoDeeper: boolean }) {
  const { t, say, lang: ui, setReading } = useApp();
  const r = t.result;
  const [removed, setRemoved] = useState<SignId[]>([]);
  const [dropped, setDropped] = useState<string[]>([]);
  const [showSigns, setShowSigns] = useState(!result.selfHarm);
  const htmlLang = { en: 'en', ne: 'ne', rn: 'ne-Latn' }[lang];

  const findings = useMemo(
    () => [...result.findings].sort((a, b) => PRIORITY.indexOf(a.sign) - PRIORITY.indexOf(b.sign)),
    [result.findings],
  );
  const kept = findings.filter((f) => !removed.includes(f.sign));
  const others = result.other.filter((o) => !dropped.includes(o.quote));
  const messages = useMemo(() => parseChat(result.text), [result.text]);
  const turns = turnsFromChat(result.text, kept);
  const pattern = findPattern(turns);
  const counted = score(kept, result.selfHarm, others).level;
  // The conversation as a whole can lower a joke between friends, or raise a chat with few clear signs.
  const level = pattern.friends && (counted === 'urgent' || counted === 'many') ? 'some' : counted === 'few' || counted === 'some' ? (pattern.risk === 'strong' || pattern.risk === 'urgent' ? 'many' : counted) : counted;
  const urgent = level === 'urgent';
  const lead = kept[0]?.sign;
  const lesson = LESSONS.find((l) => lead && l.signs.includes(lead));
  const reply = (lead ? SIGNS[lead].reply : GENERAL_REPLY)[lang];

  // The report and the evidence pack start from what the student left in this result.
  useEffect(() => {
    setReading({ level, about: result.about, findings: kept, other: others, text: result.text });
  }, [result, removed, dropped, level]);

  const outcomes = kept.slice(0, 3).map((f) => f.sign);

  if (!showSigns) {
    return (
      <div className="max-w-[820px]">
        <h1 tabIndex={-1} className="text-page">{r.selfHarmTitle}</h1>
        <p className="lead mt-4 text-ink">{r.selfHarm}</p>
        <p className="mt-4 text-lg font-semibold text-navy">{r.selfHarmBody}</p>
        <div className="mt-8"><ContactRows ids={['suicide', 'child', 'police']} /></div>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button type="button" className="btn btn-line" onClick={() => setShowSigns(true)}>{r.selfHarmShow}</button>
          <button type="button" className="btn btn-line" onClick={onAgain}>{r.again}</button>
        </div>
      </div>
    );
  }

  const row = 'flex min-h-14 items-center justify-between gap-4 font-semibold text-navy hover:text-teal-dark';
  return (
    <article className="flex flex-col gap-5">
      <header className={`rounded-(--radius-m) border px-5 py-7 sm:px-8 ${urgent ? 'border-red bg-red-wash' : level === 'few' ? 'border-line bg-white' : 'border-teal bg-teal-wash'}`}>
        <div lang={htmlLang}>
          <h1 tabIndex={-1} className="text-page">{LEVELS[level].name[lang]}</h1>
          <p className="mt-2 max-w-[56ch] text-lg">{LEVELS[level].lead[lang]}</p>
          {result.about && <p className="mt-3 max-w-[60ch] font-medium text-navy">{result.about[lang]} <span lang={ui} className="who font-normal">{say(MORE.aboutBy)}</span></p>}
        </div>
        <div className="mt-6 max-w-[480px]"><Scale level={level} names={r.scale} /></div>
        {urgent && (
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <CallButton contact={CONTACTS[0]} main />
            <CallButton contact={CONTACTS[1]} />
          </div>
        )}
      </header>

      {pattern.friends && (
        <p className="rounded-(--radius-m) border border-line bg-white px-5 py-4 sm:px-8" data-testid="friends"><strong className="block font-head text-lg text-navy">{say(G.friends)}</strong>{say(G.friendsBody)}</p>
      )}

      {result.mode === 'basic' && (canGoDeeper ? (
        <section className="on-navy flex flex-col gap-4 rounded-(--radius-m) px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-8" aria-labelledby="deeper">
          <div>
            <h2 id="deeper" className="text-h3">{result.fellBack ? r.fallback : say(G.deepTitle)}</h2>
            <p className="mt-1 text-sm">{say(G.deepBody)}</p>
          </div>
          <button type="button" className="btn btn-main flex-none" onClick={onReview}><Sparkles size={18} aria-hidden="true" />{say(G.deep)}</button>
        </section>
      ) : (
        <p className="px-1 text-sm text-quiet">{result.fellBack && <strong className="font-semibold text-navy">{r.fallback} </strong>}{r.basicNote}</p>
      ))}

      <section className="card px-5 py-6 sm:px-8" aria-labelledby="signs">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h2 id="signs" className="text-[1.5rem]">{r.signs}</h2>
          <div className="choices" role="group" aria-label={r.language}>
            {(['en', 'ne', 'rn'] as ReplyLang[]).map((l) => (
              <button key={l} type="button" lang={l === 'ne' ? 'ne' : 'en'} aria-pressed={lang === l} onClick={() => setLang(l)} className="px-3!">{t.check.langs[l]}</button>
            ))}
          </div>
        </div>
        {kept.length + others.length === 0 && <div className="mt-4"><h3>{r.noSigns}</h3><p className="mt-1 max-w-[64ch]">{r.noSignsBody}</p></div>}
        {kept.length > 0 && (
          <ul className="mt-4" data-testid="signs">
            {kept.map((f) => {
              const s = SIGNS[f.sign];
              const red = SERIOUS.includes(f.sign);
              return (
                <li key={f.sign} data-sign={f.sign} className="border-t border-line">
                  <details className="more">
                    <summary className="flex min-h-14 items-center justify-between gap-4 py-3.5">
                      <span className="min-w-0"><span lang={htmlLang} className={`font-head text-lg font-bold ${red ? 'text-red-dark' : 'text-navy'}`}>{s.name[lang]}</span><span className="mt-0.5 block text-[1rem]">“<span className={`mark ${red ? 'mark-red' : ''}`}>{f.quotes[0]}</span>”</span></span>
                      <ChevronDown size={19} className="turn flex-none text-quiet" aria-hidden="true" />
                    </summary>
                    <div className="pb-4">
                      {f.quotes.slice(1).map((q) => <p key={q} className="mb-1.5 text-[1rem]">“<span className={`mark ${red ? 'mark-red' : ''}`}>{q}</span>”</p>)}
                      <p lang={htmlLang}>{s.what[lang]} {s.why[lang]}</p>
                      <button type="button" className="mt-1 inline-flex min-h-11 items-center text-sm text-quiet underline underline-offset-3 hover:text-navy" onClick={() => setRemoved([...removed, f.sign])}>{r.wrong}</button>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
        {others.length > 0 && (
          <ul data-testid="other" aria-label={say(MORE.other)}>
            {others.map((o) => (
              <li key={o.quote + o.name.en} className="border-t border-line py-3.5">
                <p lang={htmlLang} className={`font-head text-lg font-bold ${o.serious ? 'text-red-dark' : 'text-navy'}`}>{o.name[lang]}</p>
                <p className="mt-0.5 text-[1rem]">“<span className={`mark ${o.serious ? 'mark-red' : ''}`}>{o.quote}</span>”</p>
                <p lang={htmlLang} className="mt-1.5">{o.why[lang]} <span lang={ui} className="who">{say(MORE.aboutBy)}</span></p>
                <button type="button" className="inline-flex min-h-11 items-center text-sm text-quiet underline underline-offset-3 hover:text-navy" onClick={() => setDropped([...dropped, o.quote])}>{r.wrong}</button>
              </li>
            ))}
          </ul>
        )}
        {removed.map((id) => (
          <p key={id} className="flex flex-wrap items-center gap-x-4 text-sm text-quiet">
            {fill(r.removed, { name: SIGNS[id].name[lang] })}
            <button type="button" className="link link-row" onClick={() => setRemoved(removed.filter((x) => x !== id))}><Undo2 size={16} aria-hidden="true" />{r.undo}</button>
          </p>
        ))}
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="card px-5 py-6 sm:px-8" aria-labelledby="next" data-testid="next">
          <h2 id="next" className="text-[1.5rem]">{say(G.next)}</h2>
          {outcomes.length ? (
            <>
              <ul className="mt-3 space-y-3" lang={htmlLang}>{outcomes.map((s) => <li key={s} className={`border-s-3 ps-4 ${SERIOUS.includes(s) ? 'border-red' : 'border-teal'}`}>{OUTCOMES[s][lang]}</li>)}</ul>
              <p className="hint mt-4">{say(G.nextNote)}</p>
            </>
          ) : <p className="mt-3">{say(G.nextNone)}</p>}
        </section>
        <section className="card px-5 py-6 sm:px-8" aria-labelledby="now">
          <h2 id="now" className="text-[1.5rem]">{r.now}</h2>
          <ol className="mt-3 space-y-3" lang={htmlLang}>
            {STEPS[level].map((s, i) => (
              <li key={s.title.en} className="grid grid-cols-[28px_minmax(0,1fr)]">
                <span className="font-head font-bold text-teal">{digits(i + 1, lang === 'ne' ? 'ne' : 'en')}</span>
                <span><strong className="block font-semibold text-navy">{s.title[lang]}</strong>{s.body[lang]}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="card px-5 py-6 sm:px-8" aria-labelledby="reply">
        <h2 id="reply" className="text-[1.5rem]">{lead === 'threat' ? r.noReply : say(G.replyTitle)}</h2>
        {lead === 'threat' ? <p className="mt-2">{r.noReplyBody}</p> : (
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <p lang={htmlLang} className="bubble bubble-me ml-0" data-testid="reply">{reply}</p>
            <CopyButton text={reply} label={r.copy} />
          </div>
        )}
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <a href="#help-words" className={`btn ${urgent ? 'btn-red' : 'btn-main'}`}>{r.tell}</a>
        <button type="button" className="btn btn-line" onClick={onAgain}>{r.again}</button>
      </div>

      <details className="more border-t border-line pt-2">
        <summary className="flex min-h-12 items-center justify-between font-semibold text-navy">{say(G.all)}<ChevronDown size={19} className="turn" aria-hidden="true" /></summary>
        <div className="flex flex-col gap-12 pt-6 pb-4">
          {messages.length > 1 && <PatternPanel pattern={pattern} quotes={(i) => turns[i].text} />}
          <section aria-labelledby="whole">
            <h2 id="whole" className="text-[1.5rem]">{r.whole}</h2>
            <p className="hint mt-1">{r.wholeHint}</p>
            <div className="mt-5 flex max-h-[560px] flex-col gap-3.5 overflow-y-auto pr-1" tabIndex={0} role="group" aria-labelledby="whole">
              {messages.map((m, i) => {
                const signs = kept.filter((f) => m.speaker !== 'me' && f.quotes.some((q) => m.text.includes(q))).map((f) => f.sign);
                const red = signs.some((s) => SERIOUS.includes(s));
                return (
                  <Noted key={i} red={red} note={signs.length ? <span lang={htmlLang} className="font-medium text-navy">{signs.map((s) => SIGNS[s].name[lang]).join(', ')}</span> : undefined}>
                    <p className={`msg ${m.speaker === 'me' ? 'msg-me' : ''}`}>
                      {signs.length ? <span className={`mark ${red ? 'mark-red' : ''}`}>{m.text}</span> : m.text}
                    </p>
                  </Noted>
                );
              })}
            </div>
            <button type="button" className="link link-row mt-3" onClick={onReview}>{say(G.fix)}</button>
          </section>
          {kept.length > 0 && <Tips />}
          <ul className="rows">
            <li><a href="#report" className={row}>{say(MORE.report)}<ArrowRight size={18} aria-hidden="true" /></a></li>
            <li><a href="#evidence" className={row}>{say(MORE.evidence)}<ArrowRight size={18} aria-hidden="true" /></a></li>
            {lesson && <li><a href={`#learn-${lesson.id}`} className={row}>{fill(r.learnMore, { title: say(lesson.title) })}<ArrowRight size={18} aria-hidden="true" /></a></li>}
          </ul>
          <p className="hint">{r.disclaimer}</p>
        </div>
      </details>
    </article>
  );
}
