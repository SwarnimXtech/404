import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { LEVELS, SIGNS } from '../content/signs';
import { ACCURACY as T } from '../content/toolkit';
import { findService, runCheck, type Mode, type Service } from '../engine/check';
import { finalText, prepare } from '../engine/mask';
import { score } from '../engine/score';
import type { Level, SignId } from '../engine/types';

interface Row {
  title: string;
  want: { level: Level; signs: SignId[] };
  got: { level: Level; signs: SignId[] };
}
/** Fixed results, checked by tests/accuracy.test.ts. The first column is the detector before the model was added. */
export const MEASURED = { caught: [11, 35, 50], quiet: [29, 29, 32], sms: [74, 34, 2414], spam: [94, 333, 374] } as const;
/** Whole conversations: the rules alone, with our language model, and how many there are. `early`: alerts by the second and by the third message. */
export const MEASURED_TALKS = { danger: [10, 63, 75], friends: [73, 72, 75], early: [33, 59] } as const;
/** New questions typed to Ask Sajag: understood without AI at the first try, and how many there are. tests/ask.test.ts checks that it stays so. */
export const MEASURED_ASKS = [57, 71] as const;
const TOTAL = MEASURED.caught[2] + MEASURED.quiet[2];
const right = (r: Row) => r.got.level === r.want.level && r.want.signs.every((s) => r.got.signs.includes(s));

