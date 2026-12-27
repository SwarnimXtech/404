import { ArrowRight } from 'lucide-react';
import { useApp } from '../app';
import { ContactRows } from '../components/Bits';
import { ToolHead } from '../components/Page';
import { PaperActions } from '../components/Paper';
import { PARENTS as T } from '../content/toolkit';
import type { Block } from '../engine/paper';

export function Parents() {
  const { say, t } = useApp();
  const agree = T.agree.map((a) => say(a).replace('{people}', say(T.people)));
  const paper: Block[] = [
    { t: 'h1', text: say(T.agreeName) },
    { t: 'list', items: agree, ordered: true },
    { t: 'pairs', rows: T.signed.map((s) => [say(s), '']) },
  ];
  return (
    <div className="pt-6 lg:pt-10">
      <div className="wrap">
        <ToolHead title={say(T.title)} intro={say(T.intro)} />
        <section className="mt-14">
          <h2>{say(T.first)}</h2>
          <div className="mt-6 hidden gap-12 text-sm font-semibold sm:grid sm:grid-cols-2"><p className="text-teal-dark">{say(T.say)}</p><p className="text-quiet">{say(T.avoid)}</p></div>
          <ul className="rows mt-3">
            {T.pairs.map(([good, not]) => (
              <li key={good.en} className="grid gap-x-12 gap-y-2 py-5 sm:grid-cols-2">
                <p className="text-lg font-medium text-navy"><span className="mb-0.5 block text-xs font-semibold text-teal-dark sm:hidden">{say(T.say)}</span><span className="mark">{say(good)}</span></p>
                <p className="text-lg text-quiet"><span className="mb-0.5 block text-xs font-semibold sm:hidden">{say(T.avoid)}</span>{say(not)}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="on-navy band mt-16">
        <div className="wrap grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] lg:gap-20">
          <h2>{say(T.watchTitle)}</h2>
          <div>
            <p className="text-lg">{say(T.watch)}</p>
            <a href="#report" className="link link-row mt-4">{say(T.showReport)} <ArrowRight size={18} aria-hidden="true" /></a>
          </div>
        </div>
      </section>
      <section className="band">
        <div className="wrap grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] lg:gap-20">
          <div><h2>{say(T.noticeTitle)}</h2><p className="lead mt-3">{say(T.noticeBody)}</p></div>
          <ul className="rows">{T.notice.map((x) => <li key={x.en} className="py-4">{say(x)}</li>)}</ul>
        </div>
      </section>
      <section className="band bg-mist">
        <div className="wrap grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] lg:gap-20">
          <h2>{say(T.agreeTitle)}</h2>
          <div>
            <ol className="list-decimal space-y-4 pl-6 text-lg marker:font-bold marker:text-teal-dark">{agree.map((x) => <li key={x} className="pl-2">{x}</li>)}</ol>
            <div className="mt-8"><PaperActions blocks={paper} footer="Sajag" filename="agreement.pdf" copy={false} label={say(T.agreeSave)} /></div>
          </div>
        </div>
      </section>
      <section className="band">
        <div className="wrap grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] lg:gap-20">
          <div><h2>{t.home.help.title}</h2><p className="lead mt-3">{t.home.help.body}</p></div>
          <ContactRows ids={['child', 'police', 'cyber']} />
        </div>
      </section>
    </div>
  );
}
