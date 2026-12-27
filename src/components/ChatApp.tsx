import { findService, type Service } from '../engine/check';
import { mentionsSelfHarm } from '../engine/detect';
import { talk } from '../engine/talk';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ChevronDown, CircleAlert, LockKeyhole, SendHorizontal, ShieldCheck, UserPlus } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { bandOf, CHAT as T, FAULTS, GUIDANCE, PATTERN } from '../content/family';
import { GUEST, NUDGES, PORTAL as P } from '../content/portal';
import { CARE } from '../content/business';
import { NOTICES, STAGE } from '../content/notices';
import { firstLink, readLink } from '../engine/link';
import { STAGES } from '../engine/pattern';
import { PRIORITY, SIGNS } from '../content/signs';
import { nudge, type Nudge } from '../engine/nudge';
import type { SignId } from '../engine/types';
import type { Client } from '../family/client';
import type { Contact, HomeView, ThreadView } from '../family/service';
import { faultOf, usePoll, type Fault } from '../family/use';
import { Avatar } from './Avatar';
import { LockButton, LockGate } from './Lock';
import { LOCK } from '../content/private';
import { day } from './Page';
import { RiskSteps } from './Pattern';

const SERIOUS: SignId[] = ['threat', 'meeting', 'sexual'];
const OPEN: Contact['state'][] = ['ok', 'blocked', 'gone'];
const EVERY = 3000;
const clock = (at: number) => new Date(at).toTimeString().slice(0, 5);
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

/** Words to take a yes back. They stay in the box until the student sends them. */
const REGRET = { en: 'I changed my mind. I will not do that.', ne: 'मैले मन फेरेँ। म त्यो गर्दिनँ।' };
const dangerous = (text: string) => {
  const link = firstLink(text);
  return Boolean(link && readLink(link)?.signs.some((s) => s.serious));
};

export function Problem({ fault }: { fault: Fault | null }) {
  const { say } = useApp();
  return fault && <p role="alert" className="problem"><CircleAlert size={18} aria-hidden="true" />{say(FAULTS[fault])}</p>;
}

interface Props {
  client: Client;
  home: HomeView;
  refresh: () => Promise<void>;
  /** Changes when something outside has sent a message, so the open chat asks at once. */
  stamp?: string;
  start?: string;
  /** The person who is typing, in the guided demo. */
  typing?: string | null;
  /** Told whether a chat is open, so a phone can give it the whole screen. */
  onOpen?: (open: boolean) => void;
  /** Opens help inside the portal. Without it, help is its own page. */
  onHelp?: () => void;
}

