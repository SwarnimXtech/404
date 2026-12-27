import { useMemo } from 'react';
import { digits, useApp } from '../app';
import { day, ToolHead } from '../components/Page';
import { Paper, PaperActions } from '../components/Paper';
import { CONTACTS } from '../content/contacts';
import { LEVELS, SIGNS } from '../content/signs';
import { REPORT as T, REPORT_PAGE as P } from '../content/toolkit';
import { compose, type What } from '../content/words';
import type { Block } from '../engine/paper';
import type { Lang, Text } from '../engine/types';
import { useDraft } from '../session';
import type { Reading } from '../app';

interface Options {
  words: string;
  signs: boolean;
  lines: boolean;
  wants: number[];
}

function build(reading: Reading | null, o: Options, lang: Lang): Block[] {
  const s = (x: Text) => x[lang];
  const list = (items: Text[]): Block => ({ t: 'list', items: items.map(s) });
  const out: Block[] = [{ t: 'h1', text: s(P.title) }, { t: 'small', text: s(P.made).replace('{date}', day(Date.now(), lang)) }];
  if (o.words.trim()) out.push({ t: 'p', text: o.words.trim() });
  if (o.wants.length) out.push({ t: 'h2', text: s(T.want) }, list(o.wants.map((i) => T.wants[i])));
  if (reading && o.signs && (reading.findings.length || reading.other.length || reading.about)) {
    out.push({ t: 'h2', text: s(P.signs) }, { t: 'pairs', rows: [[s(P.level), LEVELS[reading.level].name[lang]]] });
    for (const f of reading.findings) out.push({ t: 'p', text: `${SIGNS[f.sign].name[lang]}: ${SIGNS[f.sign].what[lang]}` });
    for (const x of reading.other) out.push({ t: 'p', text: `${x.name[lang]}: ${x.why[lang]}` });
    if (reading.about) out.push({ t: 'h2', text: s(P.summary) }, { t: 'p', text: reading.about[lang] });
  }
  if (reading && o.lines) {
    const quotes = [...new Set([...reading.findings.flatMap((f) => f.quotes), ...reading.other.map((x) => x.quote)])];
    if (quotes.length) out.push({ t: 'h2', text: s(P.lines) }, ...quotes.map((text): Block => ({ t: 'quote', text })));
  }
  out.push(
    { t: 'page' },
    { t: 'h1', text: s(P.helpTitle) },
    { t: 'p', text: s(P.helpLead) },
    { t: 'h2', text: s(P.doTitle) },
    { t: 'list', items: P.do.map(s), ordered: true },
    { t: 'h2', text: s(P.dontTitle) },
    list(P.dont),
    { t: 'h2', text: s(P.who) },
    { t: 'pairs', rows: CONTACTS.map((c) => [digits(c.number, lang), s(c.name)]) },
    { t: 'small', text: s(P.limits) },
  );
  return out;
}

const guess = (r: Reading | null): What => {
  const has = (...ids: string[]) => r?.findings.some((f) => ids.includes(f.sign));
  return has('threat') ? 'threat' : has('sexual') ? 'photo' : has('money_codes') ? 'money' : has('humiliation') ? 'bullying' : 'uncomfortable';
};

export function Report() {
  const { say, lang, reading } = useApp();
  const [to, setTo] = useDraft<Lang>('report-lang', lang);
  const [words, setWords] = useDraft<string | null>('report-words', null);
  const [signs, setSigns] = useDraft('report-signs', true);
  const [lines, setLines] = useDraft('report-lines', false);
  const [wants, setWants] = useDraft<number[]>('report-wants', [0, 1, 3]);
  const text = words ?? compose('parent', guess(reading), to);
  const blocks = useMemo(() => build(reading, { words: text, signs, lines, wants }, to), [reading, text, signs, lines, wants, to]);

  return (
    <div className="wrap pt-6 pb-20 lg:pt-10 lg:pb-28">
      <ToolHead title={say(T.title)} intro={say(T.intro)} />
      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <div className="flex flex-col gap-8">
          <p className="border-l-[3px] border-teal pl-4 text-sm">
            {reading ? say(T.from) : <>{say(T.noReading)} <a href="#check" className="link">{say(T.noReadingLink)}</a>.</>}
          </p>
          <fieldset>
            <legend className="label">{say(T.lang)}</legend>
            <p className="hint mb-2.5">{say(T.langHint)}</p>
            <div className="choices">
              {(['ne', 'en'] as Lang[]).map((l) => <label key={l} lang={l}><input type="radio" name="report-lang" checked={to === l} onChange={() => setTo(l)} />{l === 'ne' ? 'नेपाली' : 'English'}</label>)}
            </div>
          </fieldset>
          <div>
            <label htmlFor="report-words" className="label mb-2">{say(T.words)}</label>
            <textarea id="report-words" lang={to} className="field min-h-[170px]" value={text} onChange={(e) => setWords(e.target.value)} />
          </div>
          <fieldset>
            <legend className="label mb-2">{say(T.want)}</legend>
            <div className="rows">
              {T.wants.map((w, i) => (
                <label key={i} className="flex min-h-12 items-center gap-4 py-2.5">
                  <input type="checkbox" className="size-5 flex-none accent-teal" checked={wants.includes(i)} onChange={() => setWants(wants.includes(i) ? wants.filter((x) => x !== i) : [...wants, i].sort())} />
                  <span>{say(w)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {reading && (
            <fieldset>
              <legend className="label mb-2">{say(T.show)}</legend>
              <div className="rows">
                <label className="flex min-h-14 items-center justify-between gap-4 py-3"><span>{say(T.signs)}</span><input type="checkbox" className="switch" checked={signs} onChange={(e) => setSigns(e.target.checked)} /></label>
                <label className="flex min-h-14 items-center justify-between gap-4 py-3"><span>{say(T.lines)}<span className="hint block">{say(T.linesHint)}</span></span><input type="checkbox" className="switch" checked={lines} onChange={(e) => setLines(e.target.checked)} /></label>
              </div>
            </fieldset>
          )}
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="mb-3 text-h3">{say(T.preview)}</h2>
          <Paper blocks={blocks} lang={to} label={say(T.preview)} />
          <div className="mt-5"><PaperActions blocks={blocks} footer={P.footer[to]} filename="report.pdf" /></div>
          <p className="mt-5 text-sm font-medium text-navy">{say(T.safe)}</p>
        </div>
      </div>
    </div>
  );
}
