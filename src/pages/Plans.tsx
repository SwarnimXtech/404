import { useEffect, useState } from 'react';
import { Check, Minus, ShieldCheck } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { Problem } from '../components/ChatApp';
import { covers } from '../components/ChildCard';
import { useAct } from '../components/Family';
import { ToolHead } from '../components/Page';
import { FEATURES, PLANS as T, PRICE } from '../content/business';
import { findClient, type Client } from '../family/client';
import type { Plan } from '../family/service';
import { useHome } from '../family/use';

const ALL: Plan[] = ['free', 'premium', 'family'];
/** The plan and the add-on of whoever is signed in, and the one call that changes them. */
interface Mine { plan: Plan; safe: boolean; busy: boolean; fault: ReturnType<typeof useAct>['fault']; set: (plan: Plan, safe: boolean) => void }

function Signed({ client, children }: { client: Client; children: (mine: Mine | null) => React.ReactNode }) {
  const { data, again } = useHome(client, 60_000, 'plans');
  const { act, fault, busy } = useAct(client, again);
  return children(data && !data.me.child ? { plan: data.me.plan, safe: data.me.safe, busy, fault, set: (plan, safe) => void act('plan', { plan, safe }) } : null);
}

function Cards({ mine }: { mine: Mine | null }) {
  const { say, lang } = useApp();
  const [yearly, setYearly] = useState(false);
  const rs = (v: number) => `${lang === 'ne' ? 'रु.' : 'Rs'} ${digits((yearly ? v * 10 : v).toLocaleString('en-IN'), lang)}`;
  const per = say(yearly ? T.perYear : T.perMonth);
  const button = (label: string, look: string, press: () => void) => (mine
    ? <button type="button" className={`btn ${look} w-full`} disabled={mine.busy} onClick={press}>{label}</button>
    : <a href="#account" className={`btn ${look} w-full`}>{say(T.signIn)}</a>);
  return (
    <>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <div className="choices" role="group" aria-label={say(T.title)}>
          {[false, true].map((y) => <button key={String(y)} type="button" aria-pressed={yearly === y} onClick={() => setYearly(y)}>{say(y ? T.year : T.month)}</button>)}
        </div>
        {yearly && <p className="text-sm font-semibold text-teal-dark">{say(T.saves)}</p>}
      </div>
      <ul className="mt-6 grid gap-4 lg:grid-cols-3" data-testid="plans">
        {ALL.map((p) => {
          const now = mine?.plan === p;
          return (
            <li key={p} data-plan={p} className={`flex flex-col rounded-(--radius-m) border bg-white px-5 py-6 sm:px-6 ${p === 'family' ? 'border-2 border-navy' : 'border-line'}`}>
              <h2 className="text-h3">{say(T.names[p])}</h2>
              <p className="text-sm text-quiet">{say(T.whom[p])}</p>
              <p className="mt-4 flex items-baseline gap-2"><strong className="font-head text-[2rem] leading-none text-navy" data-testid="price">{p === 'free' ? say(T.zero) : rs(PRICE[p])}</strong><span className="text-sm text-quiet">{p === 'free' ? say(T.always) : per}</span></p>
              <div className="mt-5">{now ? <p role="status" className="flex min-h-12 items-center justify-center gap-2 rounded-(--radius-s) bg-teal-wash font-semibold text-teal-dark"><Check size={18} aria-hidden="true" />{say(T.now)}</p> : button(fill(say(T.choose), { name: say(T.names[p]) }), p === 'family' ? 'btn-main' : 'btn-line', () => mine!.set(p, mine!.safe))}</div>
              {p !== 'free' && <p className="mt-5 text-sm font-semibold text-navy">{say(T.plus[p])}</p>}
              <ul className={`space-y-3 ${p === 'free' ? 'mt-5' : 'mt-3'}`}>
                {FEATURES.filter((f) => f.plan === p).map((f) => (
                  <li key={f.id} className="grid grid-cols-[24px_minmax(0,1fr)] text-[1rem] leading-snug"><Check size={17} className="mt-0.5 text-teal" aria-hidden="true" /><span><span className="font-semibold text-navy">{say(f.name)}</span><span className="block text-sm text-quiet">{say(f.body)}</span></span></li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
      <section className="mt-4 grid gap-5 rounded-(--radius-m) bg-navy px-5 py-6 text-on-navy sm:px-7 md:grid-cols-[minmax(0,1fr)_230px] md:items-center" data-testid="safe">
        <div>
          <h2 className="flex items-center gap-2.5 text-h3 text-white"><ShieldCheck size={22} aria-hidden="true" />{say(T.safe)}</h2>
          <p className="mt-1">{say(T.safeBody)}</p>
          <ul className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-3">{FEATURES.filter((f) => f.plan === 'safe').map((f) => <li key={f.id}><span className="font-semibold text-white">{say(f.name)}</span><span className="block">{say(f.body)}</span></li>)}</ul>
        </div>
        <div>
          <p className="mb-3 text-white"><strong className="font-head text-[1.5rem]">+ {rs(PRICE.safe)}</strong> <span className="text-sm">{per}</span></p>
          {mine?.safe && <p role="status" className="mb-2 flex items-center gap-2 text-sm font-semibold text-white"><Check size={17} aria-hidden="true" />{say(T.safeIs)}</p>}
          {button(say(mine?.safe ? T.safeOff : T.safeOn), 'btn-line bg-white!', () => mine!.set(mine!.plan, !mine!.safe))}
        </div>
      </section>
      <Problem fault={mine?.fault ?? null} />
      {mine && <a href="#account" className="link link-row mt-4">{say(T.use)}</a>}
    </>
  );
}

export function Plans() {
  const { say } = useApp();
  const [client, setClient] = useState<Client | null>(null);
  useEffect(() => void findClient().then(setClient), []);
  return (
    <div className="wrap max-w-[1120px]! pt-6 pb-20 lg:pt-10 lg:pb-28">
      <ToolHead title={say(T.title)} intro={say(T.intro)}>
        <p className="mt-5 max-w-[66ch] border-l-[3px] border-teal pl-4 text-sm">{say(T.concept)}</p>
      </ToolHead>
      {client ? <Signed client={client}>{(mine) => <Cards mine={mine} />}</Signed> : <Cards mine={null} />}
      <details className="more mt-10 border-y border-line" data-testid="compare">
        <summary className="flex min-h-14 items-center font-semibold text-navy">{say(T.compare)}</summary>
        <table className="mb-6 w-full table-fixed border-collapse text-start text-[1rem]">
          <colgroup><col />{ALL.map((p) => <col key={p} className="w-[70px] sm:w-[120px]" />)}</colgroup>
          <thead><tr className="border-b-2 border-navy"><th scope="col" className="py-2.5 text-start text-sm font-semibold text-quiet">{say(T.feature)}</th>{ALL.map((p) => <th key={p} scope="col" className="py-2.5 text-center text-sm font-semibold text-navy">{say(T.names[p])}</th>)}</tr></thead>
          <tbody>
            {FEATURES.filter((f) => f.plan !== 'safe').map((f) => (
              <tr key={f.id} className="border-b border-line">
                <th scope="row" className="py-3 pr-3 text-start font-medium text-navy">{say(f.name)}</th>
                {ALL.map((p) => <td key={p}>{covers(p, f.plan as Plan) ? <Check size={20} className="mx-auto text-teal-dark" role="img" aria-label={say(T.yes)} /> : <Minus size={20} className="mx-auto text-quiet" role="img" aria-label={say(T.noPart)} />}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <section className="mt-10 max-w-[66ch]"><h2 className="text-[1.5rem]">{say(T.why)}</h2><p className="mt-2">{say(T.whyBody)}</p></section>
    </div>
  );
}