export function Accuracy() {
  const { t, say, lang } = useApp();
  const [service, setService] = useState<Service | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const [total, setTotal] = useState(TOTAL);
  const [ended, setEnded] = useState(false);
  const stop = useRef(false);
  const n = (x: number) => digits(x, lang);
  useEffect(() => {
    void findService().then(setService);
    return () => {
      stop.current = true;
    };
  }, []);

  const run = async (mode: Mode) => {
    const [{ HELD_OUT }, { SEALED }] = await Promise.all([import('../../tests/heldout'), import('../../tests/sealed')]);
    const all = [...HELD_OUT, ...SEALED];
    // Mixed, so that a test stopped early still holds both kinds.
    const set = all.map((_, i) => all[(i * 37) % all.length]);
    stop.current = false;
    setRows([]);
    setEnded(false);
    setTotal(set.length);
    for (const [i, c] of set.entries()) {
      if (stop.current) break;
      setAt(i + 1);
      const r = await runCheck(finalText(prepare(c.chat)), mode);
      if (r.fellBack) {
        setEnded(true);
        break;
      }
      const row: Row = {
        title: c.title,
        want: { level: c.level, signs: c.expect },
        got: { level: score(r.findings, r.selfHarm, r.other).level, signs: r.findings.map((f) => f.sign) },
      };
      setRows((x) => [...x, row]);
    }
    setAt(null);
  };

  const risky = rows.filter((r) => r.want.signs.length);
  const calm = rows.filter((r) => !r.want.signs.length);
  const results = [
    [rows.filter(right).length, rows.length, say(T.right)],
    [risky.filter((r) => r.want.signs.every((s) => r.got.signs.includes(s))).length, risky.length, say(T.caught)],
    [calm.filter((r) => r.got.level === 'few' && !r.got.signs.length).length, calm.length, say(T.quiet)],
  ] as const;
  const show = (x: Row['got']) => `${LEVELS[x.level].name[lang]}: ${x.signs.map((s) => SIGNS[s].name[lang]).join(', ') || say(T.nothing)}`;

  return (
    <div className="wrap pt-6 pb-20 lg:pt-10 lg:pb-28">
      <a href="#about" className="link link-row"><ArrowLeft size={18} aria-hidden="true" />{t.footer.more}</a>
      <h1 tabIndex={-1} className="mt-5 text-page">{say(T.title)}</h1>
      <p className="lead mt-3 max-w-[64ch]">{fill(say(T.intro), { n: n(TOTAL) })}</p>
      <section className="mt-9 max-w-[760px]">
        <h2 className="text-[1.5rem]">{say(T.progress)}</h2>
        <table className="mt-3 w-full border-collapse text-sm sm:text-base">
          <thead><tr className="border-b-2 border-navy align-bottom text-start"><td /><th scope="col" className="w-[27%] py-2.5 pl-3 text-start font-medium text-quiet">{say(T.first)}</th><th scope="col" className="w-[27%] py-2.5 pl-3 text-start font-semibold text-navy">{say(T.now)}</th></tr></thead>
          <tbody>
            {([[T.rowCaught, MEASURED.caught], [T.rowQuiet, MEASURED.quiet], [T.rowSms, MEASURED.sms], [T.rowSpam, MEASURED.spam]] as const).map(([label, [a, b, of]]) => (
              <tr key={label.en} className="border-b border-line"><th scope="row" className="py-3 text-start font-medium text-navy">{say(label)}</th><td className="py-3 pl-3">{n(a)}/{n(of)}</td><td className="py-3 pl-3 font-bold text-navy">{n(b)}/{n(of)}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="hint mt-3">{say(T.small)} {say(T.source)}</p>
      </section>
      <section className="mt-12 max-w-[760px]" data-testid="talks">
        <h2 className="text-[1.5rem]">{say(T.talks)}</h2>
        <p className="mt-2 max-w-[66ch]">{say(T.talksIntro)}</p>
        <table className="mt-3 w-full border-collapse text-sm sm:text-base">
          <thead><tr className="border-b-2 border-navy align-bottom text-start"><td /><th scope="col" className="w-[27%] py-2.5 pl-3 text-start font-medium text-quiet">{say(T.before)}</th><th scope="col" className="w-[27%] py-2.5 pl-3 text-start font-semibold text-navy">{say(T.after)}</th></tr></thead>
          <tbody>
            {([[T.rowDanger, MEASURED_TALKS.danger], [T.rowFriends, MEASURED_TALKS.friends]] as const).map(([label, [a, b, of]]) => (
              <tr key={label.en} className="border-b border-line"><th scope="row" className="py-3 text-start font-medium text-navy">{say(label)}</th><td className="py-3 pl-3">{n(a)}/{n(of)}</td><td className="py-3 pl-3 font-bold text-navy">{n(b)}/{n(of)}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 max-w-[66ch]">{fill(say(T.talksEarly), { a: n(MEASURED_TALKS.danger[1]), b: n(MEASURED_TALKS.early[0]), c: n(MEASURED_TALKS.early[1]) })}</p>
        <h2 className="mt-10 text-[1.5rem]">{say(T.asks)}</h2>
        <p className="mt-2 max-w-[66ch]">{fill(say(T.asksIntro), { a: n(MEASURED_ASKS[0]), b: n(MEASURED_ASKS[1]) })}</p>
        <p className="hint mt-3">{say(T.lm)}</p>
      </section>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button type="button" className="btn btn-main" disabled={at !== null} onClick={() => run('basic')}>{say(T.device)}</button>
        <button type="button" className="btn btn-line" disabled={at !== null || !service} onClick={() => run('ai')}>{say(T.ai)}</button>
      </div>
      <p className="hint mt-3 max-w-[70ch]">{service ? fill(say(T.aiNote), { n: n(TOTAL) }) : say(T.aiOff)}</p>
      <div role="status" className="mt-6">
        {at !== null && (
          <div className="max-w-sm">
            <p className="font-semibold text-navy">{fill(say(T.running), { a: n(at), b: n(total) })}</p>
            <div className="bar mt-2"><span style={{ width: `${(100 * at) / total}%` }} /></div>
            <button type="button" className="link link-row" onClick={() => { stop.current = true; }}>{say(T.stop)}</button>
          </div>
        )}
        {ended && <p className="max-w-[66ch] font-medium text-red-dark">{say(T.stopped)}</p>}
      </div>
      {rows.length > 0 && (
        <>
          <dl className="mt-8 grid gap-8 sm:grid-cols-3" data-testid="score">
            {results.map(([a, b, label]) => (
              <div key={label} className="border-t-2 border-navy pt-3">
                <dt className="font-head text-[2rem] font-bold text-navy">{n(a)}/{n(b)}</dt>
                <dd className="text-sm">{label}</dd>
              </div>
            ))}
          </dl>
          <ul className="rows mt-10">
            {rows.map((r) => (
              <li key={r.title} className="grid gap-x-8 gap-y-1 py-3.5 text-sm sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)]">
                <span className="font-semibold text-navy" lang="en">{r.title}</span>
                <span className="text-quiet">{say(T.expected)}: {show(r.want)}</span>
                <span className={right(r) ? '' : 'font-medium text-red-dark'}>{say(T.got)}: {show(r.got)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
