import { ArrowRight, Check } from 'lucide-react';
import { useApp } from '../app';
import { Folds } from '../components/Kit';
import { WHY as T } from '../content/private';

/** The problem in one screen, what happens when the chat cannot be seen, and what the big apps already do. */
export function Reasons() {
  const { say } = useApp();
  return (
    <div className="wrap max-w-[860px]! pt-10 pb-20 lg:pt-16">
      <p className="text-sm font-semibold text-teal-dark">{say(T.title)}</p>
      <h1 tabIndex={-1} className="mt-2 text-h1">{say(T.statement)}</h1>
      <div className="mt-6 space-y-4 text-lg">{T.problem.map((p) => <p key={p.en}>{say(p)}</p>)}</div>
      <dl className="mt-10 grid gap-8 border-t border-line pt-8 sm:grid-cols-3">
        {T.facts.map(([n, body, name, url]) => (
          <div key={url}>
            <dt className="font-head text-[1.875rem] leading-none font-bold tracking-tight text-navy">{say(n)}</dt>
            <dd className="mt-2.5 text-sm">{say(body)}<br /><a href={url} target="_blank" rel="noreferrer" className="link link-row font-normal!">{name}</a></dd>
          </div>
        ))}
      </dl>
      <section className="mt-16">
        <h2>{say(T.outcomes)}</h2>
        <p className="lead mt-3">{say(T.outcomesBody)}</p>
        <div className="mt-6"><Folds open="0" items={T.cases.map((c, i) => ({ id: String(i), title: say(c.q), body: <><p>{say(c.a)}</p><a href={`#${c.to}`} className="link link-row mt-1">{say(T.open)}<ArrowRight size={16} aria-hidden="true" /></a></> }))} /></div>
      </section>
      <section className="mt-16">
        <h2>{say(T.differs)}</h2>
        <p className="lead mt-3">{say(T.differsBody)}</p>
        <ul className="rows mt-6">
          {T.others.map((o) => (
            <li key={o.name} className="grid gap-x-8 gap-y-3 py-5 sm:grid-cols-[110px_minmax(0,1fr)_minmax(0,1fr)]">
              <h3><a href={o.url} target="_blank" rel="noreferrer" className="underline decoration-line decoration-2 underline-offset-4 hover:decoration-teal">{o.name}</a></h3>
              <p className="text-sm"><span className="mb-0.5 block text-xs font-semibold text-quiet">{say(T.does)}</span>{say(o.does)}</p>
              <p className="text-sm"><span className="mb-0.5 block text-xs font-semibold text-quiet">{say(T.stops)}</span>{say(o.stops)}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="on-navy mt-14 rounded-(--radius-m) px-6 py-8 sm:px-9">
        <h2 className="text-[1.625rem]">{say(T.unique)}</h2>
        <ul className="mt-5 space-y-3">{T.points.map((p) => <li key={p.en} className="flex gap-3 text-white"><Check size={20} className="mt-1 flex-none text-[#6fc0ba]" aria-hidden="true" />{say(p)}</li>)}</ul>
        <p className="mt-5 text-sm">{say(T.uniqueNote)}</p>
      </section>
    </div>
  );
}
