import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CircleAlert, EyeOff } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { MORE } from '../content/toolkit';
import { MAX_CHARS, type Mode, type Service } from '../engine/check';
import { assign, finalText, type ReviewLine } from '../engine/mask';

interface Props {
  lines: ReviewLine[];
  setLines: (l: ReviewLine[]) => void;
  /** Undefined while the page is still looking for a service. */
  ai: Service | null | undefined;
  mode: Mode;
  setMode: (m: Mode) => void;
  busy: boolean;
  onBack: () => void;
  onSubmit: (text: string) => void;
}

export function Review({ lines, setLines, ai, mode, setMode, busy, onBack, onSubmit }: Props) {
  const { t, lang, say } = useApp();
  const r = t.review;
  const list = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState(0);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(navigator.onLine);
    addEventListener('online', on);
    addEventListener('offline', on);
    return () => {
      removeEventListener('online', on);
      removeEventListener('offline', on);
    };
  }, []);

  const text = finalText(lines);
  const hidden = lines.reduce((n, l) => n + l.tokens.filter((x) => x.mask && x.auto).length, 0);
  const long = text.length > MAX_CHARS;

  const toggle = (li: number, ti: number) =>
    setLines(
      lines.map((l, i) =>
        i !== li ? l : { ...l, tokens: l.tokens.map((x, j) => (j !== ti ? x : { ...x, mask: x.mask ? null : 'hidden' })) },
      ),
    );

  // One tab stop for all words. Arrow keys move between them.
  const onKey = (e: React.KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = [...list.current!.querySelectorAll<HTMLButtonElement>('.word')];
    const next = Math.min(all.length - 1, Math.max(0, cursor + step));
    setCursor(next);
    all[next].focus();
  };

  let n = -1;
  return (
    <>
      <h1 tabIndex={-1} className="text-page">{r.title}</h1>
      <p className="lead mt-3">{r.intro}</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
        <div>
          <p className="flex items-center gap-2.5 text-sm font-medium text-navy" role="status">
            <EyeOff size={18} aria-hidden="true" className="flex-none text-teal" />
            {hidden === 1 ? r.hiddenOne : hidden ? fill(r.hiddenCount, { n: digits(hidden, lang) }) : r.hiddenNone}
          </p>
          <div ref={list} role="group" aria-label={r.listLabel} onKeyDown={onKey} className="rows mt-3 max-h-[60vh] overflow-y-auto border-x border-line bg-white" data-testid="review">
            {lines.map((l, li) => (
              <div key={li} className="grid gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[150px_minmax(0,1fr)] sm:px-5">
                <label className="self-start">
                  <span className="sr-only">{r.who}</span>
                  <select
                    className="min-h-9 w-[150px] max-w-full cursor-pointer rounded-[3px] border border-line bg-paper px-2 text-sm font-semibold text-navy hover:border-quiet"
                    value={l.speaker}
                    onChange={(e) => setLines(assign(lines, li, e.target.value as 'me' | 'them'))}
                  >
                    {l.speaker === 'unknown' && <option value="unknown">{r.unknown}</option>}
                    <option value="them">{l.speaker === 'them' && l.label !== 'Person A' ? `${r.them} (${l.label.slice(-1)})` : r.them}</option>
                    <option value="me">{r.me}</option>
                  </select>
                </label>
                <p className="leading-relaxed">
                  {l.tokens.map((x, ti) => {
                    n += 1;
                    const at = n;
                    return (
                      <button
                        key={ti}
                        type="button"
                        className="word"
                        aria-pressed={Boolean(x.mask)}
                        tabIndex={at === cursor ? 0 : -1}
                        onFocus={() => setCursor(at)}
                        onClick={() => toggle(li, ti)}
                      >
                        {x.mask ? r.masks[x.mask] : x.text}
                      </button>
                    );
                  })}
                </p>
              </div>
            ))}
          </div>
          <p className="hint mt-3">{r.whoHint}</p>
          <button type="button" onClick={onBack} disabled={busy} className="link link-row mt-2">
            <ArrowLeft size={18} aria-hidden="true" /> {r.edit}
          </button>
        </div>

        <form
          className="lg:sticky lg:top-24 lg:self-start"
          onSubmit={(e) => {
            e.preventDefault();
            if (!long && !busy) onSubmit(text);
          }}
        >
          <fieldset disabled={busy}>
            <legend className="mb-3 font-head text-h3 font-bold tracking-tight text-navy">{r.modeTitle}</legend>
            {(['ai', 'basic'] as Mode[]).map((m) => {
              const off = m === 'ai' && (!ai || !online);
              return (
                <label key={m} className="option">
                  <input type="radio" name="mode" value={m} checked={mode === m} disabled={off} onChange={() => setMode(m)} />
                  <span className="font-semibold text-navy">{r[m]}</span>
                  <span className="col-start-2 text-sm text-quiet">
                    {m === 'basic' ? r.basicBody : ai === 'claude' ? say(MORE.claudeBody) : r.aiBody}
                    {off && <strong className="mt-1 block font-semibold text-ink">{!online ? r.aiOffline : ai === undefined ? say(MORE.looking) : r.aiOff}</strong>}
                  </span>
                </label>
              );
            })}
          </fieldset>
          {long && <p className="problem mt-4" role="alert"><CircleAlert size={18} aria-hidden="true" />{r.long}</p>}
          <button type="submit" disabled={long || busy} className="btn btn-main mt-5 w-full">{mode === 'ai' ? r.submitAi : r.submit}</button>
          <div role="status" className="mt-4 min-h-14">
            {busy && (
              <>
                <div className="bar busy"><span /></div>
                <p className="mt-2 text-sm"><strong className="font-semibold text-navy">{r.checking}.</strong> {r.checkingBody}</p>
              </>
            )}
          </div>
        </form>
      </div>
    </>
  );
}
