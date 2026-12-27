import { ArrowRight, Check } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { LESSONS } from '../content/lessons';
import { SCENARIOS } from '../content/practice';

export function Learn() {
  const { t, say, lang, done } = useApp();
  const l = t.learn;
  const read = LESSONS.filter((x) => done.includes(x.id)).length;
  const tried = SCENARIOS.filter((x) => done.includes(x.id)).length;
  const n = (x: number) => digits(x, lang);
  return (
    <>
      <div className="wrap grid gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end lg:py-20">
        <div>
          <h1 tabIndex={-1} className="text-page">{l.title}</h1>
          <p className="lead mt-3">{l.intro}</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-navy" id="progress">{fill(l.progress, { a: n(read), b: n(LESSONS.length) })}</p>
          <div className="mt-2 grid grid-cols-6 gap-1.5" role="img" aria-labelledby="progress">
            {LESSONS.map((x, i) => <span key={x.id} className={`h-2 ${i < read ? 'bg-teal' : 'bg-line'}`} />)}
          </div>
          <p className="hint mt-2">{l.progressNote}</p>
        </div>
      </div>

      <div className="wrap pb-20">
        <ul className="grid border-t border-l border-line sm:grid-cols-2 lg:grid-cols-3">
          {LESSONS.map((x) => {
            const finished = done.includes(x.id);
            return (
              <li key={x.id} className="border-r border-b border-line bg-white">
                <a href={`#learn-${x.id}`} className="group flex h-full flex-col p-5 sm:p-7">
                  <p lang="ne-Latn" className="mb-6 min-h-14 text-[1rem] leading-loose"><span className="mark">{x.example.line}</span></p>
                  <h2 className="text-h3 group-hover:text-teal-dark">{say(x.title)}</h2>
                  <p className="mt-1.5 mb-6 text-[1rem] text-quiet">{say(x.summary)}</p>
                  <span className="mt-auto flex items-center justify-between text-sm">
                    <span className="font-semibold text-navy">{finished ? l.review : l.start}</span>
                    {finished ? (
                      <span className="flex items-center gap-1.5 font-semibold text-teal-dark"><Check size={17} strokeWidth={2.6} aria-hidden="true" />{l.done}</span>
                    ) : (
                      <span className="flex items-center gap-2 text-quiet">{fill(l.minutes, { n: n(x.minutes) })}<ArrowRight size={17} aria-hidden="true" className="text-navy transition-transform group-hover:translate-x-1" /></span>
                    )}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      <section className="band bg-mist">
        <div className="wrap grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1fr)] lg:gap-20">
          <div>
            <h2>{l.practiceTitle}</h2>
            <p className="lead mt-4">{l.practiceBody}</p>
            <a href="#practice" className="btn btn-main mt-8">{l.practiceStart}</a>
            <p className="mt-4 text-sm">{fill(l.practiceProgress, { a: n(tried), b: n(SCENARIOS.length) })}</p>
          </div>
          <ol className="rows [&>*]:border-[#c4cbc9]!">
            {SCENARIOS.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-6 py-4">
                <span><span className="font-semibold text-navy">{say(x.title)}</span><span className="block text-sm">{say(x.setting)}</span></span>
                {done.includes(x.id) && <span className="flex flex-none items-center gap-1.5 text-sm font-semibold text-teal-dark"><Check size={17} aria-hidden="true" />{l.done}</span>}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
