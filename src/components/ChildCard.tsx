import { useState, type FormEvent, type ReactNode } from 'react';
import { BookKey, ChartColumn, Lock, Moon, Smartphone, UserPlus, UsersRound, X, type LucideIcon } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { CARE as T, FEATURES, PLANS, PRICE, type Paid } from '../content/business';
import { FAMILY as F } from '../content/family';
import { STAGE } from '../content/notices';
import { PORTAL as P } from '../content/portal';
import type { Client } from '../family/client';
import type { Child, Plan, Role } from '../family/service';
import { Avatar } from './Avatar';
import { Problem } from './ChatApp';
import { CodeCard, useAct } from './Family';
import { Pick, Sheet } from './Kit';

export type Extra = 'week' | 'quiet' | 'words' | 'guardians' | 'contacts' | 'phone';
type Refresh = () => Promise<void>;
const RANK: Record<Plan, number> = { free: 0, premium: 1, family: 2 };
export const covers = (have: Plan, need: Plan) => RANK[have] >= RANK[need];

/** Shown in place of a feature that the plan does not hold yet. One tap opens the real thing, because the concept charges nothing. */
export function Unlock({ need, client, safe, refresh, body, helper }: { need: Paid; client: Client; safe: boolean; refresh: Refresh; body: string; helper?: boolean }) {
  const { say, lang } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  const name = { name: say(PLANS.names[need]) };
  return (
    <div data-testid="unlock">
      <p className="mt-2">{body}</p>
      {!helper && (
        <>
          <button type="button" className="btn btn-main mt-5 w-full" disabled={busy} onClick={() => void act('plan', { plan: need, safe })}>{fill(say(T.tryIt), name)}</button>
          <p className="hint mt-3">{lang === 'ne' ? 'रु.' : 'Rs'} {digits(PRICE[need], lang)} {say(PLANS.perMonth)}. {say(T.free)}</p>
        </>
      )}
      <a href="#plans" className="link link-row mt-1 text-sm">{say(T.see)}</a>
      <Problem fault={fault} />
    </div>
  );
}

function Quiet({ child, client, refresh }: { child: Child; client: Client; refresh: Refresh }) {
  const { say, lang } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  const { from, to } = child.quiet ?? { from: 22, to: 6 };
  const put = (q: { from: number; to: number } | null) => void act('childQuiet', q ? { id: child.id, ...q, zone: -new Date().getTimezoneOffset() } : { id: child.id, on: false });
  const pick = (label: string, value: number, other: number, set: (n: number) => void) => (
    <label className="text-sm">
      <span className="mb-1 block font-semibold text-navy">{label}</span>
      <select className="field min-h-11 py-2" value={value} disabled={busy} onChange={(e) => set(Number(e.target.value))}>
        {Array.from({ length: 24 }, (_, h) => h).filter((h) => h !== other).map((h) => <option key={h} value={h}>{digits(`${String(h).padStart(2, '0')}:00`, lang)}</option>)}
      </select>
    </label>
  );
  return (
    <div data-testid="quiet">
      <p className="mt-2">{say(T.quietBody)}</p>
      <label className="mt-5 flex items-center justify-between gap-5 border-y border-line py-3.5">
        <span className="font-semibold text-navy">{say(T.quiet)}</span>
        <input type="checkbox" className="switch" checked={Boolean(child.quiet)} disabled={busy} onChange={(e) => put(e.target.checked ? { from, to } : null)} />
      </label>
      {child.quiet && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {pick(say(T.from), from, to, (n) => put({ from: n, to }))}
          {pick(say(T.to), to, from, (n) => put({ from, to: n }))}
        </div>
      )}
      <Problem fault={fault} />
    </div>
  );
}

function Words({ child, client, refresh }: { child: Child; client: Client; refresh: Refresh }) {
  const { say } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  const [word, setWord] = useState('');
  const put = (words: string[]) => act('childWords', { id: child.id, words });
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (await put([...child.words, word.trim()])) setWord('');
  };
  return (
    <div data-testid="words">
      <p className="mt-2">{fill(say(T.wordsBody), { name: child.name })}</p>
      {child.words.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {child.words.map((w) => (
            <li key={w} className="flex items-center rounded-full bg-mist pl-4 text-sm font-semibold text-navy">{w}<button type="button" className="grid size-11 place-items-center rounded-full text-quiet hover:text-navy" disabled={busy} aria-label={`${say(T.remove)}: ${w}`} onClick={() => void put(child.words.filter((x) => x !== w))}><X size={16} aria-hidden="true" /></button></li>
          ))}
        </ul>
      )}
      <form onSubmit={(e) => void add(e)} className="mt-4 flex gap-2">
        <input className="field min-w-0 flex-1" aria-label={say(T.wordAdd)} placeholder={say(T.wordAdd)} value={word} minLength={3} maxLength={30} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
        <button className="btn btn-main flex-none" disabled={busy || word.trim().length < 3}>{say(T.wordButton)}</button>
      </form>
      <Problem fault={fault} />
    </div>
  );
}

