import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { FAMILY as T } from '../content/family';
import { SECURITY } from '../content/notices';
import { SIGNAL } from '../content/private';
import { CARE } from '../content/business';
import { PORTAL as P } from '../content/portal';
import { deviceName, stretch, weak, type Client } from '../family/client';
import type { HomeView } from '../family/service';
import { faultOf, type Fault } from '../family/use';
import { Avatar } from './Avatar';
import { Problem } from './ChatApp';
import { note } from './Kit';
import { day } from './Page';
import { Digits, western } from './Security';

export function useAct(client: Client, done?: () => Promise<void>) {
  const [fault, setFault] = useState<Fault | null>(null);
  const [busy, setBusy] = useState(false);
  const act = async <R,>(op: string, body: Record<string, unknown> | (() => Promise<Record<string, unknown>>) = {}): Promise<R | null> => {
    setBusy(true);
    setFault(null);
    try {
      const r = await client.call<R>(op, typeof body === 'function' ? await body() : body);
      await done?.();
      return r;
    } catch (e) {
      setFault(faultOf(e));
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { act, fault, setFault, busy };
}

export function Password({ label, hint, value, set, fresh }: { label: string; hint?: string; value: string; set: (v: string) => void; fresh?: boolean }) {
  const { say } = useApp();
  const [seen, setSeen] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="label mb-1.5">{label}</label>
      <div className="relative">
        <input id="password" type={seen ? 'text' : 'password'} className="field pr-14" value={value} onChange={(e) => set(e.target.value)} autoComplete={fresh ? 'new-password' : 'current-password'} maxLength={200} aria-describedby={hint ? 'password-hint' : undefined} required />
        <button type="button" onClick={() => setSeen(!seen)} aria-label={`${say(seen ? T.hide : T.show)}: ${label}`} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-quiet hover:text-navy">{seen ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}</button>
      </div>
      {hint && <p id="password-hint" className="hint mt-1.5">{hint}</p>}
    </div>
  );
}

export function Line({ id, label, hint, value, set, ...rest }: { id: string; label: string; hint?: string; value: string; set: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id' | 'value'>) {
  return (
    <div>
      <label htmlFor={id} className="label mb-1.5">{label}</label>
      <input id={id} className="field" value={value} onChange={(e) => set(e.target.value)} aria-describedby={hint ? `${id}-hint` : undefined} required {...rest} />
      {hint && <p id={`${id}-hint`} className="hint mt-1.5">{hint}</p>}
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');
export function Born({ value, set, from, to }: { value: string; set: (v: string) => void; from: number; to: number }) {
  const { say, lang } = useApp();
  const [y = '', m = ''] = value.split('-');
  return (
    <fieldset>
      <legend className="label mb-1.5">{say(T.born)}</legend>
      <div className="grid grid-cols-2 gap-3">
        <select className="field min-h-12" aria-label={say(T.month)} value={m} onChange={(e) => set(`${y}-${e.target.value}`)} required>
          <option value="">{say(T.month)}</option>
          {Array.from({ length: 12 }, (_, i) => <option key={i} value={pad(i + 1)}>{digits(i + 1, lang)}</option>)}
        </select>
        <select className="field min-h-12" aria-label={say(T.year)} value={y} onChange={(e) => set(`${e.target.value}-${m}`)} required>
          <option value="">{say(T.year)}</option>
          {Array.from({ length: to - from + 1 }, (_, i) => to - i).map((x) => <option key={x} value={x}>{digits(x, lang)}</option>)}
        </select>
      </div>
      <p className="hint mt-1.5">{say(T.bornHint)}</p>
    </fieldset>
  );
}

export function CodeCard({ code, title, body, extra }: { code: string; title: string; body: string; extra?: string }) {
  return (
    <div role="status" className="rounded-(--radius-s) bg-teal-wash p-5">
      <p className="font-semibold text-navy">{title}</p>
      <p className="my-3 font-head text-[2rem] leading-tight font-bold tracking-wider text-navy select-all" data-testid="code">{code}</p>
      <p className="text-sm">{body}</p>
      {extra && <p className="mt-2 text-sm">{extra}</p>}
    </div>
  );
}

export function AddChild({ client, refresh }: { client: Client; refresh: () => Promise<void> }) {
  const { say } = useApp();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: '', username: '', born: '' });
  const [made, setMade] = useState<{ code: string; name: string } | null>(null);
  const { act, fault, busy } = useAct(client, refresh);
  const year = new Date().getFullYear();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = await act<{ code: string }>('childAdd', { ...f, username: f.username.toLowerCase() });
    if (!r) return;
    setMade({ code: r.code, name: f.name });
    setF({ name: '', username: '', born: '' });
    setOpen(false);
  };
  return (
    <div className="mt-6">
      {made && <div className="mb-5"><CodeCard code={made.code} title={fill(say(T.codeTitle), made)} body={say(T.codeSteps)} extra={say(T.codeTogether)} /></div>}
      {open ? (
        <form onSubmit={submit} className="card flex flex-col gap-5 p-5 sm:p-6">
          <Line id="child-name" label={say(T.childName)} value={f.name} set={(name) => setF({ ...f, name })} maxLength={40} autoComplete="off" />
          <Line id="child-username" label={say(T.username)} hint={say(T.usernameHint)} value={f.username} set={(username) => setF({ ...f, username })} maxLength={20} pattern="[A-Za-z0-9_.]{3,20}" autoCapitalize="none" spellCheck={false} autoComplete="off" />
          <Born value={f.born} set={(born) => setF((o) => ({ ...o, born }))} from={year - 18} to={year - 5} />
          <Problem fault={fault} />
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-main" disabled={busy}>{say(T.addButton)}</button>
            <button type="button" className="btn btn-line" onClick={() => setOpen(false)}>{say(T.cancel)}</button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn btn-main" onClick={() => { setOpen(true); setMade(null); }}>{say(T.add)}</button>
      )}
    </div>
  );
}

/** For someone who helps to look after another parent's child: joining with a code, and stopping. */
export function Helping({ client, home, refresh }: { client: Client; home: HomeView; refresh: () => Promise<void> }) {
  const { say } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  const [typed, setTyped] = useState('');
  const [joined, setJoined] = useState('');
  return (
    <section data-testid="helping">
      <h2 className="text-[1.5rem]">{say(CARE.help)}</h2>
      {home.helping.map((c) => <p key={c.id} className="mt-2">{fill(say(CARE.helpIs), { name: c.name })} <button type="button" className="link" disabled={busy} onClick={() => void act('guardianRemove', { id: c.id })}>{say(CARE.helpStop)}</button></p>)}
      <form className="mt-4" onSubmit={(e) => { e.preventDefault(); void act<{ name: string }>('guardianAccept', { code: typed }).then((r) => { if (r) { setTyped(''); setJoined(r.name); } }); }}>
        <Line id="help-code" label={say(CARE.helpCode)} value={typed} set={setTyped} maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-2345" />
        <button className="btn btn-line mt-2" disabled={busy || !typed.trim()}>{say(CARE.helpJoin)}</button>
      </form>
      <p role="status" className="mt-2 text-sm">{joined && fill(say(CARE.helpDone), { name: joined })}</p>
      <Problem fault={fault} />
    </section>
  );
}

export function Trusted({ client, home, refresh }: { client: Client; home: HomeView; refresh: () => Promise<void> }) {
  const { say } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  const [code, setCode] = useState('');
  const [typed, setTyped] = useState('');
  const [joined, setJoined] = useState('');
  return (
    <section>
      <h2 className="text-[1.5rem]">{say(T.trust)}</h2>
      {home.alertsTo ? (
        <p className="mt-2">{fill(say(T.trustIs), home.alertsTo)} <button type="button" className="link" onClick={() => void act('trustRemove')}>{say(T.trustRemove)}</button></p>
      ) : (
        <>
          <p className="mt-2">{say(T.trustNone)}</p>
          {code ? <div className="mt-4"><CodeCard code={code} title={say(T.trust)} body={say(T.trustCode)} /></div> : <button type="button" className="btn btn-line mt-4" disabled={busy} onClick={() => void act<{ code: string }>('trustInvite').then((r) => r && setCode(r.code))}>{say(T.trustInvite)}</button>}
        </>
      )}
      <form className="mt-7" onSubmit={(e) => { e.preventDefault(); void act<{ name: string }>('trustAccept', { code: typed }).then((r) => { if (r) { setJoined(r.name); setTyped(''); } }); }}>
        <Line id="trust-code" label={say(T.trustHave)} value={typed} set={setTyped} maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-2345" />
        <button className="btn btn-line mt-2" disabled={busy || !typed.trim()}>{say(T.trustJoin)}</button>
      </form>
      <p role="status" className="mt-2 text-sm">{joined && fill(say(T.trustJoined), { name: joined })}</p>
      <Problem fault={fault} />
    </section>
  );
}

export function Own({ client, home, leave, showCode }: { client: Client; home: HomeView; leave: () => Promise<void>; showCode: (c: string) => void }) {
  const { say } = useApp();
  const { act, fault, busy, setFault } = useAct(client);
  const [sure, setSure] = useState(false);
  const [password, setPassword] = useState('');
  const [poor, setPoor] = useState(false);
  const proof = async () => ({ proof: await stretch(home.me.username, password) });
  if (home.me.needsPassword) {
    return (
      <form className="card p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); const w = weak(password, home.me.username); setPoor(w); if (!w) void act<{ recovery: string }>('password', proof).then((r) => r && showCode(r.recovery)); }}>
        <h2 className="text-[1.5rem]">{say(T.ownTitle)}</h2>
        <p className="mt-2 mb-5">{say(T.ownBody)}</p>
        <Password label={say(T.password)} hint={say(T.passwordHint)} value={password} set={setPassword} fresh />
        {poor && <p role="alert" className="problem mt-3">{say(T.weak)}</p>}
        <Problem fault={fault} />
        <button className="btn btn-main mt-4" disabled={busy}>{say(T.setPassword)}</button>
      </form>
    );
  }
  return (
    <section>
      <h2 className="text-[1.5rem]">{say(T.account)}</h2>
      <p className="mt-2">{home.me.name} <span className="who">@{home.me.username}</span></p>
      {sure ? (
        <form className="mt-4 rounded-(--radius-s) bg-red-wash p-5" onSubmit={(e) => { e.preventDefault(); void act('remove', proof).then((r) => r && leave()); }}>
          <p className="mb-4">{say(T.deleteBody)}</p>
          <Password label={say(T.password)} value={password} set={setPassword} />
          <Problem fault={fault} />
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="btn btn-line" onClick={() => { setSure(false); setFault(null); }}>{say(T.cancel)}</button>
            <button className="btn btn-red" disabled={busy}>{say(T.removeYes)}</button>
          </div>
        </form>
      ) : (
        <button type="button" className="link link-row text-sm" onClick={() => setSure(true)}>{say(T.removeChild)}</button>
      )}
    </section>
  );
}

/** What the other person has been told. Always visible to the one it is about. */
export function Sent({ home }: { home: HomeView }) {
  const { say, lang } = useApp();
  const to = home.alertsTo;
  if (!to) return null;
  return (
    <section>
      <h2 className="text-[1.5rem]">{fill(say(T.sees), to)}</h2>
      {home.alsoTo.length > 0 && <p className="mt-2">{fill(say(CARE.also), { name: home.alsoTo.map((g) => g.name).join(', ') })}</p>}
      {home.sent.length === 0 ? <p className="mt-2">{say(T.seesNone)}</p> : (
        <ul className="rows mt-3" data-testid="sent">
          {home.sent.map((a) => <li key={a.id} className="py-3"><p className="font-semibold text-navy">{a.ask ? fill(say(SIGNAL.mine), { name: a.to ?? to.name }) : say(T.seesSent)}: {day(a.at, lang)}</p>{a.care ? <p className="text-sm font-semibold text-teal-dark">{fill(say(a.care.state === 'done' ? CARE.care.sorted : CARE.care.taken), { name: a.care.name })}</p> : a.read && <p className="text-sm">{fill(say(T.seesRead), { name: a.to ?? to.name })}</p>}</li>)}
        </ul>
      )}
    </section>
  );
}

/** Four digits, in Nepali or western figures. */
function Four({ value, set, label, fresh }: { value: string; set: (v: string) => void; label: string; fresh?: boolean }) {
  return <label className="label block">{label}<input className="field mt-1.5 text-center text-xl font-semibold tracking-[0.35em]" type="password" inputMode="numeric" autoComplete={fresh ? 'new-password' : 'off'} maxLength={4} value={value} onChange={(e) => set(western(e.target.value))} data-testid="gate" /></label>;
}

/** What the switch at the top opens. From parent to child: this device becomes the child's. Back: the parent's code or password. */
export function SwitchPortal({ client, home, done, toChildren }: { client: Client; home: HomeView; done: () => Promise<void>; toChildren: () => void }) {
  const { say } = useApp();
  const { act, fault, setFault, busy } = useAct(client);
  const { back } = home;
  const [byPassword, setByPassword] = useState(!back?.pin);
  const [username, setUsername] = useState(back?.username ?? '');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [code, setCode] = useState('');
  const [two, setTwo] = useState(false);
  useEffect(() => { if (fault === 'totp') setTwo(true); if (fault === 'pin') setPin(''); }, [fault]);
  const move = async (op: string, body: Parameters<typeof act>[1]) => {
    if (await act(op, body)) await done();
  };
  if (home.me.child) {
    if (!byPassword && back) {
      const go = (four: string) => void move('parentBack', { pin: four, device: deviceName() });
      return (
        <form className="mt-5" onSubmit={(e) => { e.preventDefault(); go(pin); }}>
          <Four value={pin} set={(v) => { setPin(v); if (v.length === 4 && !busy) go(v); }} label={fill(say(P.gateType), { name: back.name })} />
          <div className="mt-3"><Problem fault={fault} /></div>
          <button className="btn btn-main mt-3 w-full" disabled={busy || pin.length !== 4}>{say(P.gateGo)}</button>
          <button type="button" className="link link-row mt-2 text-sm" onClick={() => { setByPassword(true); setFault(null); }}>{say(P.usePassword)}</button>
        </form>
      );
    }
    return (
      <form className="mt-2" onSubmit={(e) => { e.preventDefault(); const u = username.trim().toLowerCase(); void move('login', async () => ({ username: u, proof: await stretch(u, password), device: deviceName(), ...(code && { digits: code }) })); }}>
        <p className="mb-5">{say(P.toParentBody)}</p>
        <div className="flex flex-col gap-5">
          <Line id="username" label={say(T.username)} value={username} set={setUsername} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={20} />
          <Password label={say(T.password)} value={password} set={setPassword} />
          {two && <Digits value={code} set={setCode} label={say(SECURITY.digitsIn)} />}
          <Problem fault={fault} />
          <button className="btn btn-main" disabled={busy}>{busy ? say(T.working) : say(P.gateGo)}</button>
        </div>
      </form>
    );
  }
  const young = home.children.filter((c) => !c.adult);
  if (!young.length) return <><p className="mt-2">{say(P.firstChild)}</p><button type="button" className="btn btn-main mt-5 w-full" onClick={toChildren}>{say(T.add)}</button></>;
  const fresh = !home.me.gate && !home.me.twoStep;
  return (
    <>
      <p className="mt-2">{say(home.me.twoStep ? P.enterStrict : P.enterBody)}</p>
      {fresh && <div className="mt-5"><Four fresh value={pin} set={setPin} label={say(P.gateNew)} /><p className="hint mt-1.5">{say(P.gateHint)}</p></div>}
      <div className="mt-5 flex flex-col gap-2.5">
        {young.map((c) => (
          <button key={c.id} type="button" className="card flex items-center gap-3.5 px-4 py-3 text-start font-semibold text-navy enabled:hover:border-navy disabled:opacity-55" disabled={busy || (fresh && pin.length !== 4)} onClick={() => void move('childEnter', { id: c.id, device: deviceName(), ...(fresh && { pin }) })}>
            <Avatar name={c.name} size={40} />{fill(say(P.enter), { name: c.name })}<ArrowRight size={19} className="ml-auto flex-none" aria-hidden="true" />
          </button>
        ))}
      </div>
      <Problem fault={fault} />
    </>
  );
}

/** In Settings: a new code for coming back. */
export function Gate({ client, home, refresh }: { client: Client; home: HomeView; refresh: () => Promise<void> }) {
  const { say } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  const [pin, setPin] = useState('');
  if (!home.children.some((c) => !c.adult) || home.me.twoStep) return null;
  return (
    <section data-testid="gate-settings">
      <h2 className="text-[1.5rem]">{say(P.gate)}</h2>
      <p className="mt-2 mb-4">{say(P.gateBody)}</p>
      <form className="max-w-[320px]" onSubmit={(e) => { e.preventDefault(); void act('gateSet', { pin }).then((r) => { if (r) { setPin(''); note(say(P.gateSaved)); } }); }}>
        <Four fresh value={pin} set={setPin} label={say(P.gateNew)} />
        <button className="btn btn-line mt-3" disabled={busy || pin.length !== 4}>{say(P.gateSave)}</button>
      </form>
      <Problem fault={fault} />
    </section>
  );
}