/** The messenger, with the check built in. The portals and the guided demo use the same one. */
export function ChatApp({ client, home, refresh, stamp = '', start, typing, onOpen, onHelp }: Props) {
  const { say } = useApp();
  const [open, setOpen] = useState<string | null>(start ?? null);
  const contact = home.contacts.find((c) => c.id === open && OPEN.includes(c.state));
  const inside = Boolean(contact);
  useEffect(() => onOpen?.(inside), [inside]);
  return (
    <div className="grid h-full min-h-0 grid-cols-1 bg-white md:grid-cols-[310px_minmax(0,1fr)]">
      <div className={`min-h-0 border-e border-line md:block ${contact ? 'hidden' : ''}`}>
        <People client={client} home={home} refresh={refresh} open={setOpen} on={contact?.id} />
      </div>
      {contact?.lock === 'shut' ? (
        <LockGate client={client} home={home} refresh={refresh} back={() => setOpen(null)} />
      ) : contact ? (
        <Thread key={contact.id} client={client} home={home} contact={contact} refresh={refresh} stamp={stamp} typing={typing === contact.id} onHelp={onHelp} back={() => setOpen(null)} />
      ) : (
        <div className="hidden place-items-center bg-paper p-10 text-center md:grid">
          <div className="max-w-[34ch]">
            <ShieldCheck size={34} strokeWidth={1.6} className="mx-auto text-teal" aria-hidden="true" />
            <p className="mt-3 font-head text-h3 font-bold text-navy">{say(P.pick)}</p>
            <p className="mt-1 text-sm text-quiet">{say(P.pickBody)}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function People({ client, home, refresh, open, on }: { client: Client; home: HomeView; refresh: () => Promise<void>; open: (id: string) => void; on?: string }) {
  const { say, lang } = useApp();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState(false);
  const rohan = async () => {
    setFault(null);
    try {
      const r = await client.call<{ id: string }>('demoAdd');
      await refresh();
      setAdding(false);
      open(r.id);
    } catch (e) {
      setFault(faultOf(e));
    }
  };
  const [fault, setFault] = useState<Fault | null>(null);
  const run = async (op: string, body: Record<string, unknown>) => {
    setFault(null);
    try {
      await client.call(op, body);
      await refresh();
      return true;
    } catch (e) {
      setFault(faultOf(e));
      return false;
    }
  };
  const add = async (e: FormEvent) => {
    e.preventDefault();
    setNote(false);
    if (await run('contactAdd', { username: name })) {
      setName('');
      setNote(true);
    }
  };
  const list = [...home.contacts].sort((a, b) => Number(b.state === 'answer') - Number(a.state === 'answer') || (b.last?.at ?? 0) - (a.last?.at ?? 0));
  const shut = async () => {
    if (await run('lockShut', {})) open('');
  };
  const Title = on ? 'h2' : 'h1';
  const shown = adding || home.contacts.length === 0;
  return (
    <div className="h-full overflow-y-auto">
      <div className="flex items-center justify-between py-3 pr-3 pl-5">
        <Title className="text-[1.5rem]">{say(home.me.child ? P.chats : P.messages)}{home.me.child && <span className="block font-body text-sm font-normal tracking-normal text-quiet" data-testid="whose">{home.me.name}</span>}</Title>
        <button type="button" aria-expanded={shown} aria-label={say(P.newChat)} onClick={() => setAdding(!adding)} className="grid size-11 place-items-center rounded-full text-navy hover:bg-mist"><UserPlus size={21} aria-hidden="true" /></button>
      </div>
      {shown && (
        <form onSubmit={add} className="mx-3 mb-3 rounded-(--radius-s) bg-paper p-4">
          {home.contacts.length === 0 && <p className="mb-3 text-sm">{say(T.none)}</p>}
          <label className="label text-sm">
            {say(T.add)}
            <input className="field mt-1.5 py-2.5 font-normal" value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="none" autoComplete="off" spellCheck={false} maxLength={20} />
          </label>
          <button className="btn btn-main mt-2 min-h-11 w-full py-2" disabled={!name.trim()}>{say(T.addButton)}</button>
          <div role="status" className="text-sm">{note && <p className="mt-2">{say(T.added)}</p>}</div>
        </form>
      )}
      {!home.contacts.some((c) => c.demo) && (
        <button type="button" onClick={() => void rohan()} className="mx-3 mb-3 flex w-[calc(100%-24px)] items-center gap-3 rounded-(--radius-s) border border-dashed border-[#9aa6ab] px-3 py-2.5 text-start hover:border-navy hover:bg-paper">
          <Avatar name="Rohan" size={44} />
          <span className="min-w-0 leading-snug"><strong className="block font-semibold text-navy">{say(T.rohan.add)}</strong><span className="text-sm text-quiet">{say(T.rohan.addBody)}</span></span>
        </button>
      )}
      <div className="px-5"><Problem fault={fault} /></div>
      {home.quietUntil && <p className="mx-3 mb-3 rounded-(--radius-s) bg-teal-wash px-4 py-3 text-sm" data-testid="quiet-now">{fill(say(CARE.quietNow), { time: digits(clock(home.quietUntil), lang) })}</p>}
      {list.some((c) => c.lock === 'open') && <button type="button" onClick={() => void shut()} className="link link-row px-5 text-sm"><LockKeyhole size={16} aria-hidden="true" />{say(LOCK.shut)}</button>}
      <ul className="px-2 pb-4">
        {list.map((c) => {
          if (c.lock === 'shut') {
            return (
              <li key={c.id}>
                <button type="button" aria-current={c.id === on ? 'true' : undefined} onClick={() => open(c.id)} className={`flex w-full items-center gap-3 rounded-(--radius-s) px-3 py-2.5 text-start ${c.id === on ? 'bg-teal-wash' : 'hover:bg-paper'}`}>
                  <span className="grid size-12 flex-none place-items-center rounded-full bg-mist text-quiet"><LockKeyhole size={20} aria-hidden="true" /></span>
                  <span className="leading-snug"><strong className="block font-semibold text-navy">{say(LOCK.chat)}</strong><span className="text-sm text-quiet">{say(LOCK.tap)}</span></span>
                </button>
              </li>
            );
          }
          const risky = c.state === 'ok' && (c.risk === 'strong' || c.risk === 'urgent');
          const fresh = c.state === 'ok' && c.last && !c.last.me && !c.last.read && c.id !== on;
          return (
            <li key={c.id}>
              {c.state === 'answer' ? (
                <div className="my-1 rounded-(--radius-s) border border-line px-3 py-3">
                  <div className="flex items-center gap-3"><Avatar name={c.name} /><p className="min-w-0 leading-snug"><strong className="block font-semibold text-navy">{c.name} <span className="who font-normal">@{c.username}</span></strong><span className="text-sm">{say(T.state.answer)}</span></p></div>
                  {c.like && <p role="alert" className="mt-2 rounded-(--radius-s) bg-red-wash px-3 py-2.5 text-sm font-semibold text-red-dark" data-testid="alike">{fill(say(STAGE.alike), { name: c.like })}</p>}
                  <p className="mt-2 text-sm">{say(T.askHint)}</p>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button type="button" className="btn btn-line min-h-11 px-3 py-2" onClick={() => void run('contactAnswer', { id: c.id, yes: false })}>{say(T.decline)}</button>
                    <button type="button" className="btn btn-line min-h-11 px-3 py-2" onClick={() => void run('contactAnswer', { id: c.id, yes: true })}>{say(T.accept)}</button>
                  </div>
                </div>
              ) : (
                <button type="button" disabled={!OPEN.includes(c.state)} aria-current={c.id === on ? 'true' : undefined} onClick={() => open(c.id)} className={`flex w-full items-center gap-3 rounded-(--radius-s) px-3 py-2.5 text-start ${c.id === on ? 'bg-teal-wash' : 'enabled:hover:bg-paper'}`}>
                  <Avatar name={c.name} size={48} dot={risky ? 'red' : undefined} />
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="flex items-baseline justify-between gap-2">
                      <strong className="truncate font-semibold text-navy">{c.name}{c.demo && <DemoTag />}</strong>
                      {c.last && <span className="flex-none text-xs text-quiet">{digits(clock(c.last.at), lang)}</span>}
                    </span>
                    <span className="flex items-center justify-between gap-2 text-sm">
                      <span className={`truncate ${fresh ? 'font-semibold text-navy' : 'text-quiet'}`}>
                        {c.state !== 'ok' ? say(T.state[c.state]) : risky ? <span className="font-semibold text-red-dark">{say(PATTERN.risk[c.risk].name)}</span> : c.last ? c.last.text : c.family ? say(T.family) : `@${c.username}`}
                      </span>
                      {fresh && <span className="size-2.5 flex-none rounded-full bg-teal" aria-hidden="true" />}
                    </span>
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Thread({ client, home, contact, refresh, back, stamp, typing: writes, onHelp }: { client: Client; home: HomeView; contact: Contact; refresh: () => Promise<void>; back: () => void; stamp: string; typing?: boolean; onHelp?: () => void }) {
  const { say, lang } = useApp();
  const { data, fault, again } = usePoll(() => client.call<ThreadView>('thread', { id: contact.id }), EVERY, contact.id + stamp);
  // A new stamp asks at once. Until the answer comes, the last view stays, so nothing flickers.
  const last = useRef<ThreadView | null>(null);
  if (data) last.current = data;
  const view = last.current;
  const [text, setText] = useState('');
  const [ask, setAsk] = useState<Nudge | null>(null);
  const [service, setService] = useState<Service | null>(null);
  const [writing, setWriting] = useState(false);
  const typing = writes || writing;
  useEffect(() => {
    if (contact.demo) void findService().then(setService);
  }, [contact.demo]);
  const [stopped, setStopped] = useState<Fault | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const count = view?.messages.length ?? 0;
  useEffect(() => {
    if (end.current) end.current.scrollTop = end.current.scrollHeight;
  }, [count, view?.pattern.risk, typing]);
  // The warning opens under the messages, or the phone turns: the newest message stays in view.
  useEffect(() => {
    const box = end.current;
    if (!box) return;
    let atEnd = true;
    let last = box.scrollTop;
    // Only scrolling up lets go of the end. A change of size alone must not.
    const seen = () => {
      if (box.scrollHeight - box.scrollTop - box.clientHeight < 80) atEnd = true;
      else if (box.scrollTop < last) atEnd = false;
      last = box.scrollTop;
    };
    const watch = new ResizeObserver(() => { if (atEnd) box.scrollTop = box.scrollHeight; });
    box.addEventListener('scroll', seen);
    watch.observe(box);
    return () => {
      box.removeEventListener('scroll', seen);
      watch.disconnect();
    };
  }, [contact.id]);

  const act = async (op: string, body: Record<string, unknown>) => {
    setStopped(null);
    try {
      await client.call(op, body);
      await Promise.all([again(), refresh()]);
      return true;
    } catch (e) {
      setStopped(faultOf(e));
      return false;
    }
  };
  const send = async (sure = false) => {
    const now = text.trim();
    if (!now) return;
    const why = sure || contact.family ? null : nudge(now);
    setAsk(why);
    if (why) return;
    setText('');
    const voice = contact.demo && service && !mentionsSelfHarm(now) ? view?.messages ?? [] : null;
    if (!(await act('send', { id: contact.id, text: now, ...(voice && { wait: true }) }))) {
      setText(now);
      return;
    }
    if (!voice || view?.mood === 'stranger') return;
    // Rohan the friend answers through the AI, and with one of his own lines when it does not.
    setWriting(true);
    const said = await talk('rohan', [...voice.map(({ me, text }) => ({ me, text })), { me: true, text: now }]).catch(() => null);
    setWriting(false);
    await act('demoSay', { id: contact.id, ...(said ? { text: said.slice(0, 900) } : { answer: now }) });
  };

  const risk = view?.pattern.risk ?? 'none';
  const messages = view?.messages ?? [];
  const flagged = [...messages].reverse().find((m) => m.signs.length);
  const lead = PRIORITY.find((s) => flagged?.signs.includes(s));
  // A threat gets no reply, so no words are offered for it.
  const sayNo = contact.state === 'ok' && lead && lead !== 'threat' && risk !== 'urgent' ? () => { setText(SIGNS[lead].reply[lang === 'ne' ? 'rn' : 'en']); setAsk(null); box.current?.focus(); } : undefined;
  const rohan = (body: Record<string, unknown>) => act('demoSay', { id: contact.id, ...body });
  const guard = (side: boolean) => <Guard home={home} contact={contact} view={view} sayNo={sayNo} onHelp={onHelp} side={side} />;

  return (
    <div className="grid h-full min-h-0 min-w-0 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px]">
      <div className="flex min-h-0 min-w-0 flex-col">
        <header className="flex items-center gap-3 border-b border-line px-3 py-2.5 max-[389px]:gap-1.5 md:px-5">
          <button type="button" onClick={back} aria-label={say(T.back)} className="-ml-1 grid size-11 flex-none place-items-center rounded-full hover:bg-mist md:hidden"><ArrowLeft size={21} aria-hidden="true" /></button>
          <span className="flex-none max-[389px]:hidden"><Avatar name={contact.name} size={40} /></span>
          <div className="min-w-0 flex-1 leading-tight">
            <h1 className="truncate text-lg tracking-tight!">{contact.name}{contact.demo && <DemoTag />}</h1>
            <p className="flex items-center gap-1.5 text-xs text-quiet">{typing ? say(P.typing) : <><ShieldCheck size={14} className="flex-none text-teal" aria-hidden="true" /><span className="truncate">{say(P.watching)}</span></>}</p>
          </div>
          <LockButton client={client} home={home} contact={contact} refresh={refresh} />
          {contact.state !== 'gone' && (
            <button type="button" className="min-h-11 rounded-full px-3 text-sm font-semibold text-quiet hover:bg-mist hover:text-navy" onClick={() => void act('contactBlock', { id: contact.id, on: contact.state !== 'blocked' })}>
              {say(contact.state === 'blocked' ? T.unblock : T.block)}
            </button>
          )}
        </header>

        <div ref={end} className="min-h-0 flex-1 overflow-y-auto bg-paper px-3 py-4 md:px-6" tabIndex={0} role="log" aria-label={contact.name}>
          <p className="who mb-3 text-center">{say(T.kept)}</p>
          {view && count === 0 && <p className="text-center text-sm text-quiet">{say(T.empty)}</p>}
          <ol>
            {messages.map((m, i) => {
              const red = m.signs.some((s) => SERIOUS.includes(s));
              const next = messages[i + 1];
              const newDay = !i || !sameDay(messages[i - 1].at, m.at);
              const ends = !next || next.me !== m.me || !sameDay(m.at, next.at);
              return (
                <li key={m.id} className={ends ? 'turn-end mb-3' : 'mb-1'}>
                  {newDay && <p className="who my-3 text-center font-semibold">{sameDay(m.at, Date.now()) ? say(P.today) : day(m.at, lang)}</p>}
                  <p className={`bubble ${m.me ? 'bubble-me' : ''} ${m.signs.length ? (red ? 'bubble-red' : 'bubble-flag') : ''}`}>{m.text}</p>
                  {m.signs.length > 0 && <p className={`mt-1 mb-2 pl-3 text-xs font-semibold ${red ? 'text-red-dark' : 'text-teal-dark'}`}>{m.signs.map((s) => say(SIGNS[s].name)).join(', ')}</p>}
                  {!m.me && dangerous(m.text) && <p role="alert" className="mt-1 mb-2 max-w-[460px] pl-3 text-xs font-semibold text-red-dark" data-testid="bad-link">{say(STAGE.link)}</p>}
                  {ends && <p className={`who mt-0.5 px-3 ${m.me ? 'text-end' : ''}`}>{digits(clock(m.at), lang)}</p>}
                </li>
              );
            })}
          </ol>
          {typing && <p className="bubble typing" aria-hidden="true"><span /><span /><span /></p>}
        </div>

        {view?.yes && !view.selfHarm && (
          <div role="status" className="border-t border-line bg-navy px-5 py-3.5 text-sm text-white" data-testid="yes">
            <p className="font-semibold">{say(NOTICES.yes)}</p>
            <p className="mt-0.5 text-on-navy">{say(view.yes === 'sexual' || view.yes === 'meeting' || view.yes === 'money_codes' ? NOTICES.yesBody[view.yes] : NOTICES.yesBody.other)}</p>
            <button type="button" className="mt-2 min-h-11 rounded-full bg-white px-4 text-sm font-semibold text-navy" onClick={() => { setText(REGRET[lang === 'ne' ? 'ne' : 'en']); box.current?.focus(); }}>{say(P.takeBack)}</button>
          </div>
        )}
        {view?.selfHarm && (
          <p role="alert" className="border-t border-line bg-teal-wash px-5 py-3 text-sm text-navy">{say(T.hurt)} <a className="font-semibold underline" href="tel:1166">{digits(1166, lang)}</a></p>
        )}
        {risk !== 'none' && <div className="max-h-[50%] overflow-y-auto border-t border-line xl:hidden">{guard(false)}</div>}

        {ask && (
          <div role="alert" className="border-t border-line bg-white px-4 py-3 md:px-5">
            <p className="text-[1rem] font-medium text-navy">{say(NUDGES[ask])}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn btn-main min-h-11 px-4 py-2" onClick={() => { setAsk(null); box.current?.focus(); }}>{say(P.change)}</button>
              <button type="button" className="btn btn-line min-h-11 px-4 py-2" onClick={() => void send(true)}>{say(P.sendAnyway)}</button>
            </div>
          </div>
        )}
        {contact.demo && contact.state === 'ok' && <RohanSays say={rohan} service={service} />}
        {contact.state === 'ok' ? (
          <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-center gap-2 border-t border-line bg-white p-3 md:px-5">
            <input ref={box} aria-label={say(T.write)} placeholder={say(T.write)} className="field min-w-0 flex-1 rounded-full bg-paper px-5 py-2.5" value={text} maxLength={1000} onChange={(e) => { setText(e.target.value); setAsk(null); }} autoComplete="off" />
            <button className="btn btn-main size-12 flex-none rounded-full p-0" disabled={!text.trim()} aria-label={say(T.send)}><SendHorizontal size={20} aria-hidden="true" /></button>
          </form>
        ) : (
          <p className="border-t border-line px-5 py-4 text-sm text-quiet">{say(T.state[contact.state])}</p>
        )}
        {(stopped ?? fault) && <div className="bg-white px-5 pb-3"><Problem fault={stopped ?? fault} /></div>}
      </div>
      <aside className="hidden min-h-0 overflow-y-auto border-s border-line bg-white xl:block" aria-label={say(T.guard)}>{guard(true)}</aside>
    </div>
  );
}

const DemoTag = () => <span className="ml-2 rounded-full bg-mist px-2 py-0.5 align-middle font-body text-xs font-semibold tracking-normal text-quiet">{useApp().say(T.rohan.tag)}</span>;

/** Rohan writes when asked: as a friend who jokes, as a stranger who pushes, or in your own words. */
function RohanSays({ say: write, service }: { say: (body: Record<string, unknown>) => Promise<boolean>; service: Service | null }) {
  const { say } = useApp();
  const [own, setOwn] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (body: Record<string, unknown>) => {
    setBusy(true);
    const ok = await write(body);
    setBusy(false);
    return ok;
  };
  const chip = 'min-h-11 rounded-full border border-[#9aa6ab] bg-white px-3 text-sm font-semibold whitespace-nowrap text-navy max-[374px]:px-2 max-[374px]:text-xs short:px-2 short:text-xs hover:border-navy disabled:text-quiet';
  return (
    <div className="border-t border-line bg-mist px-3 pt-0.5 pb-2.5 md:px-5 short:flex short:flex-row-reverse short:items-center short:justify-between short:gap-2 short:py-1 short:has-[form]:flex-wrap" data-testid="rohan">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-quiet short:sr-only">{service ? say(T.rohan.titleAi) : say(T.rohan.title)}</p>
        <button type="button" className="link min-h-11 flex-none text-sm short:order-last" disabled={busy} onClick={() => void run({ again: true })}>{say(T.rohan.again)}</button>
      </div>
      <div className="flex flex-wrap gap-1.5 max-[374px]:gap-1">
        <button type="button" className={chip} disabled={busy} onClick={() => void run({ as: 'friend' })}>{say(T.rohan.friend)}</button>
        <button type="button" className={chip} disabled={busy} onClick={() => void run({ as: 'stranger' })}>{say(T.rohan.stranger)}</button>
        <button type="button" className={chip} aria-expanded={own} onClick={() => setOwn(!own)}>{say(T.rohan.own)}</button>
      </div>
      {own && (
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = text.trim(); if (t) void run({ text: t }).then((ok) => ok && setText('')); }}>
          <input className="field min-w-0 flex-1 py-2" aria-label={say(T.rohan.write)} placeholder={say(T.rohan.write)} value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} autoComplete="off" />
          <button className="btn btn-line min-h-11 flex-none px-4 py-2" disabled={busy || !text.trim()}>{say(T.send)}</button>
        </form>
      )}
    </div>
  );
}

/** How far a chat has gone, from getting close to a threat. */
function Path({ stages }: { stages: ThreadView['stages'] }) {
  const { say } = useApp();
  return (
    <div className="mb-4" data-testid="path">
      <p className="text-sm font-semibold text-navy">{say(STAGE.title)}</p>
      <ol className="mt-1.5 flex flex-wrap gap-1.5">
        {STAGES.map((s) => {
          const on = stages.includes(s);
          return <li key={s} className={`rounded-full px-3 py-1 text-xs font-semibold ${on ? (s === 'threat' || s === 'demand' ? 'bg-red text-white' : 'bg-navy text-white') : 'border border-line text-quiet'}`}>{say(STAGE.names[s])}{on && <span className="sr-only"> ✓</span>}</li>;
        })}
      </ol>
    </div>
  );
}

/** What the check sees in this chat. Beside the chat on a wide screen, above the message box on a phone. */
function Guard({ home, contact, view, sayNo, onHelp, side }: { home: HomeView; contact: Contact; view: ThreadView | null; sayNo?: () => void; onHelp?: () => void; side: boolean }) {
  const { say } = useApp();
  const [more, setMore] = useState(false);
  const risk = view?.pattern.risk ?? 'none';
  const urgent = risk === 'urgent';
  const strong = urgent || risk === 'strong';
  const tellsParent = home.alertsTo && !contact.family;
  const wide = side || more;
  const rest: ReactNode = view && risk !== 'none' && (
    <>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm marker:text-teal">{view.pattern.seen.map((s) => <li key={s.behaviour}>{say(PATTERN.behaviour[s.behaviour].name)}</li>)}</ul>
      <h3 className="mt-5 text-base">{say(GUIDANCE.title)}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm marker:text-teal">{GUIDANCE.tips[bandOf(home.me.age)].map((g) => <li key={g.en}>{say(g)}</li>)}</ul>
    </>
  );
  return (
    <section role={side ? undefined : 'status'} data-testid={risk === 'none' ? undefined : 'guard'} data-risk={risk} className={`${side ? 'min-h-full px-5 py-5' : 'px-4 py-3 md:px-5 short:flex short:flex-wrap short:items-center short:gap-x-3 short:py-1.5'} ${urgent ? 'bg-red-wash' : strong ? 'bg-teal-wash' : 'bg-white'}`}>
      <div className={`flex items-start justify-between gap-3 ${side ? '' : 'short:flex-1 short:items-center'}`}>
        <div className="min-w-0 flex-1">
          {side && <div className="mb-3"><RiskSteps risk={risk} /></div>}
          {side && view && view.stages.length > 0 && !contact.family && <Path stages={view.stages} />}
          <h2 className="text-lg">{risk === 'none' ? say(view?.pattern.friends ? GUEST.friends : view?.stages.length ? STAGE.early : P.fine) : say(PATTERN.risk[risk].name)}</h2>
        </div>
        {!side && <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="inline-flex min-h-11 flex-none items-center gap-1 text-sm font-semibold text-navy">{say(more ? T.close : T.why)}<ChevronDown size={17} className={more ? 'rotate-180' : ''} aria-hidden="true" /></button>}
      </div>
      {risk === 'none' ? <p className="mt-1.5 text-sm text-quiet">{say(view?.pattern.friends ? GUEST.friendsBody : view?.stages.length ? STAGE.first : P.fineBody)}</p> : (
        <>
          {strong && <p className={`mt-0.5 text-sm ${side ? '' : 'short:sr-only'}`}>{tellsParent ? fill(say(T.sent), { name: home.alertsTo!.name }) : say(T.noOne)}</p>}
          <div className={`mt-2.5 flex flex-wrap gap-2 ${side ? 'flex-col' : 'short:mt-0'}`}>
            {sayNo && <button type="button" className="btn btn-main min-h-11 px-4 py-2" onClick={sayNo}>{say(P.sayNo)}</button>}
            {strong && <a href="#help" onClick={onHelp && ((e) => { e.preventDefault(); onHelp(); })} className={`btn min-h-11 px-4 py-2 ${urgent ? 'btn-red' : 'btn-line'}`}>{say(T.help)}</a>}
          </div>
          {wide && !side && view && <div className="mt-3"><Path stages={view.stages} /></div>}
          {wide && rest}
        </>
      )}
      {side && <p className="who mt-6 border-t border-line pt-4">{home.alertsTo ? fill(say(T.on), { name: home.alertsTo.name }) : say(T.off)}</p>}
    </section>
  );
}
