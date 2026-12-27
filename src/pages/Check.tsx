import { useEffect, useRef, useState } from 'react';
import { CircleAlert, Paperclip, ShieldCheck } from 'lucide-react';
import { digits, fill, go, useApp } from '../app';
import { Result } from '../components/Result';
import { Review } from '../components/Review';
import { findService, MAX_CHARS, runCheck, type CheckResult, type Mode, type Service } from '../engine/check';
import { firstLink, readLink, type LinkReading } from '../engine/link';
import { finalText, prepare, type ReviewLine } from '../engine/mask';
import { OcrError, readScreenshot, type OcrStage } from '../engine/ocr';
import type { ReplyLang } from '../engine/types';
import { GUEST as G } from '../content/portal';
import { HISTORY } from '../content/toolkit';
import { sort } from '../share';
import { LinkVerdict } from './Links';

type Step = 'add' | 'review' | 'result' | 'link';
type Problem = 'empty' | 'long' | 'type' | 'size' | 'read' | 'load';

const EXAMPLE = `Rohan: timi aru vanda mature chau
Me: thanks haha
Rohan: kun school padhchau?
Rohan: Telegram ma aau na, @rohan_99
Rohan: hamro kura kasailai nabhana hai`;

export function Check() {
  const { t, lang, say, incoming, setIncoming, setReading: setLast } = useApp();
  const c = t.check;
  const [step, setStep] = useState<Step>('add');
  const [link, setLink] = useState<LinkReading | null>(null);
  const [raw, setRaw] = useState('');
  const [fromShot, setFromShot] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [reading, setReading] = useState<{ stage: OcrStage; part: number } | null>(null);
  const [over, setOver] = useState(false);
  const [lines, setLines] = useState<ReviewLine[]>([]);
  const [ai, setAi] = useState<Service | null | undefined>(undefined);
  const [mode, setMode] = useState<Mode>('basic');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [picked, setPicked] = useState<ReplyLang | null>(null);
  const resultLang = picked ?? lang;
  const box = useRef<HTMLTextAreaElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController>(undefined);

  const [moves, setMoves] = useState(0);
  const move = (to: Step) => {
    setStep(to);
    setMoves((n) => n + 1);
  };
  // Runs after the new step is on the page, however slow the phone is.
  useEffect(() => {
    if (!moves) return;
    scrollTo(0, 0);
    root.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }, [moves]);

  // Looked for once there is text to check, so opening the page makes no request.
  const hasText = Boolean(raw.trim());
  useEffect(() => {
    if (!hasText || ai) return;
    let live = true;
    void findService().then((found) => live && setAi(found));
    return () => {
      live = false;
    };
  }, [hasText, step]);

  const openReview = async (text: string) => {
    // The choice is settled before the review is shown. If the service answers later it can be picked,
    // but it never replaces "On this device only" while the student is looking at it.
    const found = await Promise.race([findService(), new Promise<undefined>((r) => setTimeout(r, 1200))]);
    setMode(found ? 'ai' : 'basic');
    setLines(prepare(text));
    move('review');
  };
  useEffect(() => () => abort.current?.abort(), []);

  /** One tap: read it here and now. Nothing is sent, so nothing has to be reviewed first. */
  const quick = async (text: string) => {
    const l = prepare(text);
    setLines(l);
    setMode('basic');
    setResult(await runCheck(finalText(l), 'basic'));
    move('result');
  };
  const check = () => {
    const bad = !raw.trim() ? 'empty' : raw.length > MAX_CHARS ? 'long' : null;
    setProblem(bad);
    if (bad) {
      box.current?.focus();
      return;
    }
    if (sort({ text: raw, file: null })?.kind === 'link') {
      setLink(readLink(firstLink(raw)!));
      move('link');
    } else void quick(raw);
  };
  /** A picture is read into the box. Anything else is treated as an exported chat. */
  const take = (file: File | undefined) => {
    if (!file) return;
    const x = sort({ text: '', file });
    if (x?.kind === 'history') {
      setIncoming(x);
      go('history');
    } else void read(file);
  };

  const read = async (file: File | undefined) => {
    if (!file) return;
    setProblem(null);
    const control = new AbortController();
    abort.current = control;
    setReading({ stage: 'loading', part: 0 });
    try {
      const text = await readScreenshot(file, (stage, part) => !control.signal.aborted && setReading({ stage, part }), control.signal);
      setRaw(text.slice(0, MAX_CHARS));
      setFromShot(true);
      requestAnimationFrame(() => box.current?.focus());
    } catch (e) {
      if (!control.signal.aborted) setProblem(e instanceof OcrError ? e.kind : 'read');
    } finally {
      setReading(null);
    }
  };

  // Text or a picture that came from another page, or from the phone's Share menu.
  useEffect(() => {
    if (!incoming || (incoming.kind !== 'text' && incoming.kind !== 'image')) return;
    setIncoming(null);
    restart();
    if (incoming.kind === 'image') {
      void read(incoming.file);
      return;
    }
    const text = incoming.text.slice(0, MAX_CHARS);
    setRaw(text);
    void quick(text);
  }, [incoming]);

  const submit = async (text: string) => {
    setBusy(true);
    const r = await runCheck(text, mode);
    setBusy(false);
    setResult(r);
    move('result');
  };

  const restart = () => {
    setRaw('');
    setLines([]);
    setResult(null);
    setLast(null);
    setFromShot(false);
    setProblem(null);
    setLink(null);
    move('add');
  };

  const error = problem && <p id="chat-problem" role="alert" className="problem mt-3"><CircleAlert size={18} aria-hidden="true" />{c.errors[problem]}</p>;

  return (
    <div ref={root} className="wrap max-w-[860px]! py-8 sm:py-12">
      {step === 'result' && result ? (
        <Result result={result} lang={resultLang} setLang={setPicked} onAgain={restart} onReview={() => void openReview(raw)} canGoDeeper={Boolean(ai)} />
      ) : step === 'link' ? (
        <>
          {link && <LinkVerdict r={link} />}
          <button type="button" className="btn btn-line mt-6" onClick={restart}>{t.result.again}</button>
        </>
      ) : step === 'review' ? (
        <Review lines={lines} setLines={setLines} ai={ai} mode={mode} setMode={setMode} busy={busy} onBack={() => move('add')} onSubmit={submit} />
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); check(); }}>
          <h1 tabIndex={-1} className="text-page">{say(G.title)}</h1>
          <label htmlFor="chat" className="sr-only">{say(G.label)}</label>
          <div
            className={`mt-6 overflow-hidden rounded-(--radius-m) border bg-white focus-within:border-teal focus-within:ring-3 focus-within:ring-teal/25 ${over ? 'border-teal bg-teal-wash' : problem ? 'border-red' : 'border-[#9aa6ab]'}`}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); if (!reading) take(e.dataTransfer.files[0]); }}
          >
            {reading ? (
              <div role="status" className="grid min-h-[230px] place-items-center p-6">
                <div className="w-full max-w-sm text-center">
                  <p className="font-semibold text-navy">{reading.stage === 'loading' ? c.shotLoading : c.shotReading}</p>
                  <div className={`bar mt-4 ${reading.part ? '' : 'busy'}`}><span style={reading.part ? { width: `${Math.round(reading.part * 100)}%` } : undefined} /></div>
                  <button type="button" className="link link-row mt-3" onClick={() => abort.current?.abort()}>{c.cancel}</button>
                </div>
              </div>
            ) : (
              <textarea
                id="chat"
                ref={box}
                className="block min-h-[230px] w-full resize-y bg-transparent px-5 py-4 text-[1.0625rem] outline-none sm:px-6 sm:py-5"
                value={raw}
                placeholder={`${say(G.label)}\n\n${c.placeholder}`}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                aria-describedby={`chat-hint${problem ? ' chat-problem' : ''}`}
                aria-invalid={problem ? true : undefined}
                onChange={(e) => { setRaw(e.target.value); setProblem(null); }}
              />
            )}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line px-3 py-3 sm:px-4">
              <label className={`inline-flex min-h-12 items-center gap-2 rounded-(--radius-s) px-3 font-semibold text-navy focus-within:outline-3 focus-within:outline-teal hover:bg-mist ${reading ? 'pointer-events-none opacity-50' : ''}`}>
                <Paperclip size={19} aria-hidden="true" />{say(G.file)}
                <input type="file" disabled={Boolean(reading)} accept="image/png,image/jpeg,image/webp,.txt,.zip,.json" className="sr-only" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              {raw ? <button type="button" className="link min-h-11 text-sm" onClick={() => { setRaw(''); setFromShot(false); setProblem(null); box.current?.focus(); }}>{c.clear}</button> : <button type="button" className="link min-h-11 text-sm" onClick={() => { setRaw(EXAMPLE); setProblem(null); }}>{say(G.example)}</button>}
              <button className="btn btn-main ml-auto min-w-40 max-sm:w-full" disabled={Boolean(reading)}>{say(G.check)}</button>
            </div>
          </div>
          {error}
          {fromShot && <p role="status" className="mt-4 rounded-(--radius-s) bg-teal-wash px-4 py-3 text-sm text-navy">{c.shotDone}</p>}
          <p id="chat-hint" className="mt-4 text-sm text-quiet">{say(G.hint)} {raw.length > MAX_CHARS * 0.8 && <strong className={raw.length > MAX_CHARS ? 'text-red-dark' : ''}>{fill(c.count, { n: digits(raw.length.toLocaleString('en-US'), lang) })}</strong>}</p>
          <p className="mt-2 flex gap-2 text-sm text-quiet"><ShieldCheck size={18} className="mt-0.5 flex-none text-teal" aria-hidden="true" />{say(G.privacy)}</p>
          <details className="more mt-3 text-sm">
            <summary className="link link-row cursor-pointer">{say(G.how)}</summary>
            <p>{say(HISTORY.types)}</p>
            <p className="mt-2">{c.shotWarning} <a href="#help" className="link">{t.nav.help}</a>.</p>
          </details>
        </form>
      )}
    </div>
  );
}
