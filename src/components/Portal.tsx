import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Baby, ChevronDown, House, LayoutGrid, LifeBuoy, LogOut, MessageCircle, Settings, ShieldCheck, Users, type LucideIcon } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { FAMILY as T, bandOf } from '../content/family';
import { NAV, PORTAL as P } from '../content/portal';
import type { Client } from '../family/client';
import type { HomeView } from '../family/service';
import { Help } from '../pages/Help';
import { quickExit } from '../session';
import { AlertList } from './Alerts';
import { ChatApp } from './ChatApp';
import { CARE, PLANS } from '../content/business';
import { ChildCard, covers, type Extra } from './ChildCard';
import { Bells, CheckIn, NoticeSettings } from './Notices';
import { Erase, Security } from './Security';
import { Week } from './Week';
import { ToolList } from '../pages/More';
import { AddChild, Gate, Helping, Own, Sent, SwitchPortal, Trusted, useAct } from './Family';
import { Sheet } from './Kit';
import { Signal } from './Signal';
import { LOCKED } from '../content/private';
import { Tips } from './Pattern';
import { LanguageSwitch, Logo } from './Shell';

export type Side = 'child' | 'parent';
export type Tab = 'chats' | 'safety' | 'help' | 'alerts' | 'children' | 'tools' | 'settings';
const TABS: Record<Side, [Tab, (typeof P)['chats'], LucideIcon][]> = {
  child: [['chats', P.chats, MessageCircle], ['safety', P.safety, ShieldCheck], ['tools', P.tools, LayoutGrid], ['help', P.help, LifeBuoy]],
  parent: [['alerts', P.alerts, House], ['children', P.children, Users], ['chats', P.messages, MessageCircle], ['tools', P.tools, LayoutGrid], ['settings', P.settings, Settings]],
};

/** Where each person was, so that a visit to a tool page does not lose the place. In memory only. */
const places = new Map<string, Tab>();

interface Props {
  client: Client;
  home: HomeView;
  refresh: () => Promise<void>;
  leave: () => Promise<void>;
  showCode: (c: string) => void;
  /** Only the made-up family switches with one tap. Everyone else needs the parent's password. */
  onSwitch?: (to: Side) => void;
  first?: Tab;
  /** The child whose weekly report is open at the start. */
  startWeek?: string;
  chat?: { stamp: string; start?: string; typing?: string | null };
  /** The guided demo's caption, below everything. */
  children?: ReactNode;
  notice?: string;
}

