import { useEffect, useRef, useState } from 'react';
import { Bell, HeartHandshake, KeyRound, Lightbulb, MessageCircleQuestionMark, MessageSquareWarning, RotateCcw, TriangleAlert, UserRoundCheck, type LucideIcon } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { CARE } from '../content/business';
import { bandOf } from '../content/family';
import { AWARE, NOTICES as T } from '../content/notices';
import type { Client } from '../family/client';
import type { HomeView, Note, NoteKind } from '../family/service';
import { useAct } from './Family';
import { note as toast, Sheet } from './Kit';
import { day } from './Page';

const ICON: Record<NoteKind, LucideIcon> = { today: MessageCircleQuestionMark, aware: Lightbulb, yes: RotateCcw, word: MessageSquareWarning, signin: KeyRound, unanswered: TriangleAlert, case: UserRoundCheck };
const LOUD: NoteKind[] = ['yes', 'unanswered'];

/** The words for one notice. They depend on who reads it, never on what somebody wrote in a chat. */
export function useNotice(home: HomeView) {
  const { say, lang } = useApp();
  const parent = !home.me.child && home.children.length + home.helping.length > 0;
  return (n: Note): { title: string; body: string } => {
    const f = { name: n.name ?? '', n: digits(n.n ?? 0, lang), device: n.device ?? '' };
    if (n.kind === 'today') {
      const some = (n.n ?? 0) > 0;
      const body = parent ? (some ? (n.n === 1 ? T.today.parent1 : T.today.parentN) : T.today.parent0) : some ? T.today.childN : T.today.child0;
      return { title: say(T.ask), body: `${fill(say(body), f)} ${say(T.safety)}` };
    }
    if (n.kind === 'aware') {
      const list = AWARE[parent ? 'parent' : bandOf(home.me.age)];
      return { title: say(T.aware), body: say(list[(n.n ?? 0) % list.length]) };
    }
    if (n.kind === 'yes') return { title: say(T.yes), body: say(n.sign === 'sexual' || n.sign === 'meeting' || n.sign === 'money_codes' ? T.yesBody[n.sign] : T.yesBody.other) };
    if (n.kind === 'word') return { title: say(T.word), body: home.me.child ? say(T.wordMine) : fill(say(T.wordBody), f) };
    if (n.kind === 'signin') return { title: fill(say(T.signin), f), body: fill(say(T.signinBody), f) };
    if (n.kind === 'unanswered') return { title: fill(say(T.unanswered), f), body: say(T.unansweredBody) };
    return { title: fill(say(n.done ? T.sorted : T.taken), f), body: home.me.child ? say(T.takenMine) : say(T.takenBody) };
  };
}

const allowed = () => typeof Notification !== 'undefined' && Notification.permission === 'granted';

/** Shows each new notice and alert once: inside the page, and on the device when that is allowed. */
function useArrivals(home: HomeView) {
  const { say } = useApp();
  const words = useNotice(home);
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = [...home.notes, ...home.alerts].map((x) => x.id);
    const before = known.current;
    known.current = new Set([...(before ?? []), ...ids]);
    if (!before) return;
    const fresh = home.notes.filter((n) => n.fresh && !before.has(n.id));
    const alert = home.alerts.some((a) => !a.read && !before.has(a.id));
    const top = fresh.find((n) => LOUD.includes(n.kind)) ?? fresh[0];
    if (top) toast(`${words(top).title}. ${top.kind === 'today' || top.kind === 'aware' ? '' : words(top).body}`.trim());
    if ((top || alert) && document.visibilityState === 'hidden' && allowed()) {
      try {
        new Notification('Sajag', { body: say(T.generic), tag: 'sajag' });
      } catch {
        /* Some phones allow this only from an installed app. */
      }
    }
  });
}

