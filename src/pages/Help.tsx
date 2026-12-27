import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { digits, useApp } from '../app';
import { ContactRows, CopyButton } from '../components/Bits';
import { CYBER_EMAIL, CYBER_REPORT_URL, TAKE_IT_DOWN_URL } from '../content/contacts';
import { compose, type What, type Who } from '../content/words';

function OutLink({ href, children }: { href: string; children: string }) {
  const { t } = useApp();
  return (
    <a href={href} target="_blank" rel="noreferrer" className="btn btn-line">
      {children} <ExternalLink size={17} aria-hidden="true" /><span className="sr-only">({t.help.newTab})</span>
    </a>
  );
}

function Words() {
  const { t, lang } = useApp();
  const h = t.help;
  const [who, setWho] = useState<Who>('parent');
  const [what, setWhat] = useState<What>('uncomfortable');
  const [text, setText] = useState(() => compose('parent', 'uncomfortable', lang));
  useEffect(() => setText(compose(who, what, lang)), [who, what, lang]);
  return (
    <div className="grid gap-8 border border-line bg-white p-5 sm:p-8 lg:grid-cols-2 lg:gap-14 lg:p-10">
      <div className="flex flex-col gap-7">
        <div>
          <label htmlFor="who" className="label mb-2">{h.makerWho}</label>
          <select id="who" className="field min-h-12" value={who} onChange={(e) => setWho(e.target.value as Who)}>
            {(Object.keys(h.who) as Who[]).map((k) => <option key={k} value={k}>{h.who[k]}</option>)}
          </select>
        </div>
        <fieldset>
          <legend className="label mb-2">{h.makerWhat}</legend>
          {(Object.keys(h.what) as What[]).map((k) => (
            <label key={k} className="option !gap-y-0 !py-3">
              <input type="radio" name="what" checked={what === k} onChange={() => setWhat(k)} />
              <span>{h.what[k]}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <div className="flex flex-col">
        <label htmlFor="words" className="label mb-2">{h.makerResult}</label>
        <textarea id="words" className="field min-h-[190px] flex-1 text-lg" value={text} onChange={(e) => setText(e.target.value)} />
        <p className="hint mt-2 mb-4">{h.makerNote}</p>
        <CopyButton text={text} label={h.makerCopy} />
      </div>
    </div>
  );
}

export function Help({ toWords }: { toWords: boolean }) {
  const { t, lang } = useApp();
  const h = t.help;
  const words = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!toWords) return;
    words.current?.scrollIntoView();
    words.current?.focus({ preventScroll: true });
  }, [toWords]);

  return (
    <>
      <div className="border-b border-line bg-white">
        <div className="wrap grid gap-10 py-12 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1fr)] lg:gap-20 lg:py-20">
          <div>
            <h1 tabIndex={-1} className="text-page">{h.title}</h1>
            <p className="lead mt-4">{h.intro}</p>
            <p className="mt-8 text-sm text-quiet">{h.checked} {h.offline}</p>
          </div>
          <ContactRows sources />
        </div>
      </div>

      <section className="band">
        <div className="wrap grid gap-10 lg:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1fr)] lg:gap-20">
          <h2 className="lg:col-start-1">{h.threatTitle}</h2>
            <div className="self-start border-l-[3px] border-teal max-lg:order-last lg:col-start-1 pl-5 sm:pl-6">
              <h3>{h.photoTitle}</h3>
              <p className="mt-2 mb-5 max-w-[56ch]">{h.photoBody}</p>
              <OutLink href={TAKE_IT_DOWN_URL}>{h.photoLink}</OutLink>
            </div>
          <ol className="rows lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {h.threat.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[34px_minmax(0,1fr)] py-5">
                <span className="font-head text-h3 font-bold text-teal">{digits(i + 1, lang)}</span>
                <div><h3>{s.title}</h3><p className="mt-1">{s.body}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band bg-mist">
        <div className="wrap">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1fr)] lg:gap-20">
            <div>
              <h2>{h.adultTitle}</h2>
              <p className="lead mt-4">{h.adultBody}</p>
            </div>
            <ul className="rows [&>*]:border-[#c4cbc9]!">
              {h.adultTips.map((x) => <li key={x} className="py-4">{x}</li>)}
            </ul>
          </div>
          <h3 ref={words} tabIndex={-1} className="mt-14 mb-5 text-[1.5rem] outline-none">{h.makerTitle}</h3>
          <Words />
        </div>
      </section>

      <section className="band">
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1fr)] lg:gap-20">
          <div>
            <h2>{h.reportTitle}</h2>
            <p className="lead mt-4">{h.reportIntro}</p>
            <p className="mt-5 mb-7 font-medium text-navy">{h.reportSoon}</p>
            <OutLink href={CYBER_REPORT_URL}>{h.reportLink}</OutLink>
          </div>
          <ol className="rows">
            {h.report.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[34px_minmax(0,1fr)] py-5">
                <span className="font-head text-h3 font-bold text-teal">{digits(i + 1, lang)}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p className="mt-1">
                    {s.body}
                    {i === h.report.length - 1 && <> <a href={`mailto:${CYBER_EMAIL}`} className="link [overflow-wrap:anywhere]">{CYBER_EMAIL}</a></>}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
