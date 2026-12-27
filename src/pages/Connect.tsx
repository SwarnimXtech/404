import { useState } from 'react';
import { Download } from 'lucide-react';
import { digits, useApp } from '../app';
import { ToolHead } from '../components/Page';
import { CONNECT as T } from '../content/toolkit';
import { claude } from '../engine/host';

const PREVIEW = Boolean(import.meta.env.VITE_OCR_BLOB);

/** The preview host serves no zip files, so there it travels as text and is put together here. */
async function saveZip() {
  const text = await (await fetch('./sajag-extension.txt')).text();
  const data = new Blob([Uint8Array.from(atob(text.trim()), (c) => c.charCodeAt(0))], { type: 'application/zip' });
  const downloads = await claude?.use('downloads');
  if (downloads) return void (await downloads.save({ filename: 'sajag-extension.zip', data }));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data);
  a.download = 'sajag-extension.zip';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

export function Connect() {
  const { say, lang } = useApp();
  const [bad, setBad] = useState(false);
  return (
    <div className="wrap max-w-[980px]! pt-6 pb-20 lg:pt-10">
      <ToolHead title={say(T.title)} intro={say(T.intro)}>
        <p className="mt-3 font-semibold text-navy">{say(T.sites)}</p>
        {PREVIEW ? <><button type="button" className="btn btn-main mt-6" onClick={() => void saveZip().then(() => setBad(false), () => setBad(true))}><Download size={18} aria-hidden="true" />{say(T.extension)}</button>{bad && <p role="alert" className="mt-3 text-sm">{say(T.extensionBad)}</p>}</> : <a href="./sajag-extension.zip" download className="btn btn-main mt-6"><Download size={18} aria-hidden="true" />{say(T.extension)}</a>}
      </ToolHead>
      <ul className="mt-12 grid gap-x-10 gap-y-7 sm:grid-cols-3">
        {T.promises.map((p) => <li key={p.title.en} className="border-t-2 border-navy pt-3"><h2 className="text-h3">{say(p.title)}</h2><p className="mt-1.5 text-[1rem]">{say(p.body)}</p></li>)}
      </ul>
      <section className="mt-14">
        <h2 className="text-[1.5rem]">{say(T.setup)}</h2>
        <ol className="rows mt-4">
          {T.steps.map((s, i) => <li key={s.en} className="grid grid-cols-[32px_minmax(0,1fr)] py-4"><span className="font-head font-bold text-teal">{digits(i + 1, lang)}</span><span className="[overflow-wrap:anywhere]">{say(s)}</span></li>)}
        </ol>
        <p className="mt-5 max-w-[70ch] border-l-[3px] border-teal pl-4 text-sm">{say(T.honest)}</p>
      </section>
      <section className="mt-14">
        <h2 className="text-[1.5rem]">{say(T.phones)}</h2>
        <ul className="rows mt-4">
          {T.ways.map((w) => <li key={w.title.en} className="grid gap-x-10 gap-y-1 py-5 sm:grid-cols-[220px_minmax(0,1fr)]"><h3>{say(w.title)}</h3><p>{say(w.body)}</p></li>)}
        </ul>
      </section>
    </div>
  );
}
