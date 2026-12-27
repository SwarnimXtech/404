import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, EyeOff } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { CallButton } from '../components/Bits';
import { Folds, Pick } from '../components/Kit';
import { Signal } from '../components/Signal';
import { TellBox } from '../components/TellBox';
import { CONTACTS } from '../content/contacts';
import { PRIVATE as T } from '../content/private';
import { judge, type Mine, type QuestionId, type Reply, type Theirs } from '../engine/consent';
import { findClient, type Client } from '../family/client';
import type { HomeView } from '../family/service';

/** One question at a time, for a chat nobody can or should look at. The answers live in this component and nowhere else. */
export function Private() {
  const { say, lang } = useApp();
  const [me, setMe] = useState<Mine | null>(null);
  const [them, setThem] = useState<Theirs | null>(null);
  const [answers, setAnswers] = useState<Partial<Record<QuestionId, Reply>>>({});
  const [at, setAt] = useState(0);
  const [telling, setTelling] = useState(false);
  const [mine, setMine] = useState<{ client: Client; home: HomeView } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const last = T.questions.length + 2;

  // Someone who is signed in can also ask their adult for help from the result.
  useEffect(() => {
    let here = true;
    void findClient().then(async (client) => ({ client, home: await client.call<HomeView>('home') })).then((x) => here && setMine(x), () => {});
    return () => { here = false; };
  }, []);
  useEffect(() => { if (at) heading.current?.focus(); }, [at]);

  const next = () => setAt((n) => n + 1);
  const again = () => { setMe(null); setThem(null); setAnswers({}); setTelling(false); setAt(0); };
  const q = T.questions[at - 2];
  const done = at === last;
  const read = done ? judge({ me: me!, them: them!, answers: answers as Record<QuestionId, Reply> }) : null;
  const result = read && T.results[read.outcome];
  const grave = read?.outcome === 'now';

  return (
    <div className="wrap max-w-[640px]! pt-8 pb-20 lg:pt-14">
      {!done ? (
        <>
          <h1 tabIndex={-1} className={at ? 'text-h3' : 'text-page'}>{say(T.title)}</h1>
          {at === 0 && <p className="lead mt-3 flex gap-3"><EyeOff size={21} className="mt-1 flex-none text-teal" aria-hidden="true" /><span>{say(T.intro)}</span></p>}
          <div className="bar mt-7" aria-hidden="true"><span style={{ width: `${((at + 1) / last) * 100}%` }} /></div>
          <p className="who mt-2">{fill(say(T.of), { a: digits(at + 1, lang), b: digits(last, lang) })}</p>
          <section className="mt-6 min-h-[270px]" data-testid="question" data-q={q?.id ?? (at ? 'them' : 'me')}>
            <h2 ref={heading} tabIndex={-1} className="text-[1.5rem] outline-none sm:text-[1.75rem]">{say(at === 0 ? T.me : at === 1 ? T.them : q.ask)}</h2>
            <div className="mt-6">
              {at === 0 && <Pick wide label={say(T.me)} options={(['under', 'over'] as const).map((k) => [k, say(T.mine[k])] as const)} value={me} onPick={(v) => { setMe(v); next(); }} />}
              {at === 1 && <Pick wide label={say(T.them)} options={(['close', 'older', 'adult', 'unknown'] as const).map((k) => [k, say(T.theirs[k])] as const)} value={them} onPick={(v) => { setThem(v); next(); }} />}
              {q && <Pick key={q.id} wide label={say(q.ask)} options={(['yes', 'no', 'unsure'] as const).map((k) => [k, say(T[k])] as const)} value={answers[q.id] ?? null} onPick={(v) => { setAnswers((a) => ({ ...a, [q.id]: v })); next(); }} />}
            </div>
          </section>
          {at > 0 && (
            <div className="flex items-center gap-7">
              <button type="button" className="link link-row" onClick={() => setAt(at - 1)}><ArrowLeft size={18} aria-hidden="true" />{say(T.back)}</button>
              {/* Going back shows the answer given before, so there has to be a way on without changing it. */}
              {(at === 1 ? them : answers[q.id]) && <button type="button" className="link link-row" onClick={next}><ArrowRight size={18} aria-hidden="true" /><span className="sr-only">{fill(say(T.of), { a: digits(at + 2, lang), b: digits(last, lang) })}</span></button>}
            </div>
          )}
          {at === 0 && <a href="#locked" className="link link-row text-sm">{say(T.parent)}<ArrowRight size={16} aria-hidden="true" /></a>}
        </>
      ) : (
        <div data-testid="private-result" data-outcome={read!.outcome}>
          <h1 ref={heading} tabIndex={-1} className="text-page">{say(result!.title)}</h1>
          <p className="lead mt-3">{say(result!.body)}</p>
          {grave && <div className="mt-6 flex flex-wrap gap-2.5">{(['child', 'police'] as const).map((id, i) => <CallButton key={id} main={!i} contact={CONTACTS.find((c) => c.id === id)!} />)}</div>}
          {result!.steps.length > 0 && <ol className="mt-7 space-y-3">{result!.steps.map((s, i) => <li key={s.en} className="grid grid-cols-[30px_minmax(0,1fr)]"><span className="font-head font-bold text-teal-dark">{digits(i + 1, lang)}</span><span className="text-navy">{say(s)}</span></li>)}</ol>}
          {read!.photos && !grave && <p className="mt-6 border-s-2 border-teal ps-4 text-sm">{say(T.photoNote)}</p>}
          {read!.outcome !== 'fine' && (
            <div className="mt-8 flex flex-col gap-3">
              {mine?.home.alertsTo && <Signal client={mine.client} home={mine.home} />}
              <button type="button" aria-expanded={telling} className="btn btn-line self-start" onClick={() => setTelling(!telling)}>{say(T.tell)}</button>
              {telling && <TellBox what={grave ? 'threat' : answers.photo === 'yes' ? 'photo' : 'uneasy'} tongue={lang === 'ne' ? 'ne' : 'en'} />}
              {!grave && <div><CallButton contact={CONTACTS.find((c) => c.id === 'child')!} /></div>}
            </div>
          )}
          <div className="mt-9">
            <Folds items={[
              ...(read!.why.length ? [{ id: 'why', title: say(T.because), body: <ul className="list-disc space-y-1.5 pl-5 marker:text-teal">{read!.why.map((w) => <li key={w}>{say(T.why[w])}</li>)}</ul> }] : []),
              ...T.faq.map((f, i) => ({ id: `faq-${i}`, title: say(f.q), body: <><p>{say(f.a)}</p>{f.links && <p className="mt-2 text-sm">{f.links.map(([name, url]) => <a key={url} href={url} target="_blank" rel="noreferrer" className="link link-row me-5">{name}</a>)}</p>}</> })),
            ]} />
          </div>
          <p className="hint mt-5">{say(T.note)}</p>
          <button type="button" className="link link-row mt-2" onClick={again}>{say(T.again)}</button>
        </div>
      )}
    </div>
  );
}
