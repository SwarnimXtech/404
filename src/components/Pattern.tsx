import { useMemo, useState } from 'react';
import { digits, useApp } from '../app';
import { GUIDANCE, PATTERN as T, type Band } from '../content/family';
import { BEHAVIOURS, RISKS, type Behaviour, type Pattern, type Risk } from '../engine/pattern';

const BAD: Behaviour[] = ['photos', 'meeting', 'after_no'];

/** Four steps with a name. No number, because the rules are not a validated scale. */
export function RiskSteps({ risk }: { risk: Risk }) {
  const { say } = useApp();
  const at = RISKS.indexOf(risk);
  return (
    <div className="grid grid-cols-4 gap-1.5" role="img" aria-label={say(T.risk[risk].name)}>
      {RISKS.map((r, i) => <span key={r} className={`h-2 ${i <= at && at > 0 ? (risk === 'urgent' ? 'bg-red' : 'bg-navy') : 'bg-line'}`} />)}
    </div>
  );
}

export function BehaviourList({ seen }: { seen: Behaviour[] }) {
  const { say } = useApp();
  return (
    <ul className="rows">
      {seen.map((b) => (
        <li key={b} className="py-3">
          <p className={`font-semibold ${BAD.includes(b) ? 'text-red-dark' : 'text-navy'}`}>{say(T.behaviour[b].name)}</p>
          <p className="text-sm">{say(T.behaviour[b].body)}</p>
        </li>
      ))}
    </ul>
  );
}

export function Tips({ band }: { band?: Band }) {
  const { say } = useApp();
  const [picked, pick] = useState<Band>('early');
  const use = band ?? picked;
  return (
    <section aria-labelledby="tips">
      <h3 id="tips">{say(GUIDANCE.title)}</h3>
      {!band && (
        <fieldset className="mt-3">
          <legend className="hint mb-2">{say(GUIDANCE.pick)}</legend>
          <div className="choices">
            {(Object.keys(GUIDANCE.bands) as Band[]).map((b) => (
              <label key={b}><input type="radio" name="band" checked={use === b} onChange={() => pick(b)} />{say(GUIDANCE.bands[b])}</label>
            ))}
          </div>
        </fieldset>
      )}
      <ul className="rows mt-4">{GUIDANCE.tips[use].map((x) => <li key={x.en} className="py-3">{say(x)}</li>)}</ul>
    </section>
  );
}

/** The grooming risk indicator, with the messages behind every part of it. */
export function PatternPanel({ pattern, quotes }: { pattern: Pattern; quotes: (turn: number) => string }) {
  const { say, lang } = useApp();
  const { risk, seen } = pattern;
  const missing = useMemo(() => BEHAVIOURS.filter((b) => !seen.some((s) => s.behaviour === b)), [seen]);
  return (
    <section aria-labelledby="pattern" data-testid="pattern" data-risk={risk}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1fr)] lg:gap-14">
        <div>
          <h2 id="pattern">{say(T.title)}</h2>
          <p className="mt-3 max-w-[52ch]">{say(T.intro)}</p>
          <div className="mt-7 max-w-[420px]">
            <p className={`mb-3 font-head text-2xl font-bold tracking-tight ${risk === 'urgent' ? 'text-red-dark' : 'text-navy'}`}>{say(T.risk[risk].name)}</p>
            <RiskSteps risk={risk} />
            <p className="mt-4">{say(T.risk[risk].body)}</p>
            <p className="hint mt-3">{say(T.note)}</p>
          </div>
        </div>
        <div>
          {seen.length > 0 && (
            <ul className="rows">
              {seen.map((s) => (
                <li key={s.behaviour} data-behaviour={s.behaviour} className="py-5">
                  <h3 className={BAD.includes(s.behaviour) ? 'text-red-dark' : ''}>{say(T.behaviour[s.behaviour].name)}</h3>
                  <p className="mt-0.5">{say(T.behaviour[s.behaviour].body)}</p>
                  {s.behaviour !== 'timing' && (
                    <ol className="mt-3 flex flex-col gap-1.5 border-l-2 border-teal pl-4 text-sm text-navy">
                      {s.turns.slice(0, 4).map((t, i) => <li key={t}>{s.behaviour === 'steps' && <strong>{digits(i + 1, lang)}. </strong>}“{quotes(t)}”</li>)}
                    </ol>
                  )}
                </li>
              ))}
            </ul>
          )}
          {missing.length > 0 && (
            <p className="hint mt-4">
              <strong className="font-semibold">{say(T.others)}:</strong> {missing.map((b) => say(T.behaviour[b].name)).join(lang === 'ne' ? ', ' : '; ')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