function Guardians({ child, client, refresh }: { child: Child; client: Client; refresh: Refresh }) {
  const { say, lang } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  const [role, setRole] = useState<Role>('watch');
  const [code, setCode] = useState('');
  const roles = [['watch', say(T.roles.watch)], ['manage', say(T.roles.manage)]] as const;
  return (
    <div data-testid="guardians">
      <p className="mt-2">{say(T.guardiansBody)}</p>
      <ul className="rows mt-4">
        <li className="flex items-center gap-3 py-3"><Avatar name={say(T.guardianYou)} size={36} /><span className="font-semibold text-navy">{say(T.guardianYou)}</span><span className="ml-auto text-sm text-quiet">{fill(say(T.guardianCount), { n: digits(child.guardians.length + 1, lang) })}</span></li>
        {child.guardians.map((g) => (
          <li key={g.id} className="py-3" data-testid="guardian">
            <div className="flex items-center gap-3"><Avatar name={g.name} size={36} /><span className="font-semibold text-navy">{g.name}</span><button type="button" className="link ml-auto min-h-11 text-sm" disabled={busy} aria-label={`${say(T.remove)}: ${g.name}`} onClick={() => void act('guardianRemove', { id: child.id, who: g.id })}>{say(T.remove)}</button></div>
            <div className="mt-2"><Pick label={g.name} options={roles} value={g.role} onPick={(r) => void act('guardianRole', { id: child.id, who: g.id, role: r })} /></div>
          </li>
        ))}
      </ul>
      {code ? <div className="mt-5"><CodeCard code={code} title={say(T.invite)} body={say(T.inviteCode)} /></div> : child.guardians.length < 4 && (
        <div className="mt-5">
          <p className="label mb-2">{say(T.invite)}</p>
          <Pick label={say(T.invite)} options={roles} value={role} onPick={setRole} />
          <p className="hint mt-2">{say(role === 'watch' ? T.roleWatch : T.roleManage)}</p>
          <button type="button" className="btn btn-main mt-4 w-full" disabled={busy} onClick={() => void act<{ code: string }>('guardianInvite', { id: child.id, role }).then((r) => r && setCode(r.code))}>{say(P.newCode)}</button>
        </div>
      )}
      <Problem fault={fault} />
    </div>
  );
}

function Contacts({ child, client, refresh }: { child: Child; client: Client; refresh: Refresh }) {
  const { say } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  return (
    <>
      <label className="mt-4 flex items-center justify-between gap-5 border-y border-line py-3.5">
        <span className="font-semibold text-navy">{say(F.approve)}</span>
        <input type="checkbox" className="switch" checked={child.approve} disabled={busy} onChange={(e) => void act('childApprove', { id: child.id, on: e.target.checked })} />
      </label>
      <Problem fault={fault} />
    </>
  );
}

function Phone({ child, client, refresh }: { child: Child; client: Client; refresh: Refresh }) {
  const { say } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  const [code, setCode] = useState('');
  const [sure, setSure] = useState(false);
  const [out, setOut] = useState(false);
  const name = { name: child.name };
  return (
    <>
      {code ? <div className="mt-4"><CodeCard code={code} title={fill(say(F.codeTitle), name)} body={say(F.codeSteps)} extra={say(F.codeTogether)} /></div>
        : <button type="button" className="btn btn-main mt-4 w-full" disabled={busy} onClick={() => void act<{ code: string }>('childCode', { id: child.id }).then((r) => r && setCode(r.code))}>{say(F.codeNew)}</button>}
      <button type="button" className="btn btn-line mt-3 w-full" disabled={busy} onClick={() => void act('childSignOut', { id: child.id }).then((r) => setOut(Boolean(r)))}>{say(F.outAll)}</button>
      <p role="status" className="mt-2 text-sm">{out && say(F.outDone)}</p>
      {!sure ? <button type="button" className="link link-row mt-2 text-sm" onClick={() => setSure(true)}>{say(F.removeChild)}</button> : (
        <div className="mt-3 rounded-(--radius-s) bg-red-wash p-4">
          <p>{fill(say(F.removeSure), name)}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" className="btn btn-line" onClick={() => setSure(false)}>{say(F.cancel)}</button>
            <button type="button" className="btn btn-red" disabled={busy} onClick={() => void act('childRemove', { id: child.id })}>{say(F.removeYes)}</button>
          </div>
        </div>
      )}
      <Problem fault={fault} />
    </>
  );
}