export function Bells({ client, home, refresh, toHelp }: { client: Client; home: HomeView; refresh: () => Promise<void>; toHelp: () => void }) {
  const { say, lang } = useApp();
  const [open, setOpen] = useState(false);
  const words = useNotice(home);
  useArrivals(home);
  const count = home.notes.filter((n) => n.fresh).length;
  const shut = () => {
    setOpen(false);
    if (count) void client.call('notesSeen').then(refresh, () => {});
  };
  return (
    <>
      <button type="button" aria-label={fill(say(T.open), { n: digits(count, lang) })} onClick={() => setOpen(true)} className="relative grid size-11 flex-none place-items-center rounded-full text-navy hover:bg-mist" data-testid="bell">
        <Bell size={21} aria-hidden="true" />
        {count > 0 && <span aria-hidden="true" className="absolute top-1 right-0.5 min-w-5 rounded-full bg-red px-1 text-center text-xs leading-5 font-semibold text-white">{digits(count, lang)}</span>}
      </button>
      <Sheet open={open} onClose={shut} title={say(T.title)} close={say(T.close)}>
        {home.notes.length === 0 ? <p className="mt-3">{say(T.none)}</p> : (
          <ul className="mt-3 flex flex-col gap-2.5" data-testid="notes">
            {home.notes.map((n) => {
              const { title, body } = words(n);
              const Icon = ICON[n.kind];
              return (
                <li key={n.id} data-kind={n.kind} className={`grid grid-cols-[28px_minmax(0,1fr)] rounded-(--radius-s) px-4 py-3.5 ${LOUD.includes(n.kind) ? 'bg-red-wash' : n.fresh ? 'bg-teal-wash' : 'bg-paper'}`}>
                  <Icon size={19} strokeWidth={1.9} className={`mt-0.5 ${LOUD.includes(n.kind) ? 'text-red-dark' : 'text-teal-dark'}`} aria-hidden="true" />
                  <div className="text-sm">
                    <p className="font-semibold text-navy">{title}</p>
                    <p className="mt-0.5">{body}</p>
                    {(n.kind === 'yes' || (n.kind === 'today' && home.me.child && (n.n ?? 0) > 0)) && <button type="button" className="link min-h-11" onClick={() => { shut(); toHelp(); }}>{say(T.yesHow)}</button>}
                    <p className="who mt-1">{day(n.at, lang)}, {digits(new Date(n.at).toTimeString().slice(0, 5), lang)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Sheet>
    </>
  );
}

/** The question of the day. Answering it is always possible, not only in the evening. */
export function CheckIn({ home, onYes }: { home: HomeView; onYes: () => void }) {
  const { say, lang } = useApp();
  const [thanks, setThanks] = useState(false);
  const line = (t: HomeView['today'][number]) => (t.risky ? fill(say(T.chatsToday), { n: digits(t.got, lang), s: digits(t.risky, lang) }) : t.got === 1 ? say(T.oneToday) : t.got ? fill(say(T.quietToday), { n: digits(t.got, lang) }) : say(T.noneToday));
  const child = home.me.child;
  return (
    <section className="rounded-(--radius-m) bg-navy px-5 py-5 text-white sm:px-7 sm:py-6" data-testid="today">
      <h2 className="text-[1.375rem] text-white! sm:text-[1.625rem]">{say(T.ask)}</h2>
      <p className="mt-1 text-sm text-on-navy">{say(T.safety)}</p>
      <ul className="mt-4 flex flex-col gap-2">
        {home.today.map((t) => (
          <li key={t.id} className="flex items-start gap-3 rounded-(--radius-s) bg-navy-2 px-4 py-3">
            <span className={`mt-1.5 size-2.5 flex-none rounded-full ${t.risky ? 'bg-[#f0a39b]' : 'bg-[#6fc0ba]'}`} aria-hidden="true" />
            <span className="min-w-0 text-[1rem] leading-snug">{!child && <strong className="block font-semibold">{t.name}</strong>}<span className={child ? '' : 'text-sm text-on-navy'}>{line(t)}</span>{t.practice && <span className="block text-xs text-on-navy">{say(CARE.practice)}</span>}</span>
          </li>
        ))}
      </ul>
      {child && (
        <div className="mt-4 flex flex-wrap gap-2.5">
          {thanks ? <p role="status" className="text-sm">{say(T.thanks)}</p> : (
            <>
              <button type="button" className="btn btn-main" onClick={onYes}><HeartHandshake size={18} aria-hidden="true" />{say(T.something)}</button>
              <button type="button" className="btn border-[#6d808c] text-white" onClick={() => setThanks(true)}>{say(T.fine)}</button>
            </>
          )}
        </div>
      )}
    </section>
  );
}

/** Asks the browser's push service for an address, when this server has keys for it. */
async function subscribe(client: Client) {
  if (!client.push || !('serviceWorker' in navigator)) return;
  const worker = await navigator.serviceWorker.ready;
  const sub = await worker.pushManager?.subscribe({ userVisibleOnly: true, applicationServerKey: client.push });
  if (sub) await client.call('pushAdd', { endpoint: sub.endpoint });
}

export function NoticeSettings({ client, home, refresh }: { client: Client; home: HomeView; refresh: () => Promise<void> }) {
  const { say, lang } = useApp();
  const { act, busy } = useAct(client, refresh);
  const [on, setOn] = useState(allowed);
  const [bad, setBad] = useState(false);
  const zone = -new Date().getTimezoneOffset();
  const ask = async () => {
    const answer = typeof Notification === 'undefined' ? 'denied' : await Notification.requestPermission().catch(() => 'denied');
    setOn(answer === 'granted');
    setBad(answer !== 'granted');
    if (answer === 'granted') await subscribe(client).catch(() => {});
  };
  return (
    <section data-testid="notice-settings">
      <h2 className="text-[1.5rem]">{say(T.settings)}</h2>
      <div className="rows mt-3">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-3.5">
          <label className="flex min-w-0 flex-[1_1_210px] items-center justify-between gap-5"><span className="font-semibold text-navy">{say(T.daily)}<span className="block text-sm font-normal text-ink">{say(T.ask)}</span></span>
            <input type="checkbox" className="switch" checked={home.me.daily} disabled={busy} onChange={(e) => void act('notices', { on: e.target.checked, zone })} /></label>
          {home.me.daily && (
            <select aria-label={say(T.at)} className="field min-h-11 w-auto py-2" value={home.me.noticeAt} disabled={busy} onChange={(e) => void act('notices', { at: Number(e.target.value), zone })}>
              {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{digits(`${String(h).padStart(2, '0')}:00`, lang)}</option>)}
            </select>
          )}
        </div>
        <label className="flex items-center justify-between gap-5 py-3.5"><span className="font-semibold text-navy">{say(T.browser)}<span className="block text-sm font-normal text-ink">{say(client.push ? T.browserPush : T.browserBody)}</span></span>
          <input type="checkbox" className="switch" checked={on} disabled={on} onChange={() => void ask()} /></label>
      </div>
      {bad && <p role="status" className="mt-2 text-sm">{say(T.browserNo)}</p>}
    </section>
  );
}
