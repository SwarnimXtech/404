import { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, SendHorizontal, ShieldCheck } from 'lucide-react';
import { fill, go, useApp } from '../app';
import { CallButton } from '../components/Bits';
import { TellBox } from '../components/TellBox';
import { ANSWERS, ASK as T, CHIPS, type Topic } from '../content/ask';
import { CONTACTS } from '../content/contacts';
import { reply, type Reply, type Said } from '../engine/ask';
import { findService, MAX_CHARS, type Service } from '../engine/check';
import { firstLink } from '../engine/link';
import { soon } from '../engine/lm';
import { talk } from '../engine/talk';
import type { ReplyLang } from '../engine/types';
import { sort } from '../share';

interface Turn extends Said {
  id: number;
  reply?: Reply;
  /** The AI was asked and did not answer. */
  fell?: boolean;
}

/** Kept in memory only, so that a visit to Get help and back does not lose the conversation. */
let kept: Turn[] = [];
let device = false;
const START: Topic[] = ['photo_ask', 'blackmail', 'stranger', 'agreed', 'tell', 'locked'];

export function Ask() {
  const { say, lang, t, incoming, setIncoming } = useApp();
  const [turns, setTurns] = useState<Turn[]>(kept);
  const [text, setText] = useState('');
  const [first, setFirst] = useState('');
  const [busy, setBusy] = useState(false);
  const [soFar, setSoFar] = useState('');
  const [service, setService] = useState<Service | null>(null);
  const [onDevice, setOnDevice] = useState(device);
  const [telling, setTelling] = useState<number | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController>(undefined);
  const tongue = [...turns].reverse().find((x) => x.reply)?.reply?.tongue ?? lang;
  const ai = service !== null && !onDevice;

  useEffect(() => {
    let here = true;
    void soon();
    void findService().then((s) => here && setService(s));
    return () => {
      here = false;
      abort.current?.abort();
    };
  }, []);
  const keep = (next: Turn[]) => {
    kept = next;
    setTurns(next);
  };
  useEffect(() => {
    if (turns.length || busy) end.current?.scrollIntoView({ block: 'end' });
  }, [turns.length, busy, soFar]);

  const send = async (words: string, picked?: Topic) => {
    const now = words.trim().slice(0, MAX_CHARS);
    if (!now || busy) return;
    const before = turns;
    const asked: Turn = { id: Date.now(), me: true, text: now };
    keep([...before, asked]);
    setText('');
    if (box.current) box.current.style.height = '';
    if (!picked && firstLink(now) && sort({ text: now, file: null })?.kind === 'link') {
      keep(before);
      setIncoming({ kind: 'link', text: now });
      go('links');
      return;
    }
    setBusy(true);
    await soon();
    let answer = reply(now, before, tongue, picked);
    let fell = false;
    // When someone may be in danger, the fixed help comes first and nothing is sent anywhere.
    if (ai && !answer.danger) {
      const control = new AbortController();
      abort.current = control;
      try {
        const said = await talk('sajag', [...before, asked], setSoFar, control.signal);
        answer = { ...answer, text: said, steps: [], from: 'ai' };
      } catch (e) {
        if (control.signal.aborted) return;
        fell = true;
        if ((e as { code?: string }).code === 'not_granted') setOnDevice((device = true));
      }
    }
    setSoFar('');
    setBusy(false);
    keep([...before, asked, { id: asked.id + 1, me: false, text: [answer.text, ...answer.steps].join('\n'), ...(answer.topic && { topic: answer.topic }), reply: answer, fell }]);
  };
  // Something typed on the front page is answered here at once.
  useEffect(() => {
    if (incoming?.kind !== 'ask') return;
    setIncoming(null);
    void findService().then((s) => { setService(s); setFirst(incoming.text); });
  }, [incoming]);
  useEffect(() => {
    if (!first) return;
    setFirst('');
    void send(first);
  }, [first]);
  const again = () => {
    abort.current?.abort();
    setBusy(false);
    setSoFar('');
    setTelling(null);
    keep([]);
    box.current?.focus();
  };

  const chip = 'chip disabled:text-quiet';
  const last = turns[turns.length - 1];
  const script = (l: ReplyLang) => (l === 'rn' ? 'ne-Latn' : l);

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-125px)] w-full max-w-[760px] flex-col px-4 pt-6 sm:px-6 lg:min-h-[calc(100dvh-65px)] lg:pt-10">
      <div className="flex items-start justify-between gap-4">
        <h1 tabIndex={-1} className={turns.length ? 'text-h3' : 'text-page'}>{say(T.title)}</h1>
        {turns.length > 0 && <button type="button" onClick={again} className="link -mt-2 inline-flex min-h-11 flex-none items-center gap-1.5 text-sm"><RotateCcw size={16} aria-hidden="true" />{say(T.again)}</button>}
      </div>
      {!turns.length && (
        <>
          <p className="lead mt-3">{say(T.intro)}</p>
          <p className="mt-8 text-sm font-semibold text-quiet">{say(T.start)}</p>
          <div className="mt-3 flex flex-wrap gap-2">{START.map((id) => <button key={id} type="button" className={chip} onClick={() => void send(CHIPS[id][lang], id)}>{CHIPS[id][lang]}</button>)}</div>
        </>
      )}
      <div role="log" aria-label={say(T.title)} className="flex flex-1 flex-col gap-4 py-5">
        {turns.map((x) => {
          if (x.me) return <p key={x.id} className="bubble bubble-me max-w-[88%]! self-end whitespace-pre-wrap [overflow-wrap:anywhere]">{x.text}</p>;
          const r = x.reply!;
          const a = r.topic ? ANSWERS[r.topic] : undefined;
          const newest = x === last && !busy;
          const next = (a?.next ?? (r.topic ? [] : r.maybe?.length ? r.maybe : START)).slice(0, 4);
          const more = a?.more && !turns.some((o) => !o.me && o !== x && o.topic === r.topic) && r.from === 'device';
          return (
            <div key={x.id} data-testid="answer" data-topic={r.topic ?? ''} data-from={r.from} lang={script(r.tongue)} className={`rounded-(--radius-m) border bg-white px-4 py-4 sm:px-5 ${r.danger ? 'border-red' : 'border-line'}`}>
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-ink">{r.text}</p>
              {r.steps.length > 0 && <ol className="mt-3 list-decimal space-y-1.5 pl-5 marker:font-bold marker:text-teal-dark">{r.steps.map((s) => <li key={s}>{s}</li>)}</ol>}
              {x.fell && <p className="mt-3 text-sm text-quiet" lang={lang}>{say(T.fell)}</p>}
              {a?.call && <div className="mt-4 flex flex-wrap gap-2" lang={lang}>{a.call.map((id, i) => <CallButton key={id} contact={CONTACTS.find((c) => c.id === id)!} main={r.danger && !i} />)}</div>}
              {(a?.go || r.chat || a?.tell) && (
                <div className="mt-2 flex flex-wrap gap-x-5" lang={lang}>
                  {r.chat && <button type="button" className="link link-row" onClick={() => { setIncoming({ kind: 'text', text: turns[turns.indexOf(x) - 1].text }); go('check'); }}>{say(T.full)}<ArrowRight size={16} aria-hidden="true" /></button>}
                  {a?.tell && <button type="button" className="link link-row" aria-expanded={telling === x.id} onClick={() => setTelling(telling === x.id ? null : x.id)}>{say(T.write)}</button>}
                  {a?.go?.map((id) => <a key={id} href={`#${id}`} className="link link-row">{say(T.go[id])}<ArrowRight size={16} aria-hidden="true" /></a>)}
                </div>
              )}
              {telling === x.id && a?.tell && <div lang={lang}><TellBox what={a.tell} tongue={r.tongue} /></div>}
              {newest && (more || next.length > 0) && !r.danger && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {more && <button type="button" className={chip} onClick={() => void send(CHIPS.yes[r.tongue], 'yes')}>{CHIPS.yes[r.tongue]}</button>}
                  {next.map((id) => <button key={id} type="button" className={chip} onClick={() => void send(CHIPS[id][r.tongue], id)}>{CHIPS[id][r.tongue]}</button>)}
                </div>
              )}
            </div>
          );
        })}
        {busy && <div role="status" className="rounded-(--radius-m) border border-line bg-white px-4 py-4 sm:px-5"><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{soFar || <span className="text-quiet">{say(T.thinking)}</span>}</p></div>}
        <div ref={end} className="scroll-mb-48" />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-20 -mx-4 border-t border-line bg-paper px-4 pt-3 pb-3 sm:-mx-6 sm:px-6 lg:bottom-0">
        <div className="flex items-end gap-2">
          <textarea
            ref={box}
            rows={1}
            aria-label={say(T.box)}
            placeholder={say(T.hint)}
            className="field max-h-40 min-h-12 min-w-0 flex-1 resize-none bg-white py-2.5"
            value={text}
            maxLength={MAX_CHARS}
            onChange={(e) => { setText(e.target.value); e.target.style.height = 'auto'; e.target.style.height = `${e.target.scrollHeight + 2}px`; }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(hover: hover)').matches) { e.preventDefault(); void send(text); } }}
          />
          <button className="btn btn-main size-12 flex-none rounded-full p-0" disabled={busy || !text.trim()} aria-label={say(T.send)}><SendHorizontal size={20} aria-hidden="true" /></button>
        </div>
        <p className="mt-2 flex gap-1.5 text-xs leading-snug text-quiet" data-testid="where">
          <ShieldCheck size={15} className="flex-none text-teal" aria-hidden="true" />
          <span>{ai ? fill(say(T.withAi), { name: say(T.names[service]) }) : say(T.onDevice)} {service && <button type="button" className="link" onClick={() => setOnDevice((device = !onDevice))}>{say(onDevice ? T.useAi : T.useDevice)}</button>} <a href="#help" className="link">{t.nav.help}</a></span>
        </p>
      </form>
    </div>
  );
}
