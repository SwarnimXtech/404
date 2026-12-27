import { useMemo, useState } from 'react';
import { CircleAlert, ExternalLink, ImagePlus, X } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { day, ToolHead } from '../components/Page';
import { Paper, PaperActions } from '../components/Paper';
import { CYBER_EMAIL, CYBER_REPORT_URL } from '../content/contacts';
import { EVIDENCE as T, EVIDENCE_PAGE as P, REPORT } from '../content/toolkit';
import { sha256 } from '../engine/files';
import type { Block } from '../engine/paper';
import { useDraft } from '../session';

type Field = keyof typeof T.fields;
interface Shot {
  name: string;
  at: number;
  hash: string;
  blob: Blob;
  url: string;
}
const MAX = 12;
const EMPTY: Record<Field, string> = { platform: '', name: '', link: '', phone: '', first: '', last: '', money: '' };

export function Evidence() {
  const { say, t, lang, reading } = useApp();
  const [fields, setFields] = useDraft('evidence', EMPTY);
  const [what, setWhat] = useDraft('evidence-what', '');
  const [typed, setTyped] = useDraft<string | null>('evidence-lines', null);
  const [shots, setShots] = useDraft<Shot[]>('evidence-shots', []);
  const [clean, setClean] = useDraft('evidence-clean', false);
  const [bad, setBad] = useState(false);
  const lines = typed ?? [...new Set(reading?.findings.flatMap((f) => f.quotes) ?? [])].join('\n');

  const add = async (files: FileList | null) => {
    setBad(false);
    const next: Shot[] = [];
    for (const f of [...(files ?? [])].slice(0, MAX - shots.length)) {
      try {
        (await createImageBitmap(f)).close();
        next.push({ name: f.name, at: f.lastModified, hash: await sha256(f), blob: f, url: URL.createObjectURL(f) });
      } catch {
        setBad(true);
      }
    }
    setShots((s) => [...s, ...next]);
  };
  const drop = (s: Shot) => {
    URL.revokeObjectURL(s.url);
    setShots(shots.filter((x) => x !== s));
  };

  const blocks = useMemo<Block[]>(() => {
    const picture = (s: Shot, i: number) => fill(say(P.picture), { n: digits(i + 1, lang), name: s.name, date: day(s.at, lang) });
    return [
      { t: 'h1', text: say(P.title) },
      { t: 'small', text: say(P.made).replace('{date}', day(Date.now(), lang)) },
      { t: 'h2', text: say(P.account) },
      { t: 'pairs', rows: (Object.keys(T.fields) as Field[]).map((k) => [say(T.fields[k]), fields[k].trim()]) },
      ...(what.trim() ? ([{ t: 'h2', text: say(P.what) }, { t: 'p', text: what.trim() }] as Block[]) : []),
      ...(lines.trim() ? ([{ t: 'h2', text: say(P.messages) }, ...lines.split('\n').filter((x) => x.trim()).map((text) => ({ t: 'quote', text: text.trim() }))] as Block[]) : []),
      { t: 'h2', text: say(P.attach) },
      { t: 'list', items: P.list.map(say) },
      { t: 'h2', text: say(P.hand) },
      { t: 'pairs', rows: P.blanks.map((b) => [say(b), '']) },
      ...(shots.length
        ? ([
            { t: 'page' },
            { t: 'h1', text: say(P.pictures) },
            { t: 'small', text: say(T.printWhy) },
            ...shots.map((s, i) => ({ t: 'image', blob: s.blob, url: s.url, caption: `${picture(s, i)}\nSHA-256: ${s.hash}` })),
          ] as Block[])
        : []),
    ];
  }, [fields, what, lines, shots, lang]);

  return (
    <div className="wrap pt-6 pb-20 lg:pt-10 lg:pb-28">
      <ToolHead title={say(T.title)} intro={say(T.intro)}>
        <p className="mt-5 max-w-[72ch] border-l-[3px] border-teal pl-4 text-sm">{say(T.privacy)}</p>
      </ToolHead>
      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <div className="flex flex-col gap-10">
          <section>
            <h2 className="mb-4 text-[1.5rem]">{say(T.account)}</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              {(Object.keys(T.fields) as Field[]).map((k) => (
                <div key={k} className={['link', 'phone', 'money'].includes(k) ? 'sm:col-span-2' : ''}>
                  <label htmlFor={`e-${k}`} className="label mb-1.5 text-sm">{say(T.fields[k])}</label>
                  <input id={`e-${k}`} className="field min-h-12" autoComplete="off" value={fields[k]} aria-describedby={k === 'link' ? 'e-link-hint' : undefined} onChange={(e) => setFields({ ...fields, [k]: e.target.value })} />
                  {k === 'link' && (
                    <div id="e-link-hint" className="hint mt-1.5">
                      {say(T.linkHint)}
                      <details className="mt-1"><summary className="min-h-11 py-2 font-medium text-navy underline underline-offset-3">{say(T.linkFind)}</summary><p>{say(T.linkHow)}</p></details>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
          <section>
            <label htmlFor="e-what" className="label">{say(T.what)}</label>
            <p id="e-what-hint" className="hint mb-2">{say(T.whatHint)}</p>
            <textarea id="e-what" className="field min-h-[150px]" aria-describedby="e-what-hint" value={what} onChange={(e) => setWhat(e.target.value)} />
            <label htmlFor="e-lines" className="label mt-7">{say(T.messages)}</label>
            {reading && <p id="e-lines-hint" className="hint mb-2">{say(T.messagesHint)}</p>}
            <textarea id="e-lines" className="field mt-1 min-h-[130px]" aria-describedby={reading ? 'e-lines-hint' : undefined} value={lines} onChange={(e) => setTyped(e.target.value)} />
          </section>
          <section>
            <h2 className="text-[1.5rem]">{say(T.shots)}</h2>
            <p className="mt-1">{say(T.shotsBody)}</p>
            <label className="mt-4 flex items-start gap-3.5">
              <input type="checkbox" className="mt-1 size-5 flex-none accent-teal" checked={clean} onChange={(e) => setClean(e.target.checked)} />
              <span className="font-medium text-navy">{say(T.noNudes)}<span className="hint block font-normal">{say(T.nudesWhy)}</span></span>
            </label>
            <label className={`btn btn-line mt-5 focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-teal ${clean && shots.length < MAX ? '' : 'pointer-events-none opacity-50'}`}>
              <ImagePlus size={18} aria-hidden="true" />{say(T.add)}
              <input type="file" multiple accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={!clean || shots.length >= MAX} onChange={(e) => { void add(e.target.files); e.target.value = ''; }} />
            </label>
            {bad && <p role="alert" className="problem mt-3"><CircleAlert size={18} aria-hidden="true" />{say(T.badPicture)}</p>}
            {shots.length > 0 && (
              <ul className="rows mt-5" data-testid="shots">
                {shots.map((s) => (
                  <li key={s.url} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-4 py-3">
                    <img src={s.url} alt="" className="h-16 w-16 border border-line object-cover object-top" />
                    <span className="min-w-0 text-sm"><span className="block truncate font-medium text-navy">{s.name}</span><span className="block text-xs text-quiet">{say(T.print)}: <span className="font-mono">{s.hash.slice(0, 12)}…</span></span></span>
                    <button type="button" className="grid size-11 place-items-center text-quiet hover:text-navy" aria-label={fill(say(T.remove), { name: s.name })} onClick={() => drop(s)}><X size={20} aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
            )}
            <p className="hint mt-4">{say(T.printWhy)}</p>
          </section>
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="mb-3 text-h3">{say(REPORT.preview)}</h2>
          <Paper blocks={blocks} lang={lang} label={say(REPORT.preview)} />
          <div className="mt-5"><PaperActions blocks={blocks} footer={say(P.footer)} filename="evidence.pdf" /></div>
          <div className="mt-8 border-t border-line pt-6">
            <h3>{say(T.next)}</h3>
            <p className="mt-1">{say(T.nextBody)} <a href={`mailto:${CYBER_EMAIL}`} className="link [overflow-wrap:anywhere]">{CYBER_EMAIL}</a></p>
            <a href={CYBER_REPORT_URL} target="_blank" rel="noreferrer" className="btn btn-line mt-4">{t.help.reportLink} <ExternalLink size={17} aria-hidden="true" /><span className="sr-only">({t.help.newTab})</span></a>
          </div>
        </div>
      </div>
    </div>
  );
}
