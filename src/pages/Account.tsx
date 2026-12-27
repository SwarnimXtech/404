import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, Play, Smile, UsersRound } from 'lucide-react';
import { useApp } from '../app';
import { CopyButton } from '../components/Bits';
import { Problem } from '../components/ChatApp';
import { Born, Line, Password, useAct } from '../components/Family';
import { Portal } from '../components/Portal';
import { Footer, Header } from '../components/Shell';
import { Digits } from '../components/Security';
import { FAMILY as T } from '../content/family';
import { SECURITY } from '../content/notices';
import { DOOR, NAV, PORTAL as P } from '../content/portal';
import { deviceName, findClient, stretch, weak, type Client } from '../family/client';
import { useHome } from '../family/use';
import { remember } from '../session';

function Recovery({ code, done }: { code: string; done: () => void }) {
  const { say } = useApp();
  return (
    <div className="max-w-[620px]">
      <h1 tabIndex={-1} ref={(e) => e?.focus()} className="text-page">{say(T.recoveryTitle)}</h1>
      <p className="mt-6 rounded-(--radius-m) bg-teal-wash px-5 py-5 text-center font-head text-[1.375rem] font-bold tracking-wide text-navy select-all sm:text-[1.625rem]" data-testid="recovery">{code}</p>
      <p className="mt-5">{say(T.recoveryBody)}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn btn-main" onClick={done}>{say(T.recoveryDone)}</button>
        <CopyButton text={code} label={say(T.copy)} />
      </div>
    </div>
  );
}

function SignedOut({ client, enter, showCode }: { client: Client; enter: () => Promise<void>; showCode: (c: string) => void }) {
  const { say } = useApp();
  const [who, setWho] = useState<'adult' | 'young' | null>(null);
  const [tab, setTab] = useState<'up' | 'in' | 'lost'>('up');
  const [f, setF] = useState({ name: '', username: '', password: '', born: '', code: '', digits: '' });
  const [two, setTwo] = useState(false);
  const [poor, setPoor] = useState(false);
  const { act, fault, setFault, busy } = useAct(client);
  const put = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));
  const year = new Date().getFullYear();
  useEffect(() => { if (fault === 'totp') setTwo(true); }, [fault]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (who === 'young') {
      if (await act('pair', { code: f.code, device: deviceName() })) await enter();
      return;
    }
    const isWeak = tab !== 'in' && weak(f.password, f.username);
    setPoor(isWeak);
    setFault(null);
    if (isWeak) return;
    const username = f.username.trim().toLowerCase();
    const r = await act<{ recovery?: string }>({ up: 'signup', in: 'login', lost: 'recover' }[tab], async () => ({ ...(tab === 'up' && { name: f.name, born: f.born }), ...(tab === 'lost' && { code: f.code }), ...(tab === 'in' && f.digits && { digits: f.digits }), username, device: deviceName(), proof: await stretch(username, f.password) }));
    if (!r) return;
    if (r.recovery) showCode(r.recovery);
    else await enter();
  };

  if (!who) {
    return (
      <>
        <h1 tabIndex={-1} className="text-page">{say(P.choose)}</h1>
        <div className="mt-7 flex flex-col gap-3.5">
          {([['adult', P.parentCard, P.parentCardBody, UsersRound], ['young', P.childCard, P.childCardBody, Smile]] as const).map(([w, title, body, Icon]) => (
            <button key={w} type="button" onClick={() => { setWho(w); setFault(null); }} className="card group flex items-center gap-4 p-5 text-start hover:border-navy sm:p-6">
              <Icon size={28} strokeWidth={1.8} className="flex-none text-teal" aria-hidden="true" />
              <span className="min-w-0 flex-1"><span className="block font-head text-h3 leading-tight font-bold text-navy">{say(title)}</span><span className="mt-1 block text-[1rem] text-quiet">{say(body)}</span></span>
              <ArrowRight size={21} className="flex-none text-navy" aria-hidden="true" />
            </button>
          ))}
        </div>
        <a href="#demo" className="link link-row mt-5"><Play size={17} aria-hidden="true" />{say(DOOR.demo)}</a>
        <details className="more mt-8 border-t border-line pt-2">
          <summary className="flex min-h-11 items-center justify-between font-semibold text-navy">{say(T.notHome)}<ChevronDown size={18} className="turn" aria-hidden="true" /></summary>
          <p className="mt-1">{say(T.notHomeBody)}</p>
          <a href="#help" className="link link-row mt-1">{say(T.getHelp)}</a>
        </details>
      </>
    );
  }
  return (
    <>
      <button type="button" className="link link-row" onClick={() => { setWho(null); setFault(null); setPoor(false); }}><ArrowLeft size={18} aria-hidden="true" />{say(P.back)}</button>
      <h1 tabIndex={-1} className="mt-2 text-page">{say(who === 'young' ? NAV.childPortal : NAV.parentPortal)}</h1>
      <form onSubmit={submit} className="mt-7 flex flex-col gap-6">
        {who === 'young' ? (
          <>
            <div>
              <h3>{say(T.consentTitle)}</h3>
              <ol className="mt-2 list-decimal space-y-2 pl-5 marker:font-bold marker:text-teal-dark">{T.consent.map((c) => <li key={c.en}>{say(c)}</li>)}</ol>
            </div>
            <Line id="code" label={say(T.code)} value={f.code} set={put('code')} autoCapitalize="characters" autoComplete="one-time-code" spellCheck={false} maxLength={12} placeholder="ABCD-2345" />
          </>
        ) : (
          <>
            <div className="choices" role="group">
              {(['up', 'in', 'lost'] as const).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => { setTab(k); setFault(null); setPoor(false); }}>{say(T.tabs[k])}</button>)}
            </div>
            {tab === 'up' && <Line id="name" label={say(T.name)} hint={say(T.nameHint)} value={f.name} set={put('name')} autoComplete="given-name" maxLength={40} />}
            <Line id="username" label={say(T.username)} hint={tab === 'up' ? say(T.usernameHint) : undefined} value={f.username} set={put('username')} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} pattern="[A-Za-z0-9_.]{3,20}" />
            {tab === 'lost' && <Line id="code" label={say(T.recoveryCode)} value={f.code} set={put('code')} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={30} />}
            <Password label={say(tab === 'lost' ? T.passwordNew : T.password)} hint={tab === 'in' ? undefined : say(T.passwordHint)} value={f.password} set={put('password')} fresh={tab !== 'in'} />
            {tab === 'in' && two && <div><Digits value={f.digits} set={put('digits')} label={say(SECURITY.digitsIn)} /><p className="hint mt-1.5">{say(SECURITY.digitsLost)}</p></div>}
            {tab === 'up' && <Born value={f.born} set={put('born')} from={year - 100} to={year} />}
          </>
        )}
        {poor && <p role="alert" className="problem">{say(T.weak)}</p>}
        <Problem fault={fault} />
        <button className="btn btn-main" disabled={busy}>{busy ? say(T.working) : who === 'young' ? say(T.codeButton) : say(tab === 'lost' ? T.setPassword : T.tabs[tab])}</button>
      </form>
    </>
  );
}

