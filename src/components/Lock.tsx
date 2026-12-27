import { useState, type FormEvent } from 'react';
import { LockKeyhole, LockKeyholeOpen } from 'lucide-react';
import { fill, useApp } from '../app';
import { LOCK as T } from '../content/private';
import type { Client } from '../family/client';
import type { Contact, HomeView } from '../family/service';
import { Problem } from './ChatApp';
import { useAct } from './Family';
import { Sheet } from './Kit';
import { day } from './Page';

function Code({ value, set, label, fresh }: { value: string; set: (v: string) => void; label: string; fresh?: boolean }) {
  return (
    <label className="label mt-5 block">
      {label}
      <input className="field mt-1.5 text-center text-xl font-semibold tracking-[0.35em]" type="password" inputMode="numeric" autoComplete={fresh ? 'new-password' : 'off'} value={value} maxLength={8} onChange={(e) => set(e.target.value.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d))).replace(/\D/g, ''))} />
    </label>
  );
}

/** The lock in a chat's header. The first time, it asks for a code and says what the lock does and does not do. */
export function LockButton({ client, home, contact, refresh }: { client: Client; home: HomeView; contact: Contact; refresh: () => Promise<void> }) {
  const { say } = useApp();
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState('');
  const { act, fault, busy } = useAct(client, refresh);
  const on = contact.lock === 'open';
  const set = async (e?: FormEvent) => {
    e?.preventDefault();
    if (await act('lockSet', { id: contact.id, on: !on, ...(!home.pin && { pin }) })) {
      setOpen(false);
      setPin('');
    }
  };
  const label = say(on ? T.unlock : T.lock);
  const Icon = on ? LockKeyhole : LockKeyholeOpen;
  return (
    <>
      <button type="button" title={label} aria-label={label} onClick={() => (on ? void set() : setOpen(true))} className={`grid size-11 flex-none place-items-center rounded-full hover:bg-mist ${on ? 'text-teal-dark' : 'text-quiet hover:text-navy'}`}><Icon size={20} aria-hidden="true" /></button>
      <Sheet open={open} onClose={() => setOpen(false)} title={say(T.lock)} close={say(T.cancel)}>
        <form onSubmit={(e) => void set(e)}>
          <p className="mt-2">{say(T.body)}</p>
          <p className="mt-3 rounded-(--radius-s) bg-teal-wash px-4 py-3 text-sm text-navy">{home.alertsTo && !contact.family ? fill(say(T.still), { name: home.alertsTo.name }) : say(T.stillNone)}</p>
          {!home.pin && <Code fresh value={pin} set={setPin} label={say(T.choose)} />}
          <div className="mt-3"><Problem fault={fault} /></div>
          <button className="btn btn-main mt-4 w-full" disabled={busy || (!home.pin && pin.length < 4)}>{say(T.lock)}</button>
        </form>
      </Sheet>
    </>
  );
}

/** Stands where the chat would be until the code is typed. */
export function LockGate({ client, home, refresh, back }: { client: Client; home: HomeView; refresh: () => Promise<void>; back: () => void }) {
  const { say, lang } = useApp();
  const [pin, setPin] = useState('');
  const { act, fault, busy } = useAct(client, refresh);
  return (
    <div className="grid h-full place-items-center overflow-y-auto bg-paper p-6">
      <form className="w-full max-w-[340px] text-center" onSubmit={(e) => { e.preventDefault(); void act('lockOpen', { pin }); }}>
        <LockKeyhole size={34} strokeWidth={1.6} className="mx-auto text-teal" aria-hidden="true" />
        <h1 className="mt-3 text-[1.5rem]">{say(T.title)}</h1>
        <Code value={pin} set={setPin} label={say(T.code)} />
        <div className="mt-3 text-start"><Problem fault={fault} /></div>
        <button className="btn btn-main mt-3 w-full" disabled={busy || pin.length < 4}>{say(T.open)}</button>
        <div className="mt-3 flex justify-center gap-6 text-sm">
          <button type="button" className="link min-h-11" onClick={back}>{say(T.cancel)}</button>
          {!home.pin?.off && <button type="button" className="link min-h-11" onClick={() => void act('lockForgot')}>{say(T.forgot)}</button>}
        </div>
        {home.pin?.off && <p role="status" className="mt-2 text-start text-sm">{fill(say(T.forgotBody), { date: day(home.pin.off, lang) })}</p>}
      </form>
    </div>
  );
}
