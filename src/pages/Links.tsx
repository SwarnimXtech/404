import { useEffect, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { fill, useApp } from '../app';
import { ToolHead } from '../components/Page';
import { PROFILE } from '../content/more';
import { LINKS as T } from '../content/toolkit';
import { readLink, type LinkReading } from '../engine/link';

/** The address with the part that names its owner marked, because that is the part people miss. */
function Address({ r }: { r: LinkReading }) {
  const at = r.host.length - r.owner.length;
  return (
    <p className="font-head text-[1.375rem] font-bold [overflow-wrap:anywhere] text-quiet sm:text-[1.625rem]">
      {r.host.slice(0, at)}<span className={`mark ${r.signs.some((s) => s.serious) ? 'mark-red' : ''}`}>{r.owner}</span>
    </p>
  );
}

export function LinkVerdict({ r }: { r: LinkReading }) {
  const { say } = useApp();
  const serious = r.signs.some((s) => s.serious);
  return (
    <div role="status" className={`mt-8 rounded-(--radius-m) border p-5 sm:p-8 ${serious ? 'border-red bg-red-wash' : 'border-line bg-white'}`} data-testid="link-result">
      <h2 className="text-[1.5rem]">{say(serious ? T.serious : r.signs.length ? T.careful : T.nothing)}</h2>
      <p className="mt-5 text-sm">{say(T.owner)}</p>
      <Address r={r} />
      {r.signs.length > 0 && (
        <ul className="mt-5 list-disc space-y-2 pl-5 marker:text-teal">
          {r.signs.map((s) => <li key={s.id}>{fill(say(T.signs[s.id]), { x: s.detail ?? '' })}</li>)}
        </ul>
      )}
      {r.known ? <p className="mt-5">{fill(say(T.known), { name: r.known })}</p> : !r.signs.length && <p className="mt-5">{say(T.nothingBody)}</p>}
      {(serious || r.signs.length > 0) && <p className="mt-5 font-medium text-navy">{say(T.instead)}</p>}
    </div>
  );
}

export function Links() {
  const { say, incoming, setIncoming } = useApp();
  const [text, setText] = useState('');
  const [result, setResult] = useState<LinkReading | null>(null);
  const [bad, setBad] = useState(false);
  const read = (s: string) => {
    const r = readLink(s);
    setResult(r);
    setBad(!r);
  };
  useEffect(() => {
    if (incoming?.kind !== 'link') return;
    setIncoming(null);
    setText(incoming.text);
    read(incoming.text);
  }, [incoming]);

  return (
    <div className="wrap pt-6 pb-20 lg:pt-10 lg:pb-28">
      <ToolHead title={say(T.title)} intro={say(T.intro)} />
      <div className="mt-10 max-w-[820px]">
        <form onSubmit={(e) => { e.preventDefault(); read(text); }}>
          <label htmlFor="link" className="label">{say(T.label)}</label>
          <p id="link-hint" className="hint mt-0.5 mb-3">{say(T.hint)}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input id="link" className="field min-h-12" value={text} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="esewa-bonus.xyz/claim" aria-describedby={`link-hint${bad ? ' link-bad' : ''}`} aria-invalid={bad || undefined} onChange={(e) => { setText(e.target.value); setBad(false); }} />
            <button type="submit" className="btn btn-main flex-none">{say(T.button)}</button>
          </div>
          {bad && <p id="link-bad" role="alert" className="problem mt-3"><CircleAlert size={18} aria-hidden="true" />{say(T.bad)}</p>}
        </form>
        {result && <LinkVerdict r={result} />}
        <p className="mt-6 max-w-[68ch] text-sm">{say(T.opened)}</p>
      </div>

      <a href="#profile" className="link link-row mt-6">{say(PROFILE.title)}</a>
    </div>
  );
}
