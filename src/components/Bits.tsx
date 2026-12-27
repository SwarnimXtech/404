import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check as Tick, Copy, Phone } from 'lucide-react';
import { digits, useApp } from '../app';
import { CONTACTS, type Contact } from '../content/contacts';
import type { Level } from '../engine/types';

/** A chat line with its explanation joined to it by a rule. */
export function Noted({ children, note, red }: { children: ReactNode; note?: ReactNode; red?: boolean }) {
  if (!note) return <div className="noted"><div>{children}</div></div>;
  return (
    <div className="noted" style={red ? ({ '--rule': 'var(--color-red)' } as React.CSSProperties) : undefined}>
      <div>{children}</div>
      <div className="note">{note}</div>
    </div>
  );
}

const ORDER: Level[] = ['few', 'some', 'many', 'urgent'];
/** Four named steps. There is no number or percentage, because the rules are not a validated scale. */
export function Scale({ level, names }: { level: Level; names: string[] }) {
  const at = ORDER.indexOf(level);
  return (
    <ol className="grid grid-cols-4 gap-1.5">
      {names.map((n, i) => (
        <li key={n} aria-current={i === at ? 'step' : undefined}>
          <span className={`block h-2 ${i <= at ? (level === 'urgent' ? 'bg-red' : 'bg-navy') : 'bg-line'}`} />
          <span className={`mt-1.5 block text-xs leading-snug ${i === at ? 'font-bold text-navy' : 'text-quiet'}`}>{n}</span>
        </li>
      ))}
    </ol>
  );
}

export function CopyButton({ text, label, main }: { text: string; label: string; main?: boolean }) {
  const { t } = useApp();
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => setState('idle'), [text]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('ok');
    } catch {
      setState('fail');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 4000);
  };
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <button type="button" onClick={copy} className={`btn ${main ? 'btn-main' : 'btn-line'}`}>
        {state === 'ok' ? <Tick size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
        {state === 'ok' ? t.result.copied : label}
      </button>
      <span role="status" className={state === 'fail' ? 'text-sm text-red-dark' : 'sr-only'}>
        {state === 'fail' ? t.result.copyFail : state === 'ok' ? t.result.copied : ''}
      </span>
    </span>
  );
}

export function CallButton({ contact, main }: { contact: Contact; main?: boolean }) {
  const { t, lang, say } = useApp();
  return (
    <a href={`tel:${contact.tel}`} className={`btn ${main ? 'btn-red' : 'btn-line'} whitespace-nowrap`} aria-label={`${t.help.call} ${digits(contact.number, lang)}, ${say(contact.name)}`}>
      <Phone size={18} aria-hidden="true" />
      {t.help.call} {digits(contact.number, lang)}
    </a>
  );
}

export function ContactRows({ ids, sources }: { ids?: Contact['id'][]; sources?: boolean }) {
  const { say, t, lang } = useApp();
  const list = ids ? ids.map((id) => CONTACTS.find((c) => c.id === id)!) : CONTACTS;
  return (
    <ul className="rows">
      {list.map((c) => (
        <li key={c.id} className="grid items-center gap-x-8 gap-y-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <p className="font-head text-lg font-bold text-(--strong,var(--color-navy))">{say(c.name)}</p>
            <p className="mt-0.5 max-w-[60ch] text-sm">{say(c.use)}</p>
            <p className="mt-1 text-sm opacity-85">
              {say(c.hours)}
              {sources && (
                <>
                  {' '}
                  <a href={c.source.url} rel="noreferrer" target="_blank" className="underline underline-offset-3">
                    {t.help.source}: {c.source.label}
                  </a>
                </>
              )}
            </p>
          </div>
          <a href={`tel:${c.tel}`} className="btn btn-line justify-self-start whitespace-nowrap sm:min-w-[210px]" aria-label={`${t.help.call} ${digits(c.number, lang)}, ${say(c.name)}`}>
            <Phone size={18} aria-hidden="true" />
            <span className="font-head text-lg font-bold">{digits(c.number, lang)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
