import { useState } from 'react';
import { useApp } from '../app';
import { TELL as T } from '../content/more';
import type { ReplyLang } from '../engine/types';
import { CopyButton } from './Bits';
import { Chips } from './Plan';

/** A message to a trusted adult that says what is needed, so it does not turn into a scolding. */
export function message(who: string, what: string, needs: string[], tongue: ReplyLang): string {
  const call = T.people.find((p) => p.id === who)!.call[tongue];
  return [
    T.open[tongue].replace('{who}', call),
    T.things.find((x) => x.id === what)!.say[tongue],
    ...T.needs.filter((n) => needs.includes(n.id)).map((n) => n.say[tongue]),
    T.close[tongue],
  ].join(' ');
}

export function TellBox({ what, tongue }: { what: string; tongue: ReplyLang }) {
  const { say } = useApp();
  const [who, setWho] = useState('mum');
  const [needs, setNeeds] = useState(['listen', 'phone']);
  const [own, setOwn] = useState<string | null>(null);
  const text = own ?? message(who, what, needs, tongue);
  return (
    <div className="mt-3 rounded-(--radius-s) border border-line bg-white p-4" data-testid="tell">
      <div className="flex flex-col gap-4">
        <Chips label={say(T.who)} items={T.people.map((p) => ({ id: p.id, name: say(p.name) }))} on={[who]} pick={(id) => { setWho(id); setOwn(null); }} />
        <Chips label={say(T.need)} items={T.needs.map((p) => ({ id: p.id, name: say(p.name) }))} on={needs} pick={(id) => { setNeeds((n) => (n.includes(id) ? n.filter((x) => x !== id) : [...n, id])); setOwn(null); }} />
        <label className="label">
          {say(T.yours)}
          <textarea lang={tongue === 'en' ? 'en' : 'ne'} className="field mt-1.5 min-h-44 resize-y font-normal" value={text} onChange={(e) => setOwn(e.target.value)} />
        </label>
      </div>
      <div className="mt-3"><CopyButton text={text} label={say(T.copy)} main /></div>
    </div>
  );
}
