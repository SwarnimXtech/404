import { useCallback, useEffect, useState } from 'react';
import { Check, KeyRound, Smartphone } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { PLANS, PRICE } from '../content/business';
import { SECURITY as T } from '../content/notices';
import { FAMILY as F } from '../content/family';
import { stretch, type Client } from '../family/client';
import type { Device, HomeView } from '../family/service';
import { CopyButton } from './Bits';
import { Problem } from './ChatApp';
import { Password, useAct } from './Family';
import { day } from './Page';

type Refresh = () => Promise<void>;
/** Nepali figures become western ones, and everything else goes. */
export const western = (s: string) => s.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d))).replace(/\D/g, '');

export function Digits({ value, set, label }: { value: string; set: (v: string) => void; label: string }) {
  return <label className="label block">{label}<input className="field mt-1.5 text-center text-xl font-semibold tracking-[0.35em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={value} onChange={(e) => set(western(e.target.value))} data-testid="digits" /></label>;
}

function TwoStep({ client, home, refresh }: { client: Client; home: HomeView; refresh: Refresh }) {
  const { say } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [ending, setEnding] = useState(false);
  const [password, setPassword] = useState('');
  if (home.me.twoStep) {
    return (
      <div data-testid="twostep">
        <p className="flex items-center gap-2 font-semibold text-teal-dark"><Check size={18} aria-hidden="true" />{say(T.isOn)}</p>
        {ending ? (
          <form className="mt-4" onSubmit={(e) => { e.preventDefault(); void act('totpOff', async () => ({ proof: await stretch(home.me.username, password) })).then((r) => { if (r) { setEnding(false); setPassword(''); setSecret(''); } }); }}>
            <Password label={say(F.password)} value={password} set={setPassword} />
            <button className="btn btn-line mt-3" disabled={busy || !password}>{say(T.turnOff)}</button>
          </form>
        ) : <button type="button" className="link link-row text-sm" onClick={() => setEnding(true)}>{say(T.turnOff)}</button>}
        <Problem fault={fault} />
      </div>
    );
  }
  return (
    <div data-testid="twostep">
      <h3>{say(T.two)}</h3>
      <p className="mt-1">{say(T.twoBody)}</p>
      {!secret ? <button type="button" className="btn btn-line mt-3" disabled={busy} onClick={() => void act<{ secret: string }>('totpStart').then((r) => r && setSecret(r.secret))}><KeyRound size={18} aria-hidden="true" />{say(T.start)}</button> : (
        <form className="mt-4 rounded-(--radius-s) bg-teal-wash p-4 sm:p-5" onSubmit={(e) => { e.preventDefault(); void act('totpOn', { digits: code }).then((r) => r && setCode('')); }}>
          <p>{say(T.key)}</p>
          <p className="my-3 font-head text-lg font-bold tracking-wider [overflow-wrap:anywhere] text-navy select-all" data-testid="secret">{secret.replace(/(.{4})(?=.)/g, '$1 ')}</p>
          <CopyButton text={secret} label={say(F.copy)} />
          <div className="mt-5"><Digits value={code} set={setCode} label={say(T.digits)} /></div>
          <button className="btn btn-main mt-3" disabled={busy || code.length !== 6}>{say(T.turnOn)}</button>
        </form>
      )}
      <Problem fault={fault} />
    </div>
  );
}

function Devices({ client }: { client: Client }) {
  const { say, lang } = useApp();
  const { act, fault, busy } = useAct(client);
  const [list, setList] = useState<Device[] | null>(null);
  const load = useCallback(() => client.call<{ devices: Device[] }>('devices').then((r) => setList(r.devices), () => {}), [client]);
  useEffect(() => void load(), [load]);
  return (
    <div className="mt-8" data-testid="devices">
      <h3>{say(T.devices)}</h3>
      <ul className="rows mt-2">
        {list?.map((d) => (
          <li key={d.id} className="flex min-h-16 items-center gap-3.5 py-2.5">
            <Smartphone size={20} className="flex-none text-teal" aria-hidden="true" />
            <span className="min-w-0 leading-snug"><span className="block font-semibold text-navy">{d.name}</span><span className="text-sm text-quiet">{d.here ? say(T.here) : fill(say(T.since), { day: day(d.at, lang) })}</span></span>
            {!d.here && <button type="button" className="link ml-auto min-h-11 flex-none text-sm" disabled={busy} aria-label={`${say(T.out)}: ${d.name}`} onClick={() => void act('deviceOut', { id: d.id }).then(load)}>{say(T.out)}</button>}
          </li>
        ))}
      </ul>
      <Problem fault={fault} />
    </div>
  );
}

export function Security({ client, home, refresh, leave }: { client: Client; home: HomeView; refresh: Refresh; leave: Refresh }) {
  const { say, lang } = useApp();
  const { act, fault, busy } = useAct(client, refresh);
  return (
    <section data-testid="security">
      <h2 className="text-[1.5rem]">{say(T.title)}</h2>
      {home.me.safe ? <div className="mt-3"><TwoStep client={client} home={home} refresh={refresh} /><Devices client={client} /></div> : (
        <>
          <p className="mt-2">{say(T.part)}</p>
          {home.me.twoStep && <div className="mt-4"><TwoStep client={client} home={home} refresh={refresh} /></div>}
          <button type="button" className="btn btn-main mt-4" disabled={busy} onClick={() => void act('plan', { plan: home.me.plan, safe: true })}>{say(T.add)}, {lang === 'ne' ? 'रु.' : 'Rs'} {digits(PRICE.safe, lang)} {say(PLANS.perMonth)}</button>
        </>
      )}
      <p className="mt-3"><button type="button" className="link link-row text-sm" disabled={busy} onClick={() => void client.call('outAll').then(leave, () => {})}>{say(T.outAll)}</button></p>
      <Problem fault={fault} />
    </section>
  );
}

/** For a copy without a server: everything it keeps for this person goes, and the first screen comes back. */
export function Erase({ client, leave }: { client: Client; leave: Refresh }) {
  const { say } = useApp();
  const [sure, setSure] = useState(false);
  if (!client.erase) return null;
  return (
    <section data-testid="erase">
      {!sure ? <button type="button" className="link link-row text-sm" onClick={() => setSure(true)}>{say(T.erase)}</button> : (
        <div className="rounded-(--radius-s) bg-red-wash p-5">
          <p>{say(T.eraseBody)}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className="btn btn-line" onClick={() => setSure(false)}>{say(T.cancel)}</button>
            <button type="button" className="btn btn-red" onClick={() => void client.erase!().then(leave)}>{say(T.eraseYes)}</button>
          </div>
        </div>
      )}
    </section>
  );
}