export function Portal({ client, home, refresh, leave, showCode, onSwitch, first, startWeek, chat, children, notice }: Props) {
  const { say, t, lang } = useApp();
  const side: Side = home.me.child ? 'child' : 'parent';
  const [tab, setTab] = useState<Tab>(first ?? (onSwitch ? undefined : places.get(home.me.id)) ?? TABS[side][0][0]);
  const [switching, setSwitching] = useState(false);
  useEffect(() => { if (!onSwitch) places.set(home.me.id, tab); }, [tab, home.me.id, onSwitch]);
  const switched = async () => {
    places.clear();
    await leave();
  };
  // A link to the messenger works while the portal is already open.
  useEffect(() => {
    if (first) setTab(first);
  }, [first]);
  const [inChat, setInChat] = useState(false);
  const [week, setWeek] = useState<string | null>(startWeek ?? null);
  const [part, setPart] = useState<Extra>();
  // A moment later, because the page around it sets its own title first.
  useEffect(() => {
    if (onSwitch) return;
    let before: string | undefined;
    queueMicrotask(() => {
      before = document.title;
      document.title = `${say(side === 'child' ? NAV.childPortal : NAV.parentPortal)} | Sajag`;
    });
    return () => { if (before) document.title = before; };
  }, [side, say, onSwitch]);
  const unread = home.alerts.filter((a) => !a.read).length;
  const kids = [...home.children, ...home.helping];
  const asks = kids.reduce((n, c) => n + c.asks.length, 0);
  const fresh = home.contacts.filter((c) => c.state === 'answer' || (c.state === 'ok' && c.last && !c.last.me && !c.last.read)).length;
  const badge = (id: Tab) => ({ alerts: unread, children: asks, chats: tab === 'chats' ? 0 : fresh } as Partial<Record<Tab, number>>)[id] ?? 0;
  const flip = (to: Side) => (to === side ? setTab(TABS[side][0][0]) : onSwitch ? onSwitch(to) : setSwitching(true));
  const ahead: Side = switching ? (side === 'child' ? 'parent' : 'child') : side;
  // On a phone an open chat takes the whole screen, as in any messenger.
  // The guided demo keeps the switch at the top, because its last step uses it.
  const full = tab === 'chats' && inChat;

  const items = (place: 'rail' | 'bar') =>
    TABS[side].map(([id, label, Icon]) => {
      const on = tab === id;
      const n = badge(id);
      return (
        <li key={id}>
          <button type="button" aria-current={on ? 'page' : undefined} onClick={() => { setTab(id); setWeek(null); setPart(undefined); }} className={`flex w-full flex-col items-center justify-center gap-1 text-xs font-semibold ${place === 'rail' ? 'rounded-(--radius-s) py-3 short:py-1.5' : 'h-[60px]'} ${on ? (place === 'rail' ? 'rail-on text-white' : 'text-teal-dark') : place === 'rail' ? 'text-on-navy hover:text-white' : 'text-quiet'}`}>
            <span className="relative">
              <Icon size={23} strokeWidth={on ? 2.3 : 1.9} aria-hidden="true" />
              {n > 0 && <span className="absolute -top-1.5 left-3.5 min-w-5 rounded-full bg-red px-1 text-center text-xs leading-5 text-white">{digits(n, lang)}</span>}
            </span>
            {say(label)}
          </button>
        </li>
      );
    });

  return (
    <div className="app" data-side={side} data-testid="portal">
      <header className={`flex items-center gap-2 border-b border-line bg-white px-3 py-2 max-[430px]:gap-1 max-[350px]:px-1.5 md:px-5 ${full && !onSwitch ? 'max-md:hidden short:hidden' : ''}`}>
        <a href="#home" aria-label="Sajag" className="grid size-11 flex-none place-items-center max-[389px]:hidden"><Logo /></a>
        <div className="sides mx-auto" data-at={ahead} role="group" aria-label={say(NAV.switchTo)}>
          {(['child', 'parent'] as const).map((s) => (
            <button key={s} type="button" aria-pressed={s === side} onClick={() => flip(s)} className={`min-h-10 rounded-full px-3 text-sm font-semibold max-[430px]:px-2 max-[350px]:px-1.5 sm:px-6 ${s === ahead ? 'text-white' : 'text-quiet hover:text-navy'}`}>
              {say(NAV[s])}
            </button>
          ))}
        </div>
        <LanguageSwitch />
        <Bells client={client} home={home} refresh={refresh} toHelp={() => setTab(side === 'child' ? 'help' : 'alerts')} />
        <button type="button" onClick={quickExit} title={t.exit.hint} aria-label={t.exit.label} className="btn btn-line min-h-11 flex-none px-3 py-1.5 text-sm"><LogOut size={17} aria-hidden="true" /><span className="max-md:hidden">{t.exit.label}</span></button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[92px_minmax(0,1fr)]">
        <nav aria-label={t.nav.main} className="rail on-navy hidden overflow-y-auto px-2 py-3 md:block short:py-1.5"><ul className="flex flex-col gap-1">{items('rail')}</ul></nav>
        <div className="min-h-0 min-w-0">
          {tab === 'chats' ? (
            <ChatApp client={client} home={home} refresh={refresh} onOpen={setInChat} onHelp={side === 'child' ? () => setTab('help') : undefined} {...chat} />
          ) : (
            <div key={tab} className="pane h-full overflow-y-auto" tabIndex={0} role="region" aria-label={say(P[tab])}>
              {tab === 'help' ? <Help toWords={false} /> : (
                <div className="mx-auto w-full max-w-[760px] px-5 py-8 md:px-10 md:py-11">
                  {notice && tab === 'settings' && <p className="mb-6 rounded-(--radius-s) bg-mist px-4 py-3 text-sm">{notice}</p>}
                  {tab === 'alerts' && <Alerts home={home} client={client} refresh={refresh} showCode={showCode} leave={leave} toChildren={() => setTab('children')} />}
                  {tab === 'children' && week && <Week client={client} child={week} back={() => setWeek(null)} label={say(CARE.back)} />}
                  {tab === 'children' && !week && (
                    <>
                      <h1 className="text-page">{say(P.children)}</h1>
                      {kids.length === 0 && <p className="lead mt-2">{say(T.childrenNone)}</p>}
                      <ul className="mt-6 flex flex-col gap-4">{kids.map((c, i) => <ChildCard key={c.id} start={i ? undefined : part} child={c} client={client} refresh={refresh} safe={home.me.safe} openWeek={() => setWeek(c.id)} />)}</ul>
                      <AddChild client={client} refresh={refresh} />
                    </>
                  )}
                  {tab === 'tools' && <><h1 className="text-page">{say(P.tools)}</h1><ToolList only={side === 'child' ? 'free' : undefined} open={(id) => {
                    setPart(['week', 'quiet', 'words', 'guardians'].includes(id) ? (id as Extra) : undefined);
                    setTab(['twostep', 'devices'].includes(id) ? 'settings' : id === 'care' ? 'alerts' : 'children');
                  }} /></>}
                  {tab === 'settings' && (
                    <div className="flex flex-col gap-12">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <h1 className="text-page">{say(P.settings)}</h1>
                        <button type="button" className="btn btn-line" onClick={() => void client.call('logout').finally(leave)}>{say(T.signOut)}</button>
                      </div>
                      <YourPlan home={home} />
                      <NoticeSettings client={client} home={home} refresh={refresh} />
                      <Security client={client} home={home} refresh={refresh} leave={leave} />
                      <Gate client={client} home={home} refresh={refresh} />
                      <details className="more" open={home.helping.length > 0 || !!home.alertsTo}>
                        <summary className="flex min-h-11 items-center justify-between gap-4">
                          <span><h2 className="text-[1.5rem]">{say(NAV.others)}</h2><span className="mt-1 block text-sm">{say(NAV.othersBody)}</span></span>
                          <ChevronDown size={20} className="turn flex-none" aria-hidden="true" />
                        </summary>
                        <div className="mt-8 flex flex-col gap-10">
                          <Helping client={client} home={home} refresh={refresh} />
                          <Trusted client={client} home={home} refresh={refresh} />
                        </div>
                      </details>
                      <Sent home={home} />
                      <Own client={client} home={home} leave={leave} showCode={showCode} />
                      <Erase client={client} leave={leave} />
                    </div>
                  )}
                  {tab === 'safety' && (week ? <Week client={client} back={() => setWeek(null)} label={say(CARE.close)} /> : <Safety client={client} home={home} refresh={refresh} openWeek={() => setWeek('me')} toHelp={() => setTab('help')} />)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Sheet open={switching} onClose={() => setSwitching(false)} title={say(side === 'child' ? P.toParent : home.children.some((c) => !c.adult) ? P.enterWho : NAV.childPortal)} close={say(T.cancel)}>
        {switching && <SwitchPortal client={client} home={home} done={switched} toChildren={() => { setSwitching(false); setTab('children'); }} />}
      </Sheet>

      <div className="flex-none">
        <nav aria-label={t.nav.main} className={`border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden ${full ? 'hidden' : ''}`}>
          <ul className="grid" style={{ gridTemplateColumns: `repeat(${TABS[side].length}, minmax(0, 1fr))` }}>{items('bar')}</ul>
        </nav>
        {children}
      </div>
    </div>
  );
}

function YourPlan({ home }: { home: HomeView }) {
  const { say } = useApp();
  return (
    <section className="card flex flex-wrap items-center justify-between gap-4 px-5 py-5">
      <div><h2 className="text-h3">{say(CARE.yours)}</h2><p className="mt-0.5 font-semibold text-teal-dark" data-testid="my-plan">{say(PLANS.names[home.me.plan])}{home.me.safe && `, ${say(PLANS.safe)}`}</p></div>
      <a href="#plans" className="btn btn-line">{say(CARE.see)}</a>
    </section>
  );
}

function Alerts({ home, client, refresh, showCode, leave, toChildren }: { home: HomeView; client: Client; refresh: () => Promise<void>; showCode: (c: string) => void; leave: () => Promise<void>; toChildren: () => void }) {
  const { say } = useApp();
  const run = useAct(client, refresh);
  const kids = [...home.children, ...home.helping].filter((c) => !c.adult);
  const unread = home.alerts.filter((a) => !a.read);
  // Taking an alert on makes sense as soon as someone else could take it too.
  const shared = kids.filter((c) => covers(c.plan, 'family') && (c.role !== 'parent' || c.guardians.length > 0)).map((c) => c.id);
  return (
    <>
      {home.me.needsPassword && <div className="mb-9"><Own client={client} home={home} leave={leave} showCode={showCode} /></div>}
      <h1 className="text-page">{fill(say(T.hello), { name: home.me.name })}</h1>
      {kids.length > 0 && <div className="mt-6"><CheckIn home={home} onYes={() => {}} /></div>}
      <div className="mt-7" aria-live="polite">
        {kids.length === 0 && !home.alerts.length ? (
          <div className="card px-6 py-7">
            <Baby size={30} strokeWidth={1.7} className="text-teal" aria-hidden="true" />
            <h2 className="mt-3 text-[1.5rem]">{say(P.firstChild)}</h2>
            <p className="mt-1.5">{say(P.calmBody)}</p>
            <button type="button" className="btn btn-main mt-5" onClick={toChildren}>{say(T.add)}</button>
          </div>
        ) : (
          <>
            {!unread.length && <p className="lead mb-8">{say(P.calmBody)}</p>}
            <AlertList alerts={home.alerts} run={run} shared={shared} read={(id) => void client.call('alertRead', { id }).then(refresh, () => {})} />
          </>
        )}
      </div>
      {kids.length > 0 && <a href="#locked" className="link link-row mt-6">{say(LOCKED.title)}<ArrowRight size={16} aria-hidden="true" /></a>}
      <p className="hint mt-3">{say(T.alertsHow)}</p>
    </>
  );
}

function Safety({ client, home, refresh, openWeek, toHelp }: { client: Client; home: HomeView; refresh: () => Promise<void>; openWeek: () => void; toHelp: () => void }) {
  const { say } = useApp();
  return (
    <div className="flex flex-col gap-11">
      <h1 className="text-page">{fill(say(T.hello), { name: home.me.name })}</h1>
      <div className="-mt-4"><CheckIn home={home} onYes={toHelp} /></div>
      <div className="-mt-6"><Signal client={client} home={home} refresh={refresh} /></div>
      <a href="#private" className="card -mt-7 flex min-h-20 items-center gap-4 px-5 py-4 hover:border-navy">
        <ShieldCheck size={26} className="flex-none text-teal" aria-hidden="true" />
        <span><span className="font-head text-lg font-bold text-navy">{say(P.checkPrivate)}</span><span className="block text-sm">{say(P.checkPrivateBody)}</span></span>
      </a>
      <div>
        <Sent home={home} />
        {home.me.plan !== 'free' && <button type="button" className="link link-row mt-2" onClick={openWeek}>{say(CARE.weekMine)}</button>}
      </div>
      {home.me.words.length > 0 && home.me.plan !== 'free' && <p className="-mt-6 rounded-(--radius-s) bg-mist px-4 py-3 text-sm">{fill(say(CARE.wordsMine), { words: home.me.words.join(', ') })}</p>}
      <Tips band={bandOf(home.me.age)} />
      <section className="rounded-(--radius-m) bg-mist px-6 py-6">
        <h2 className="text-h3">{say(T.notHome)}</h2>
        <p className="mt-2">{say(T.notHomeBody)}</p>
        <a href="#help" className="link link-row mt-2">{say(T.getHelp)}</a>
      </section>
    </div>
  );
}