/** Signed in, the portal fills the screen. Signed out, one question: whose portal? */
function Family({ client, chats }: { client: Client; chats: boolean }) {
  const { say } = useApp();
  const [recovery, setRecovery] = useState('');
  // The old portal stays until the new one is here, so nothing flashes in between.
  const { data, fault, again } = useHome(client, 5000, 'home');
  useEffect(() => { if (data || fault === 'auth') remember('in', data && fault !== 'auth' ? '1' : ''); }, [data, fault]);
  const notice = client.where === 'page' ? say(T.pageOnly) : undefined;
  if (!recovery && data && fault !== 'auth') return <Portal key={data.me.id} client={client} home={data} refresh={again} leave={again} showCode={setRecovery} notice={notice} first={chats ? 'chats' : undefined} />;
  return (
    <>
      <Header section="account" />
      <div className="wrap max-w-[620px]! pt-8 pb-20 lg:pt-14">
        {recovery ? <Recovery code={recovery} done={() => { setRecovery(''); void again(); }} /> : (
          <>
            {fault === 'auth' ? <SignedOut client={client} enter={again} showCode={setRecovery} /> : <><h1 tabIndex={-1} className="text-page">{say(T.title)}</h1><div className="mt-5">{fault ? <Problem fault={fault} /> : <p role="status">{say(T.working)}</p>}</div></>}
          </>
        )}
      </div>
      <Footer />
    </>
  );
}

export function Account({ chats }: { chats: boolean }) {
  const { say } = useApp();
  const [client, setClient] = useState<Client | null>(null);
  useEffect(() => void findClient().then(setClient), []);
  return client ? <Family client={client} chats={chats} /> : <p role="status" className="p-10">{say(T.working)}</p>;
}
