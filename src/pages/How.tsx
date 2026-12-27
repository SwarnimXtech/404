import { ArrowRight, Check, X } from 'lucide-react';
import { digits, useApp } from '../app';
import { HOW as T } from '../content/family';

export function How() {
  const { say, lang, t } = useApp();
  const f = t.home.features;
  return (
    <>
      <div className="wrap pt-12 lg:pt-16">
        <h1 tabIndex={-1} className="text-page">{say(T.title)}</h1>
        <p className="lead mt-4">{say(T.intro)}</p>
        <nav aria-label={say(T.title)} className="mt-8">
          <ul className="rows grid sm:grid-cols-2 sm:gap-x-12">
            {T.guides.map((g) => (
              <li key={g.id}>
                <button type="button" className="flex min-h-14 w-full items-center justify-between gap-4 text-start font-head text-lg font-bold text-navy hover:text-teal-dark" onClick={() => { const at = document.getElementById(`how-${g.id}`); at?.scrollIntoView(); at?.focus({ preventScroll: true }); }}>
                  {say(g.who)}<ArrowRight size={18} aria-hidden="true" className="flex-none" />
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {T.guides.map((g, n) => (
        <section key={g.id} className={`band ${n % 2 ? '' : 'mt-16 border-y border-line bg-white'}`}>
          <div className="wrap grid gap-8 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)] lg:gap-20">
            <div>
              <h2 id={`how-${g.id}`} tabIndex={-1} className="outline-none">{say(g.who)}</h2>
              <a href={`#${g.id}`} className="btn btn-main mt-6">{say(g.go)}</a>
            </div>
            <ol className="rows">
              {g.steps.map((s, i) => (
                <li key={s.title.en} className="grid grid-cols-[34px_minmax(0,1fr)] py-5">
                  <span className="font-head text-h3 font-bold text-teal">{digits(i + 1, lang)}</span>
                  <div><h3>{say(s.title)}</h3><p className="mt-1">{say(s.body)}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ))}
      <section className="band">
        <div className="wrap">
          <h2 className="max-w-[20ch]">{f.title}</h2>
          <div className="mt-10 grid gap-12 md:grid-cols-2 md:gap-16">
            {([[f.does, f.list, Check, 'text-teal'], [f.doesnt, f.not, X, 'text-quiet']] as const).map(([title, list, Icon, colour]) => (
              <div key={title}>
                <h3>{title}</h3>
                <ul className="rows mt-4">
                  {list.map((x) => <li key={x} className="flex gap-3.5 py-3.5"><Icon size={20} strokeWidth={2.4} className={`mt-1 flex-none ${colour}`} aria-hidden="true" />{x}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
