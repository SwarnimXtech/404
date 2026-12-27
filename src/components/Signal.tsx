import { useState } from 'react';
import { HeartHandshake } from 'lucide-react';
import { fill, useApp } from '../app';
import { CONTACTS } from '../content/contacts';
import { SIGNAL as T } from '../content/private';
import type { Client } from '../family/client';
import type { HomeView } from '../family/service';
import { CallButton } from './Bits';
import { Problem } from './ChatApp';
import { useAct } from './Family';
import { note, Pick, Sheet } from './Kit';

/** Tells one adult that help is wanted, and nothing else. */
export function Signal({ client, home, refresh }: { client: Client; home: HomeView; refresh?: () => Promise<void> }) {
  const { say } = useApp();
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState('first');
  const { act, fault, busy } = useAct(client, refresh);
  if (!home.alertsTo) return null;
  const send = async (now: boolean) => {
    const r = await act<{ name: string }>('askHelp', { now, ...(who !== 'first' && { who }) });
    if (!r) return;
    setOpen(false);
    note(fill(say(T.sent), r));
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-4 rounded-(--radius-m) bg-teal px-5 py-4 text-start text-white hover:bg-teal-dark">
        <HeartHandshake size={26} strokeWidth={1.8} className="flex-none" aria-hidden="true" />
        <span><span className="block font-head text-lg leading-snug font-bold">{say(T.title)}</span><span className="block text-sm">{say(T.body)}</span></span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={say(T.open)} close={say(T.close)}>
        <p className="mt-1.5 text-sm text-quiet">{say(T.body)}</p>
        {home.alsoTo.length > 0 && (
          <div className="mt-5">
            <p className="label mb-2">{say(T.who)}</p>
            <Pick label={say(T.who)} options={[['first', home.alertsTo.name], ...home.alsoTo.map((g) => [g.id, g.name] as const)]} value={who} onPick={setWho} />
          </div>
        )}
        <div className="mt-5 flex flex-col gap-2.5">
          <button type="button" className="btn btn-main" disabled={busy} onClick={() => void send(false)}>{say(T.talk)}</button>
          <button type="button" className="btn btn-red" disabled={busy} onClick={() => void send(true)}>{say(T.now)}</button>
        </div>
        <div className="mt-3"><Problem fault={fault} /></div>
        <div className="mt-4 border-t border-line pt-4">
          <p className="mb-2.5 text-sm">{say(T.other)}</p>
          <CallButton contact={CONTACTS.find((c) => c.id === 'child')!} />
        </div>
      </Sheet>
    </>
  );
}