/** One child, with everything a guardian can do in plain view. */
export function ChildCard({ child, client, refresh, safe, openWeek, start }: { child: Child; client: Client; refresh: Refresh; safe: boolean; openWeek: () => void; /** The part to show at once, when someone came for it from the list of tools. */ start?: Extra }) {
  const { say, lang } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  const [open, setOpen] = useState<Extra | null>(start ?? null);
  const name = { name: child.name };
  if (child.adult) return <li className="card px-5 py-5 sm:px-6"><h2 className="text-h3">{child.name}</h2><p className="mt-1">{fill(say(F.grown), name)}</p></li>;
  const parent = child.role === 'parent';
  const tiles: { id: Extra; Icon: LucideIcon; name: string; need: Plan; state: string; show: boolean }[] = [
    { id: 'week', Icon: ChartColumn, name: say(T.week), need: 'premium', state: say(T.open), show: true },
    { id: 'quiet', Icon: Moon, name: say(T.quiet), need: 'premium', state: child.quiet ? digits(`${child.quiet.from}:00–${child.quiet.to}:00`, lang) : say(T.off), show: child.role !== 'watch' },
    { id: 'words', Icon: BookKey, name: say(T.words), need: 'premium', state: child.words.length ? fill(say(T.wordCount), { n: digits(child.words.length, lang) }) : say(T.off), show: child.role !== 'watch' },
    { id: 'guardians', Icon: UsersRound, name: say(T.guardians), need: 'family', state: fill(say(T.guardianCount), { n: digits(child.guardians.length + 1, lang) }), show: parent },
    { id: 'contacts', Icon: UserPlus, name: say(T.contacts), need: 'free', state: say(child.approve ? P.asksFirst : P.asksNot), show: child.role !== 'watch' },
    { id: 'phone', Icon: Smartphone, name: say(T.phone), need: 'free', state: `@${child.username}`, show: parent },
  ];
  const now = tiles.find((t) => t.id === open);
  const locked = now && !covers(child.plan, now.need);
  const inside: Record<Extra, ReactNode> = {
    week: null,
    quiet: <Quiet child={child} client={client} refresh={refresh} />,
    words: <Words child={child} client={client} refresh={refresh} />,
    guardians: <Guardians child={child} client={client} refresh={refresh} />,
    contacts: <Contacts child={child} client={client} refresh={refresh} />,
    phone: <Phone child={child} client={client} refresh={refresh} />,
  };
  const shut = () => setOpen(null);
  return (
    <li className="card px-4 py-5 sm:px-6" data-testid="child">
      <div className="flex items-center gap-3.5 px-1"><Avatar name={child.name} size={48} /><h2 className="text-h3">{child.name}<span className="who block font-normal">{parent ? `@${child.username}` : say(T.roles[child.role as Role])}</span></h2></div>
      {child.asks.map((a) => (
        <div key={a.id} className="mt-4 rounded-(--radius-s) bg-teal-wash p-4" data-testid="ask">
          <p className="font-semibold text-navy">{fill(say(F.asks), { ...name, who: a.name, user: a.username })}</p>
          <p className="text-sm">{say(a.adult ? F.asksAdult : F.asksYoung)}</p>
          {a.like && <p role="alert" className="mt-2 rounded-(--radius-s) bg-red-wash px-3 py-2.5 text-sm font-semibold text-red-dark" data-testid="alike">{fill(say(STAGE.alikeChild), { name: a.like, child: child.name })}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-line" disabled={busy} onClick={() => void act('childContact', { id: child.id, other: a.id, yes: false })}>{say(F.refuse)}</button>
            <button type="button" className="btn btn-line" disabled={busy} onClick={() => void act('childContact', { id: child.id, other: a.id, yes: true })}>{say(F.allow)}</button>
          </div>
        </div>
      ))}
      <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {tiles.filter((t) => t.show).map((t) => {
          const has = covers(child.plan, t.need);
          return (
            <li key={t.id}>
              <button type="button" data-tile={t.id} onClick={() => (t.id === 'week' && has ? openWeek() : setOpen(t.id))} className="tile">
                <t.Icon size={21} strokeWidth={1.9} className="text-teal" aria-hidden="true" />
                <span className="font-semibold text-navy">{t.name}</span>
                {has ? <span className="max-w-full break-words text-sm text-quiet">{t.state}</span> : <span className="flex items-center gap-1 text-sm font-semibold text-teal-dark"><Lock size={13} aria-hidden="true" />{say(PLANS.names[t.need])}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <Problem fault={fault} />
      <Sheet open={Boolean(now)} onClose={shut} title={now ? (locked ? fill(say(T.lockedTitle), { name: say(PLANS.names[now.need]) }) : now.name) : ''} close={say(T.close)}>
        {now && (locked ? <Unlock need={now.need as Paid} client={client} safe={safe} refresh={refresh} body={`${now.name}: ${say(FEATURES.find((f) => f.id === now.id)!.body)}.`} helper={!parent} />
          : now.id === 'week' ? <button type="button" className="btn btn-main mt-5 w-full" onClick={() => { shut(); openWeek(); }}>{say(T.open)}</button> : inside[now.id])}
      </Sheet>
    </li>
  );
}
