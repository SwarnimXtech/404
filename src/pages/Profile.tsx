import { useState } from 'react';
import { digits, fill, useApp } from '../app';
import { ToolHead } from '../components/Page';
import { PROFILE as T } from '../content/more';
import { MARK_WEIGHT, readProfile, type ProfileReading } from '../engine/profile';
import { soon } from '../engine/lm';
import { useDraft } from '../session';

/** Adds up the answers. Asking for something counts more than how the profile looks. */
export function judgeProfile(answers: (string | null)[], extra = 0): 'stop' | 'careful' | 'fine' {
  const points = T.questions.reduce((n, q, i) => n + (answers[i] === q.bad ? q.weight : answers[i] === 'unsure' ? 0.5 : 0), extra);
  return points >= 4 ? 'stop' : points >= 2 ? 'careful' : 'fine';
}

export function Profile() {
  const { say, lang } = useApp();
  const [answers, setAnswers] = useDraft<(string | null)[]>('profile', () => T.questions.map(() => null));
  const [text, setText] = useState('');
  const [seen, setSeen] = useState<ProfileReading | null>(null);
  const read = async () => {
    await soon();
    setSeen(readProfile(text));
  };
  const extra = (seen?.marks ?? []).reduce((n, m) => n + MARK_WEIGHT[m], 0);
  const left = answers.filter((a) => a === null).length;
  // Asking for something is reason enough, whatever the rest says.
  const stop = answers[6] === 'yes' || extra >= 4;
  const result = !left || stop || extra >= 2 ? judgeProfile(answers, extra) : null;
  const why = T.questions.filter((q, i) => answers[i] === q.bad);
  return (
    <div className="wrap max-w-[760px]! pt-6 pb-20 lg:pt-10">
      <ToolHead title={say(T.title)} intro={say(T.intro)} />
      <form className="mt-7" onSubmit={(e) => { e.preventDefault(); void read(); }}>
        <label htmlFor="bio" className="label">{say(T.paste)}</label>
        <p id="bio-hint" className="hint mt-0.5">{say(T.pasteHint)}</p>
        <textarea id="bio" aria-describedby="bio-hint" className="field mt-2 min-h-32 resize-y" value={text} maxLength={4000} autoComplete="off" spellCheck={false} onChange={(e) => { setText(e.target.value); setSeen(null); }} />
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <button className="btn btn-main" disabled={!text.trim()}>{say(T.read)}</button>
          <button type="button" className="link min-h-11 text-sm" onClick={() => { setText(T.sample); setSeen(null); }}>{say(T.example)}</button>
        </div>
      </form>
      <div role="status" className="mt-7">
        {result ? (
          <div data-testid="profile-result" data-result={result} className={`rounded-(--radius-m) border px-5 py-6 sm:px-7 ${result === 'stop' ? 'border-red bg-red-wash' : result === 'careful' ? 'border-teal bg-teal-wash' : 'border-line bg-white'}`}>
            <h2 className="text-[1.625rem]">{say(T.results[result].title)}</h2>
            <p className="mt-2">{say(T.results[result].body)}</p>
            {(why.length > 0 || seen) && <ul className="mt-4 list-disc space-y-1.5 pl-5 marker:text-teal">{seen?.marks.map((m) => <li key={m}>{say(T.marks[m])}</li>)}{why.map((q) => <li key={q.why.en}>{say(q.why)}</li>)}</ul>}
          </div>
        ) : seen ? <><p>{seen.marks.length ? say(T.found) : say(T.nothing)}</p>{seen.marks.length > 0 && <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-teal">{seen.marks.map((m) => <li key={m}>{say(T.marks[m])}</li>)}</ul>}</> : <p className="text-quiet">{fill(say(T.left), { n: digits(left, lang) })}</p>}
      </div>
      <h2 className="mt-10 text-h3">{say(T.seven)}</h2>
      <ol className="rows mt-3">
        {T.questions.map((q, i) => (
          <li key={q.ask.en} className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-8">
            <p id={`q${i}`} className="font-medium text-navy">{say(q.ask)}</p>
            <div className="choices" role="group" aria-labelledby={`q${i}`}>
              {(['yes', 'no', 'unsure'] as const).map((a) => <button key={a} type="button" aria-pressed={answers[i] === a} className="whitespace-nowrap" onClick={() => setAnswers((o) => o.map((v, k) => (k === i ? a : v)))}>{say(T[a])}</button>)}
            </div>
          </li>
        ))}
      </ol>
      <p className="hint mt-4">{say(T.note)}</p>
      <button type="button" className="link link-row mt-2" onClick={() => { setAnswers(T.questions.map(() => null)); setText(''); setSeen(null); }}>{say(T.again)}</button>
      <ul className="mt-10 grid gap-8 border-t border-line pt-8 sm:grid-cols-2">{T.how.map((h) => <li key={h.title.en}><h2 className="text-h3">{say(h.title)}</h2><p className="mt-1.5">{say(h.body)}</p></li>)}</ul>
    </div>
  );
}
