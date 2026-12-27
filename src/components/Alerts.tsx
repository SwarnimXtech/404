import { useState } from 'react';
import { ChevronDown, Phone, UserRoundCheck } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { CONTACTS } from '../content/contacts';
import { CARE } from '../content/business';
import { CHAT, FAMILY as T } from '../content/family';
import { PORTAL as P } from '../content/portal';
import { SIGNAL } from '../content/private';
import type { Alert } from '../family/service';
import { Problem } from './ChatApp';
import { BehaviourList } from './Pattern';
import type { useAct } from './Family';
import { day } from './Page';

const time = (at: number) => new Date(at).toTimeString().slice(0, 5);

const title = (a: Alert) => (a.ask ? (a.ask === 'now' ? SIGNAL.alertNow : SIGNAL.alertTalk) : T.alert[a.risk === 'urgent' ? 'urgent' : 'strong']);

/** One alert: what happened, what to do first, who to call. Everything else is one tap away. */
function One({ a, read, run }: { a: Alert; read: (id: string) => void; run?: Run }) {
  const { say, lang } = useApp();
  const name = { name: a.name };
  const urgent = a.risk === 'urgent';
  return (
    <li data-testid="alert" data-risk={a.risk} className={`card overflow-hidden ${urgent ? 'border-red' : ''}`}>
      <div className={`px-5 py-4 sm:px-6 ${urgent ? 'bg-red-wash' : 'bg-teal-wash'}`}>
        <h2 className="text-[1.375rem]">{fill(say(title(a)), name)}</h2>
        <p className="mt-0.5 text-sm">{day(a.at, lang)}, {digits(time(a.at), lang)}</p>
        {a.practice && <p className="mt-1 text-sm font-semibold text-navy">{say(CHAT.rohan.practice)}</p>}
      </div>
      <div className="px-5 py-5 sm:px-6">
        <h3 className="font-head text-lg font-bold text-navy">{say(T.alertDo)}</h3>
        <ol className="mt-2 space-y-2.5">
          {(a.ask ? SIGNAL.steps : T.alertSteps).map((s, i) => <li key={s.en} className="grid grid-cols-[28px_minmax(0,1fr)]"><span className="font-head font-bold text-teal">{digits(i + 1, lang)}</span>{fill(say(s), name)}</li>)}
        </ol>
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {['child', 'police'].map((id, i) => {
            const c = CONTACTS.find((x) => x.id === id)!;
            return <a key={id} href={`tel:${c.tel}`} className={`btn ${urgent && i === 1 ? 'btn-red' : 'btn-line'}`}><Phone size={17} aria-hidden="true" />{digits(c.number, lang)} {say(c.name)}</a>;
          })}
        </div>
        {a.ask ? <p className="hint mt-4">{say(SIGNAL.noReason)}</p> : <details className="more mt-4 border-t border-line pt-1">
          <summary className="flex min-h-11 items-center justify-between font-semibold text-navy">{say(P.steps)}<ChevronDown size={18} className="turn" aria-hidden="true" /></summary>
          <h3 className="mt-1 mb-1.5 text-sm font-semibold text-navy">{say(T.alertSeen)}</h3>
          <BehaviourList seen={a.seen} />
          <p className="hint mt-3">{say(T.alertNot)}</p>
        </details>}
        {run && <CaseOf a={a} run={run} />}
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          {!a.read && <button type="button" className="btn btn-main" onClick={() => read(a.id)}>{say(T.alertRead)}</button>}
          <a href="#parents" className="link link-row text-sm">{say(T.alertWords)}</a>
        </div>
      </div>
    </li>
  );
}

type Run = Pick<ReturnType<typeof useAct>, 'act' | 'busy' | 'fault'>;

/** Who looks after an alert. Everyone who gets it sees the same card, so nobody has to guess. */
function CaseOf({ a, run: { act, busy, fault } }: { a: Alert; run: Run }) {
  const { say, lang } = useApp();
  const [text, setText] = useState('');
  const c = a.care;
  const C = CARE.care;
  const set = (state: 'taken' | 'done', note?: string) => act('care', { id: a.id, state, ...(note && { note }) });
  return (
    <div className="mt-4 rounded-(--radius-s) bg-paper p-4" data-testid="care">
      {c && <p className="flex items-center gap-2 font-semibold text-navy"><UserRoundCheck size={18} className="flex-none text-teal" aria-hidden="true" />{fill(say(c.state === 'done' ? C.sorted : C.taken), { name: c.name })}</p>}
      {c && c.notes.length > 0 && <ul className="mt-2 space-y-1.5 text-sm">{c.notes.map((n) => <li key={n.at}><strong className="font-semibold text-navy">{n.name}</strong> {n.text} <span className="who">{digits(time(n.at), lang)}</span></li>)}</ul>}
      <div className={`flex flex-wrap gap-2.5 ${c ? 'mt-3' : ''}`}>
        {c?.state !== 'taken' && <button type="button" className="btn btn-line" disabled={busy} onClick={() => void set('taken')}>{say(c ? C.again : C.take)}</button>}
        {c?.state === 'taken' && <button type="button" className="btn btn-line" disabled={busy} onClick={() => void set('done')}>{say(C.done)}</button>}
      </div>
      {c && (
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void set(c.state, text.trim()).then((r) => r && setText('')); }}>
          <input className="field min-w-0 flex-1 py-2" aria-label={say(C.note)} placeholder={say(C.note)} value={text} maxLength={300} onChange={(e) => setText(e.target.value)} autoComplete="off" />
          <button className="btn btn-line min-h-11 flex-none px-4 py-2" disabled={busy || !text.trim()}>{say(C.add)}</button>
        </form>
      )}
      <p className="hint mt-2.5">{c ? fill(say(C.hint), { name: a.name }) : say(C.none)}</p>
      <Problem fault={fault} />
    </div>
  );
}

/** `shared` holds the children whose alerts several people look after. */
export function AlertList({ alerts, read, run, shared = [] }: { alerts: Alert[]; read: (id: string) => void; run?: Run; shared?: string[] }) {
  const { say, lang } = useApp();
  // An alert that someone looks after stays open until it is sorted out.
  const live = (a: Alert) => !a.read || a.care?.state === 'taken';
  const fresh = alerts.filter(live);
  const old = alerts.filter((a) => !live(a));
  const helps = (a: Alert) => (shared.includes(a.about) ? run : undefined);
  return (
    <>
      {fresh.length > 0 && <ul className="flex flex-col gap-5">{fresh.map((a) => <One key={a.id} a={a} read={read} run={helps(a)} />)}</ul>}
      {old.length > 0 && (
        <section className={fresh.length ? 'mt-9' : ''}>
          <h2 className="text-h3">{say(P.older)}</h2>
          <ul className="rows mt-2" data-testid="older">
            {old.map((a) => (
              <li key={a.id}>
                <details className="more">
                  <summary className="flex min-h-14 items-center justify-between gap-4 py-2.5">
                    <span><span className="font-medium text-navy">{fill(say(title(a)), { name: a.name })}</span><span className="who block">{day(a.at, lang)}, {digits(time(a.at), lang)}. {say(T.alertWasRead)}{a.practice && ` ${say(CHAT.rohan.practice)}.`}</span></span>
                    <ChevronDown size={18} className="turn flex-none" aria-hidden="true" />
                  </summary>
                  <div className="pb-4">{a.ask ? <p className="hint">{say(SIGNAL.noReason)}</p> : <><BehaviourList seen={a.seen} /><p className="hint mt-3">{say(T.alertNot)}</p></>}{helps(a) && <CaseOf a={a} run={helps(a)!} />}</div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
