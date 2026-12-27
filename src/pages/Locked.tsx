import { useState } from 'react';
import { useApp } from '../app';
import { CallButton } from '../components/Bits';
import { Folds, Pick } from '../components/Kit';
import { ToolHead } from '../components/Page';
import { CONTACTS } from '../content/contacts';
import { LOCKED as T } from '../content/private';

/** What the ticked signs ask for. One sign alone is often ordinary. */
export function weigh(on: string[]): 'none' | 'watch' | 'talk' | 'now' {
  if (T.list.some((s) => s.now && on.includes(s.id))) return 'now';
  return on.length > 1 ? 'talk' : on.length ? 'watch' : 'none';
}

/** For a parent who cannot see the chat: what it can mean, the first sentence, and signs that need no chat. */
export function Locked() {
  const { say } = useApp();
  const [id, setId] = useState(T.cases[0].id);
  const [on, setOn] = useState<string[]>([]);
  const c = T.cases.find((x) => x.id === id)!;
  const level = weigh(on);
  return (
    <div className="wrap max-w-[760px]! pt-6 pb-20 lg:pt-10">
      <ToolHead title={say(T.title)} intro={say(T.intro)} />
      <section className="mt-9">
        <h2 className="text-h3">{say(T.what)}</h2>
        <div className="mt-3"><Pick label={say(T.what)} options={T.cases.map((x) => [x.id, say(x.name)] as const)} value={id} onPick={setId} /></div>
        <div className="mt-6" data-testid="case" aria-live="polite">
          <p className="text-sm font-semibold text-teal-dark">{say(T.first)}</p>
          <p className="mt-1 font-head text-[1.375rem] leading-snug font-bold text-navy">{say(c.first)}</p>
          <p className="mt-4">{say(c.means)}</p>
          <ul className="mt-4 list-disc space-y-2 pl-5 marker:text-teal">{c.then.map((s) => <li key={s.en}>{say(s)}</li>)}</ul>
          <p className="mt-4 border-s-2 border-red ps-4 text-sm"><strong className="block font-semibold text-red-dark">{say(T.avoid)}</strong>{say(c.avoid)}</p>
        </div>
      </section>
      <section className="mt-14">
        <h2>{say(T.signs)}</h2>
        <p className="mt-2 text-quiet">{say(T.signsHow)}</p>
        <ul className="rows mt-5">
          {T.list.map((s) => (
            <li key={s.id}><label className="flex min-h-14 items-center gap-4 py-2.5"><input type="checkbox" className="size-5 flex-none accent-teal" checked={on.includes(s.id)} onChange={() => setOn((o) => (o.includes(s.id) ? o.filter((x) => x !== s.id) : [...o, s.id]))} /><span>{say(s.name)}</span></label></li>
          ))}
        </ul>
        <div role="status" data-testid="signs-result" data-level={level} className={`mt-5 rounded-(--radius-m) px-5 py-5 ${level === 'now' ? 'bg-red-wash' : level === 'none' ? 'bg-mist' : 'bg-teal-wash'}`}>
          <p className="font-semibold text-navy">{say(T.results[level])}</p>
          {(level === 'now' || level === 'talk') && <div className="mt-3.5 flex flex-wrap gap-2.5">{(level === 'now' ? ['child', 'police', 'suicide'] : ['child']).map((x) => <CallButton key={x} contact={CONTACTS.find((k) => k.id === x)!} />)}</div>}
        </div>
        <p className="hint mt-3">{say(T.signsFrom)} <a className="link" target="_blank" rel="noreferrer" href="https://learning.nspcc.org.uk/safeguarding-child-protection/grooming">NSPCC</a></p>
      </section>
      <section className="mt-14">
        <h2>{say(T.sees)}</h2>
        <div className="mt-4"><Folds items={T.rows.map(([a, b]) => ({ id: a.en, title: say(a), body: <p>{say(b)}</p> }))} /></div>
      </section>
    </div>
  );
}
