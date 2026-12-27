import { useEffect, useState, type ReactNode } from 'react';
import { useApp } from '../app';
import { MORE as T } from '../content/more';
import { findClient } from '../family/client';
import type { HomeView } from '../family/service';
import { useDraft } from '../session';

/**
 * Shows a tool that belongs to Premium. A family with Premium or Family goes straight in. Everyone else sees
 * which plan it is part of, and can open it for this visit, because the concept charges nothing.
 */
export function PremiumOnly({ children }: { children: ReactNode }) {
  const { say } = useApp();
  const [open, setOpen] = useDraft('premium-trial', false);
  const [paid, setPaid] = useState(false);
  useEffect(() => {
    let here = true;
    void findClient().then((c) => c.call<HomeView>('home')).then((h) => here && setPaid(h.me.plan !== 'free'), () => {});
    return () => { here = false; };
  }, []);
  if (paid || open) return <>{children}</>;
  return (
    <div className="mt-8 rounded-(--radius-m) border border-teal bg-teal-wash px-5 py-6 sm:px-7" data-testid="gate">
      <h2 className="text-h3">{say(T.gate)}</h2>
      <p className="mt-1.5 max-w-[60ch]">{say(T.gateBody)}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="button" className="btn btn-main" onClick={() => setOpen(true)}>{say(T.gateOpen)}</button>
        <a href="#plans" className="link link-row">{say(T.gateSee)}</a>
      </div>
    </div>
  );
}

/** A row of choices that wraps onto more lines, for picking one or several. */
export function Chips({ label, items, on, pick }: { label: string; items: readonly { id: string; name: string }[]; on: string[]; pick: (id: string) => void }) {
  return (
    <fieldset>
      <legend className="label mb-2">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((x) => {
          const is = on.includes(x.id);
          return <button key={x.id} type="button" aria-pressed={is} onClick={() => pick(x.id)} className="chip">{x.name}</button>;
        })}
      </div>
    </fieldset>
  );
}
