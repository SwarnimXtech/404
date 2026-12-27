import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { FAMILY, PATTERN } from '../content/family';
import { CARE as T } from '../content/business';
import type { Block } from '../engine/paper';
import type { Client } from '../family/client';
import type { WeekReport } from '../family/service';
import { Problem } from './ChatApp';
import { useAct } from './Family';
import { day } from './Page';
import { PaperActions } from './Paper';

/** What to ask about first, from the most serious thing noticed. */
function questions(r: WeekReport) {
  const has = (b: string) => r.behaviours.some((x) => x.behaviour === b);
  const out = [
    has('meeting') && T.asks.meeting,
    has('photos') && T.asks.photos,
    (has('pressure') || has('after_no')) && T.asks.pressure,
    (has('secrecy') || has('isolation') || has('steps')) && T.asks.secrecy,
    r.newPeople > 0 && T.asks.fresh,
    T.asks.calm,
  ].filter((q) => q !== false);
  return out.slice(0, 2);
}

/** The same page for the parent and the child. */
export function Week({ client, child, back, label }: { client: Client; child?: string; back: () => void; label: string }) {
  const { say, lang } = useApp();
  const { act, fault } = useAct(client);
  const [r, setR] = useState<WeekReport | null>(null);
  useEffect(() => void act<WeekReport>('week', child ? { id: child } : {}).then(setR), [child]); // eslint-disable-line react-hooks/exhaustive-deps
  const n = (v: number) => digits(v, lang);
  if (!r) return <><button type="button" className="link link-row" onClick={back}><ArrowLeft size={18} aria-hidden="true" />{label}</button>{fault ? <><Problem fault={fault} /><a href="#plans" className="link link-row">{say(T.see)}</a></> : <p role="status" className="mt-4">{say(FAMILY.working)}</p>}</>;
  const name = { name: r.name };
  const inChats = (v: number) => (v === 1 ? say(T.chat) : fill(say(T.chats), { n: n(v) }));
  const most = Math.max(1, ...r.days.map((d) => d.received));
  const weekday = (at: number, how: 'short' | 'long') => new Intl.DateTimeFormat(lang === 'ne' ? 'ne-NP' : 'en-GB', { weekday: how }).format(at + 12 * 3600_000);
  const sum = (k: 'received' | 'flagged') => r.month.reduce((a, d) => a + d[k], 0);
  const top = Math.max(1, ...r.month.map((d) => d.received));
  const facts: [number, string][] = [[r.people, say(T.people)], [r.newPeople, say(T.fresh)], [r.received, say(T.got)], [r.alerts.strong + r.alerts.urgent, say(T.alerts)]];
  const paper: Block[] = [
    { t: 'h1', text: fill(say(T.weekOf), name) },
    { t: 'small', text: `${day(r.from, lang)} – ${day(r.to, lang)}. ${fill(say(T.weekNote), name)}` },
    { t: 'pairs', rows: facts.map(([v, k]) => [k, n(v)]) },
    { t: 'h2', text: say(T.days) },
    { t: 'list', items: r.days.map((d) => fill(say(T.dayLine), { day: weekday(d.at, 'long'), n: n(d.received), s: n(d.signs) })) },
    { t: 'h2', text: say(T.month) },
    { t: 'p', text: fill(say(T.monthSum), { n: n(sum('received')), s: n(sum('flagged')) }) },
    { t: 'h2', text: say(T.seen) },
    r.behaviours.length ? { t: 'list', items: r.behaviours.map((b) => `${say(PATTERN.behaviour[b.behaviour].name)}, ${inChats(b.chats)}`) } : { t: 'p', text: say(T.seenNone) },
    { t: 'h2', text: say(T.talk) },
    { t: 'list', items: questions(r).map(say) },
  ];
  return (
    <div data-testid="week">
      <button type="button" className="link link-row" onClick={back}><ArrowLeft size={18} aria-hidden="true" />{label}</button>
      <h1 className="mt-2 text-page">{fill(say(T.weekOf), name)}</h1>
      <p className="hint mt-1">{day(r.from, lang)} – {day(r.to, lang)}. {fill(say(T.weekNote), name)}</p>
      <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
        {facts.map(([v, k]) => <div key={k} className="border-t-2 border-navy pt-2.5"><dt className="sr-only">{k}</dt><dd><span className="block font-head text-[1.875rem] leading-tight font-bold text-navy">{n(v)}</span><span aria-hidden="true" className="text-sm">{k}</span></dd></div>)}
      </dl>
      {r.practice && <p className="mt-5 rounded-(--radius-s) bg-mist px-4 py-3 text-sm">{say(T.practice)}</p>}
      {!r.received && !r.sent && <p className="mt-5 rounded-(--radius-s) bg-teal-wash px-4 py-3">{say(T.empty)}</p>}
      <section className="mt-10">
        <h2 className="text-h3">{say(T.days)}</h2>
        <ul className="mt-5 grid h-40 grid-cols-7 items-end gap-2 sm:gap-4">
          {r.days.map((d) => (
            <li key={d.at} className="relative flex h-full flex-col items-center justify-end">
              <span className="sr-only">{fill(say(T.dayLine), { day: weekday(d.at, 'long'), n: n(d.received), s: n(d.signs) })}</span>
              <span aria-hidden="true" className="mb-1 text-sm font-semibold text-navy">{n(d.received)}</span>
              <span aria-hidden="true" className="flex w-full max-w-12 flex-col gap-0.5" style={{ height: `${Math.max(d.received ? 6 : 1.5, (72 * d.received) / most)}%` }}>
                {d.signs < d.received || !d.received ? <span className={`rounded-t-[4px] ${d.received ? 'bg-teal' : 'bg-line'}`} style={{ flexGrow: Math.max(1, d.received - d.signs) }} /> : null}
                {d.signs > 0 && <span className="bg-red" style={{ flexGrow: d.signs }} />}
              </span>
              <span aria-hidden="true" className="mt-1.5 text-xs">{weekday(d.at, 'short')}</span>
            </li>
          ))}
        </ul>
        <p aria-hidden="true" className="mt-3 flex flex-wrap gap-x-5 text-sm"><span><span className="mr-1.5 inline-block size-3 rounded-sm bg-red align-[-1px]" />{say(T.ofThem)}</span><span><span className="mr-1.5 inline-block size-3 rounded-sm bg-teal align-[-1px]" />{say(T.total)}</span></p>
      </section>
      <section className="mt-10" data-testid="month">
        <h2 className="text-h3">{say(T.month)}</h2>
        <p className="mt-1 text-sm">{fill(say(T.monthSum), { n: n(sum('received')), s: n(sum('flagged')) })}</p>
        <div className="mt-4 flex h-20 items-end gap-[3px]" role="img" aria-label={fill(say(T.monthSum), { n: n(sum('received')), s: n(sum('flagged')) })}>
          {r.month.map((d) => (
            <span key={d.at} title={fill(say(T.monthLine), { day: day(d.at + 12 * 3600_000, lang), n: n(d.received), s: n(d.flagged) })} className="flex min-w-0 flex-1 flex-col justify-end gap-px" style={{ height: `${d.received ? Math.max(8, (100 * d.received) / top) : 3}%` }}>
              {(d.received > d.flagged || !d.received) && <span className={`rounded-t-[2px] ${d.received ? 'bg-teal' : 'bg-line'}`} style={{ flexGrow: Math.max(1, d.received - d.flagged) }} />}
              {d.flagged > 0 && <span className="bg-red" style={{ flexGrow: d.flagged }} />}
            </span>
          ))}
        </div>
      </section>
      <section className="mt-10">
        <h2 className="text-h3">{say(T.seen)}</h2>
        {r.behaviours.length ? (
          <ul className="rows mt-2">{r.behaviours.map((b) => <li key={b.behaviour} className="flex justify-between gap-5 py-3"><span className="font-semibold text-navy">{say(PATTERN.behaviour[b.behaviour].name)}</span><span className="flex-none text-sm">{inChats(b.chats)}</span></li>)}</ul>
        ) : <p className="mt-2">{say(T.seenNone)}</p>}
      </section>
      <section className="my-10">
        <h2 className="text-h3">{say(T.talk)}</h2>
        <ul className="mt-3 space-y-3">{questions(r).map((q) => <li key={q.en} className="border-l-[3px] border-teal pl-4 text-lg font-medium text-navy">{say(q)}</li>)}</ul>
      </section>
      <PaperActions blocks={paper} footer="Sajag" filename="weekly-report.pdf" copy={false} />
    </div>
  );
}
