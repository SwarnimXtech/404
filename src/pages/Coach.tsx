import { useEffect, useRef, useState } from 'react';
import { fill, useApp } from '../app';
import { ToolHead } from '../components/Page';
import { PaperActions } from '../components/Paper';
import { Chips, PremiumOnly } from '../components/Plan';
import { ASK, type Topic } from '../content/ask';
import { COACH as T } from '../content/more';
import { understand } from '../engine/ask';
import { findService, type Service } from '../engine/check';
import { mentionsSelfHarm, signsIn } from '../engine/detect';
import { soon } from '../engine/lm';
import { talk } from '../engine/talk';
import type { Block } from '../engine/paper';
import { useDraft } from '../session';

/** Which card fits what the parent describes. */
const CARD: Partial<Record<Topic | 'chat', string>> = {
  photo_ask: 'photos', photo_sent: 'photos', blackmail: 'photos', deepfake: 'photos', meet: 'stranger', secret: 'stranger', stranger: 'stranger', fake: 'stranger', known: 'known', love: 'stranger',
  bully: 'bully', night: 'night', code: 'money', scam: 'money', hacked: 'money', sad: 'sad', hurt: 'sad', exam: 'sad', afraid: 'sad',
};
const WORDS: [RegExp, string][] = [
  [/photo|foto|nude|nang|video|तस्बिर|फोटो|भिडियो|नाङ्गो/i, 'photos'], [/uncle|kaka|mama|sir|teacher|touch|chhu|choy|काका|मामा|सर|छोय|छुन/i, 'known'], [/bull|teas|jisk|hep|mock|group|जिस्क|हेप|सताउ/i, 'bully'],
  [/money|paisa|esewa|khalti|otp|code|scam|thag|पैसा|ठग|कोड/i, 'money'], [/night|raati|rati|game|sleep|addict|lat |राति|गेम|लत/i, 'night'], [/cry|sad|run(?:cha|che)|quiet|chup|dukh|रुन|दुख|चुप/i, 'sad'],
  [/stranger|online|nachin|unknown|friend|sathi|chat|अपरिचित|साथी|च्याट|नचिन/i, 'stranger'],
];
/** The card for a parent's own words, or null when nothing fits. The word list decides when the model only hears "a parent". */
export function cardFor(text: string): string | null {
  if (mentionsSelfHarm(text)) return 'sad';
  const about = understand(text);
  const card = about && about.share > 0.45 ? CARD[about.topic] : undefined;
  if (card) return card;
  const word = WORDS.find(([re]) => re.test(text));
  return word ? word[1] : signsIn(text).length ? 'stranger' : null;
}

export function Coach() {
  const { say } = useApp();
  const [age, setAge] = useDraft<'young' | 'teen'>('coach-age', 'teen');
  const [id, setId] = useDraft('coach-subject', 'stranger');
  const [text, setText] = useState('');
  const [said, setSaid] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'unclear'>('idle');
  const [service, setService] = useState<Service | null>(null);
  const out = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController>(undefined);
  useEffect(() => {
    void soon();
    void findService().then(setService);
    return () => abort.current?.abort();
  }, []);
  const ask = async () => {
    setSaid('');
    setState('busy');
    await soon();
    const card = cardFor(text);
    if (card) setId(card);
    let ai = false;
    if (service && !mentionsSelfHarm(text)) {
      const control = new AbortController();
      abort.current = control;
      try {
        setSaid(await talk('coach', [{ me: true, text: `My child is ${age === 'young' ? '8 to 12' : '13 to 17'} years old. ${text}` }], setSaid, control.signal));
        ai = true;
      } catch {
        if (control.signal.aborted) return;
        setSaid('');
      }
    }
    setState(card || ai ? 'idle' : 'unclear');
    requestAnimationFrame(() => out.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  };
  const c = T.cards.find((x) => x.id === id)!;
  const paper: Block[] = [
    { t: 'h1', text: say(c.name) },
    { t: 'h2', text: say(T.first) }, { t: 'quote', text: say(c.first[age]) },
    { t: 'h2', text: say(T.listen) }, { t: 'list', items: c.listen.map(say) },
    { t: 'h2', text: say(T.then) }, { t: 'list', items: c.then.map(say), ordered: true },
    { t: 'h2', text: say(T.avoid) }, { t: 'p', text: say(c.avoid) },
  ];
  return (
    <div className="wrap max-w-[1080px]! pt-6 pb-20 lg:pt-10">
      <ToolHead title={say(T.title)} intro={say(T.intro)} />
      <PremiumOnly>
        <form className="mt-8 max-w-[760px]" onSubmit={(e) => { e.preventDefault(); void ask(); }}>
          <label htmlFor="what" className="label">{say(T.what)}</label>
          <p id="what-hint" className="hint mt-0.5">{say(T.whatHint)}</p>
          <textarea id="what" aria-describedby="what-hint" className="field mt-2 min-h-24 resize-y" value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} />
          <button className="btn btn-main mt-3" disabled={!text.trim() || state === 'busy'}>{say(T.get)}</button>
        </form>
        <div ref={out} role="status" className="scroll-mt-20">
          {state === 'busy' && !said && <p className="mt-5 text-quiet">{say(T.thinking)}</p>}
          {state === 'unclear' && <p className="mt-5">{say(T.unclear)}</p>}
          {said && service && <div className="mt-6 max-w-[760px] rounded-(--radius-m) border border-teal bg-teal-wash px-5 py-5" data-testid="coach-ai"><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{said}</p><p className="mt-3 text-sm text-quiet">{fill(say(T.fromAi), { name: say(ASK.names[service]) })}</p></div>}
        </div>
        <div className="mt-9 grid gap-9 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] lg:gap-14">
          <div className="flex flex-col gap-7">
            <Chips label={say(T.age)} items={(['young', 'teen'] as const).map((a) => ({ id: a, name: say(T.ages[a]) }))} on={[age]} pick={(a) => setAge(a as 'young' | 'teen')} />
            <Chips label={say(T.subject)} items={T.cards.map((x) => ({ id: x.id, name: say(x.name) }))} on={[id]} pick={setId} />
          </div>
          <article className="card px-5 py-6 sm:px-8 sm:py-8" aria-live="polite" data-testid="coach">
            <h2 className="text-sm font-semibold tracking-normal! text-teal-dark">{say(T.first)}</h2>
            <p className="mt-1.5 font-head text-[1.375rem] leading-snug font-bold text-navy sm:text-[1.625rem]">{say(c.first[age])}</p>
            <h3 className="mt-7">{say(T.listen)}</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-teal">{c.listen.map((x) => <li key={x.en}>{say(x)}</li>)}</ul>
            <h3 className="mt-6">{say(T.then)}</h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 marker:font-bold marker:text-teal-dark">{c.then.map((x) => <li key={x.en}>{say(x)}</li>)}</ol>
            <h3 className="mt-6">{say(T.avoid)}</h3>
            <p className="mt-2 border-l-[3px] border-red pl-4">{say(c.avoid)}</p>
            <div className="mt-8"><PaperActions blocks={paper} footer="Sajag" filename="talk.pdf" copy={false} label={say(T.save)} /></div>
          </article>
        </div>
      </PremiumOnly>
    </div>
  );
}
