/// <reference types="chrome" />
import { useEffect, useState } from 'react';
import { ChevronDown, ScanText, ShieldCheck } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { CONTACTS } from '../src/content/contacts';
import { LEVELS, PRIORITY, SIGNS, STEPS } from '../src/content/signs';
import { GUEST, OUTCOMES } from '../src/content/portal';
import { NOTICES, STAGE } from '../src/content/notices';
import { LINKS } from '../src/content/toolkit';
import { detect, mentionsSelfHarm } from '../src/engine/detect';
import { firstLink, readLink } from '../src/engine/link';
import { STAGES, stages } from '../src/engine/pattern';
import { score } from '../src/engine/score';
import type { Lang, SignId, Text } from '../src/engine/types';
import { sort } from '../src/share';
import '../src/styles.css';
import { readPage } from './read';
import { SITES, today, type Kept } from './sites';

const SERIOUS: SignId[] = ['threat', 'meeting', 'sexual'];
const T = {
  title: { en: 'Is this chat okay?', ne: 'यो च्याट ठीक छ?' },
  read: { en: 'Read the chat on this page', ne: 'यो पृष्ठको च्याट पढ्नुहोस्' },
  box: { en: 'Messages or a link', ne: 'सन्देश वा लिङ्क' },
  paste: { en: 'Or paste messages or a link', ne: 'वा सन्देश वा लिङ्क पेस्ट गर्नुहोस्' },
  hint: { en: 'Start your own lines with “Me:”.', ne: 'आफ्नो लाइनको अगाडि “Me:” लेख्नुहोस्।' },
  found: { en: 'This is what we could see. We guess who wrote each line, so please fix mistakes and delete what is not the chat.', ne: 'हामीले देखेको यति हो। कसले लेखेको भन्ने अनुमान हो, त्यसैले गल्ती सच्याउनुहोस् र च्याट नभएको कुरा हटाउनुहोस्।' },
  none: { en: 'We could not read this page. Open the chat, click our icon in the toolbar, and try again. Or select the messages and right-click.', ne: 'यो पृष्ठ पढ्न सकिएन। च्याट खोलेर माथिको हाम्रो आइकन थिची फेरि प्रयास गर्नुहोस्। वा सन्देश छानेर राइट क्लिक गर्नुहोस्।' },
  check: { en: 'Check it', ne: 'जाँच्नुहोस्' },
  again: { en: 'Check something else', ne: 'अर्को कुरा जाँच्नुहोस्' },
  privacy: { en: 'Runs on this computer. Your messages are never sent or saved.', ne: 'यही कम्प्युटरमा चल्छ। तपाईंका सन्देश कतै पठाइँदैन, राखिँदैन।' },
  basic: { en: 'A quick check of common phrases. It misses many things.', ne: 'प्रचलित वाक्यको छिटो जाँच। यसले धेरै कुरा छुटाउँछ।' },
  noticed: { en: 'What we noticed', ne: 'हामीले के देख्यौँ' },
  now: { en: 'What to do now', ne: 'अब के गर्ने' },
  okay: { en: 'Are you okay?', ne: 'तपाईं ठीक हुनुहुन्छ?' },
  okayBody: { en: 'Something in this text suggests that you or someone else may be thinking about suicide or self-harm. Please go to an adult you trust now, or call one of these numbers.', ne: 'यो पाठले तपाईं वा अरू कोहीले आत्महत्या वा आफूलाई चोट पुर्‍याउने सोचिरहेको हुन सक्ने देखाउँछ। अहिले नै विश्वास लाग्ने ठूलो मानिसकहाँ जानुहोस् वा यी नम्बरमा फोन गर्नुहोस्।' },
  guard: { en: 'Background guard', ne: 'पृष्ठभूमि सुरक्षा' },
  guardBody: { en: 'Turn it on for a site and it reads along while you chat. It warns you, and covers a dangerous message until you tap it.', ne: 'कुनै साइटमा खोल्नुहोस्, र च्याट गर्दा यसले सँगै पढ्छ। खतरा देखिए चेतावनी दिन्छ, र खतरनाक सन्देश नथिचुन्जेल छोपिराख्छ।' },
  guardReload: { en: 'Reload chat pages that were already open.', ne: 'पहिल्यै खुलेका च्याट पृष्ठ रिलोड गर्नुहोस्।' },
  guardLimit: { en: 'It sees only what is on the screen, and it can miss things. It has no internet access of its own. Switch a site off here at any time.', ne: 'यसले स्क्रिनमा देखिएको मात्र पढ्छ, र कुरा छुटाउन सक्छ। यसको आफ्नै इन्टरनेट पहुँच छैन। जुनसुकै बेला यहाँबाट बन्द गर्नुहोस्।' },
  chats: { en: 'chats read today', ne: 'आज पढिएका च्याट' },
  worrying: { en: 'with warning signs', ne: 'चेतावनी संकेतसहित' },
  off: { en: 'The guard is off. Turn on a site below and it starts counting.', ne: 'सुरक्षा बन्द छ। तल कुनै साइट खोलेपछि गन्न थाल्छ।' },
  calm: { en: 'Nothing worrying today. If something felt wrong to you, that counts more.', ne: 'आज चिन्ताको कुरा छैन। तपाईंलाई केही ठीक लागेन भने त्यो ठूलो कुरा हो।' },
  tell: { en: 'You do not have to handle it alone. Tell someone you trust, or call 1098.', ne: 'एक्लै सम्हाल्नुपर्दैन। भरोसाको मानिसलाई भन्नुहोस् वा १०९८ मा फोन गर्नुहोस्।' },
  numbers: { en: 'Only today’s two numbers are kept, on this computer.', ne: 'आजका यी दुई अंक मात्र यही कम्प्युटरमा राखिन्छन्।' },
  warn: { en: 'Show a notice when a chat turns worrying', ne: 'च्याट चिन्ताजनक भए सूचना देखाउनुहोस्' },
  nightly: { en: 'Ask me every evening at 8', ne: 'हरेक साँझ ८ बजे सोध्नुहोस्' },
  sitesOn: { en: 'on', ne: 'खुला' },
  paused: { en: 'Paused for one hour.', ne: 'एक घण्टाका लागि रोकिएको।' },
  resume: { en: 'Turn it on again', ne: 'फेरि खोल्नुहोस्' },
} satisfies Record<string, Text>;

interface Pending {
  /** 'tab' brings no text, only the page that may be read when the person asks. */
  kind: 'text' | 'link' | 'tab';
  text: string;
  tab?: number;
}

function Calls({ lang, ids }: { lang: Lang; ids: string[] }) {
  return (
    <ul className="rows mt-4">
      {CONTACTS.filter((c) => ids.includes(c.id)).map((c) => <li key={c.id} className="flex items-baseline gap-4 py-2.5 text-sm"><strong className="w-12 font-head text-lg text-navy">{c.number}</strong>{c.name[lang]}</li>)}
    </ul>
  );
}

function TextResult({ text, lang }: { text: string; lang: Lang }) {
  if (mentionsSelfHarm(text)) return <><h1 className="text-[1.5rem]">{T.okay[lang]}</h1><p className="mt-2">{T.okayBody[lang]}</p><Calls lang={lang} ids={['suicide', 'child', 'police']} /></>;
  const findings = detect(text).sort((a, b) => PRIORITY.indexOf(a.sign) - PRIORITY.indexOf(b.sign));
  const { level } = score(findings);
  const urgent = level === 'urgent';
  const path = stages([{ me: false, text: '', signs: findings.map((f) => f.sign) }]);
  return (
    <>
      <div className={`rounded-(--radius-m) border px-5 py-5 ${urgent ? 'border-red bg-red-wash' : level === 'few' ? 'border-line bg-white' : 'border-teal bg-teal-wash'}`}>
        <h1 className="text-[1.5rem]">{LEVELS[level].name[lang]}</h1>
        <p className="mt-1.5 text-[1rem]">{LEVELS[level].lead[lang]}</p>
        {urgent && <Calls lang={lang} ids={['child', 'police']} />}
      </div>
      {path.length > 0 && (
        <div className="mt-4" data-testid="path">
          <p className="text-sm font-semibold text-navy">{STAGE.title[lang]}</p>
          <ol className="mt-1.5 flex flex-wrap gap-1.5">{STAGES.map((s) => <li key={s} className={`rounded-full px-3 py-1 text-xs font-semibold ${path.includes(s) ? (s === 'threat' || s === 'demand' ? 'bg-red text-white' : 'bg-navy text-white') : 'border border-line text-quiet'}`}>{STAGE.names[s][lang]}{path.includes(s) && <span className="sr-only"> ✓</span>}</li>)}</ol>
        </div>
      )}
      <p className="mt-3 text-sm text-quiet">{T.basic[lang]}</p>
      {findings.length > 0 && <h2 className="mt-6 text-h3">{T.noticed[lang]}</h2>}
      <ul className="rows mt-2">
        {findings.map((f) => (
          <li key={f.sign} data-sign={f.sign} className="py-5">
            {f.quotes.slice(0, 3).map((q) => <p key={q} className="msg mb-2 text-[1rem]"><span className={`mark ${SERIOUS.includes(f.sign) ? 'mark-red' : ''}`}>{q}</span></p>)}
            <h2 className={`mt-3 text-h3 ${SERIOUS.includes(f.sign) ? 'text-red-dark' : ''}`}>{SIGNS[f.sign].name[lang]}</h2>
            <p className="mt-1 text-[1rem]">{SIGNS[f.sign].why[lang]}</p>
          </li>
        ))}
      </ul>
      {findings.length > 0 && (
        <>
          <h2 className="mt-7 text-h3">{GUEST.next[lang]}</h2>
          <ul className="mt-2 space-y-2 text-[1rem]">{findings.slice(0, 3).map((f) => <li key={f.sign} className={`border-s-3 ps-3 ${SERIOUS.includes(f.sign) ? 'border-red' : 'border-teal'}`}>{OUTCOMES[f.sign][lang]}</li>)}</ul>
          <p className="hint mt-2">{GUEST.nextNote[lang]}</p>
        </>
      )}
      <h2 className="mt-7 text-h3">{T.now[lang]}</h2>
      <ol className="mt-2 list-decimal space-y-2 pl-5 text-[1rem]">{STEPS[level].map((s) => <li key={s.title.en}><strong className="text-navy">{s.title[lang]}</strong> {s.body[lang]}</li>)}</ol>
    </>
  );
}

function LinkResult({ text, lang }: { text: string; lang: Lang }) {
  const r = readLink(text);
  if (!r) return <p>{LINKS.bad[lang]}</p>;
  const serious = r.signs.some((s) => s.serious);
  return (
    <div className={`rounded-(--radius-m) border px-5 py-6 ${serious ? 'border-red bg-red-wash' : 'border-line bg-white'}`}>
      <h1 className="text-[1.5rem]">{(serious ? LINKS.serious : r.signs.length ? LINKS.careful : LINKS.nothing)[lang]}</h1>
      <p className="mt-4 text-sm">{LINKS.owner[lang]}</p>
      <p className="font-head text-lg font-bold [overflow-wrap:anywhere] text-navy" data-testid="owner">{r.owner}</p>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-[1rem]">{r.signs.map((s) => <li key={s.id}>{LINKS.signs[s.id][lang].replace('{x}', s.detail ?? '')}</li>)}</ul>
      <p className="mt-4 text-[1rem]">{r.known ? LINKS.known[lang].replace('{name}', r.known) : r.signs.length ? LINKS.instead[lang] : LINKS.nothingBody[lang]}</p>
    </div>
  );
}

/** Today in two numbers, and the two notices. It follows the guard as it counts. */
function Today({ lang, on }: { lang: Lang; on: number }) {
  const [kept, setKept] = useState<Kept>({});
  useEffect(() => {
    const look = () => void (chrome.storage.local.get(['day', 'notices', 'evening']) as Promise<Kept>).then(setKept);
    look();
    chrome.storage.local.onChanged.addListener(look);
    return () => chrome.storage.local.onChanged.removeListener(look);
  }, []);
  const day = kept.day?.date === today() ? kept.day : { chats: 0, worrying: 0 };
  const n = (v: number) => (lang === 'ne' ? String(v).replace(/\d/g, (d) => '०१२३४५६७८९'[Number(d)]) : String(v));
  return (
    <section className="mt-6" data-testid="today">
      <div className={`rounded-(--radius-m) px-5 py-5 ${day.worrying ? 'bg-red-wash' : 'bg-teal-wash'}`}>
        <h2 className="text-h3">{NOTICES.ask[lang]}</h2>
        <p className="mt-3 flex gap-7">
          <span><strong className="block font-head text-[1.75rem] leading-none text-navy" data-testid="chats">{n(day.chats)}</strong><span className="text-sm">{T.chats[lang]}</span></span>
          <span><strong className={`block font-head text-[1.75rem] leading-none ${day.worrying ? 'text-red-dark' : 'text-navy'}`} data-testid="worrying">{n(day.worrying)}</strong><span className="text-sm">{T.worrying[lang]}</span></span>
        </p>
        <p className="mt-3 text-sm">{(day.worrying ? T.tell : on || day.chats ? T.calm : T.off)[lang]}</p>
      </div>
      {([['notices', T.warn], ['evening', T.nightly]] as const).map(([id, name]) => (
        <label key={id} className="flex min-h-13 items-center justify-between gap-4 border-b border-line text-sm"><span className="font-medium text-navy">{name[lang]}</span><input type="checkbox" className="switch" checked={kept[id] !== false} onChange={(e) => void chrome.storage.local.set({ [id]: e.target.checked })} /></label>
      ))}
      <p className="hint mt-2">{T.numbers[lang]}</p>
    </section>
  );
}

/** Switches for the background guard. Chrome asks for its own permission each time one is turned on. */
function Guard({ lang }: { lang: Lang }) {
  const [on, setOn] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const look = async () => {
    const all = await Promise.all(SITES.map(async (s) => ((await chrome.permissions.contains({ origins: [...s.match] })) ? s.id : '')));
    setOn(all.filter(Boolean));
    setPaused((((await chrome.storage.session.get('paused')) as { paused?: number }).paused ?? 0) > Date.now());
  };
  useEffect(() => void look(), []);
  const flip = async (s: (typeof SITES)[number], to: boolean) => {
    const origins = [...s.match];
    await (to ? chrome.permissions.request({ origins }) : chrome.permissions.remove({ origins })).catch(() => false);
    await look();
  };
  return (
    <>
    <Today lang={lang} on={on.length} />
    <section className="mt-8" data-testid="sites">
      <h2 className="flex items-center gap-2 text-h3"><ShieldCheck size={20} className="text-teal" aria-hidden="true" />{T.guard[lang]}</h2>
      <p className="mt-1.5 text-[1rem]">{T.guardBody[lang]}</p>
      <ul className="rows mt-3">
        {SITES.map((s) => (
          <li key={s.id}><label className="flex min-h-13 items-center justify-between gap-4"><span className="text-[1rem] font-medium text-navy">{s.name}{on.includes(s.id) && <span className="ml-2 text-sm font-semibold text-teal-dark">{T.sitesOn[lang]}</span>}</span><input type="checkbox" className="switch" checked={on.includes(s.id)} onChange={(e) => void flip(s, e.target.checked)} /></label></li>
        ))}
      </ul>
      {on.length > 0 && <p className="hint mt-3">{T.guardReload[lang]}</p>}
      {paused && <p className="mt-3 rounded-(--radius-s) bg-mist px-4 py-3 text-sm">{T.paused[lang]} <button type="button" className="link" onClick={() => void chrome.storage.session.remove('paused').then(look)}>{T.resume[lang]}</button></p>}
      <p className="hint mt-3">{T.guardLimit[lang]}</p>
    </section>
    </>
  );
}

function Panel() {
  const [lang, setLang] = useState<Lang>('en');
  const [item, setItem] = useState<Pending | null>(null);
  const [tab, setTab] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [note, setNote] = useState<'found' | 'none' | null>(null);
  useEffect(() => {
    const take = async () => {
      const { pending } = (await chrome.storage.session.get('pending')) as { pending?: Pending };
      if (!pending) return;
      if (pending.tab) setTab(pending.tab);
      setItem(pending.kind === 'tab' ? null : pending);
      await chrome.storage.session.remove('pending');
    };
    void take();
    void chrome.storage.local.get('lang').then((x) => x.lang === 'ne' && setLang('ne'));
    const on = () => void take();
    chrome.storage.session.onChanged.addListener(on);
    return () => chrome.storage.session.onChanged.removeListener(on);
  }, []);
  const choose = (l: Lang) => {
    setLang(l);
    void chrome.storage.local.set({ lang: l }); // Kept on this computer, beside today's numbers.
  };
  const read = async () => {
    const [r] = tab ? await chrome.scripting.executeScript({ target: { tabId: tab }, func: readPage }).catch(() => []) : [];
    const found = r?.result?.text ?? '';
    setText(found);
    setNote(found ? 'found' : 'none');
  };
  const check = () => {
    const link = sort({ text, file: null })?.kind === 'link';
    setItem({ kind: link ? 'link' : 'text', text: link ? firstLink(text)! : text });
  };
  return (
    <main lang={lang} className="px-5 pb-8">
      <header className="flex items-center justify-between py-3">
        <p className="flex items-center gap-2 font-head text-lg font-bold text-navy"><img src="icon-128.png" alt="" width={26} height={26} />Sajag</p>
        <div className="flex text-sm font-semibold">
          {(['en', 'ne'] as Lang[]).map((l) => <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => choose(l)} className={`min-h-10 px-2 ${lang === l ? 'text-navy underline decoration-teal decoration-[3px] underline-offset-[7px]' : 'text-quiet'}`}>{l === 'en' ? 'EN' : 'ने'}</button>)}
        </div>
      </header>
      {!item ? (
        <form onSubmit={(e) => { e.preventDefault(); check(); }}>
          <h1 className="mt-2 text-[1.75rem]">{T.title[lang]}</h1>
          <button type="button" className={`btn mt-5 w-full ${text.trim() ? 'btn-line' : 'btn-main'}`} onClick={() => void read()}><ScanText size={19} aria-hidden="true" />{T.read[lang]}</button>
          <div role="status" className="text-sm">{note && <p className={`mt-3 rounded-(--radius-s) px-4 py-3 ${note === 'found' ? 'bg-teal-wash' : 'bg-mist'}`}>{T[note][lang]}</p>}</div>
          <details className="more mt-3" open={Boolean(text) || undefined}>
            <summary className="flex min-h-11 cursor-pointer items-center justify-between text-sm font-semibold text-teal-dark">{T.paste[lang]}<ChevronDown size={18} className="turn" aria-hidden="true" /></summary>
            <label className="block"><span className="label">{T.box[lang]}</span><span className="hint block">{T.hint[lang]}</span>
              <textarea className="field mt-2 min-h-36 resize-y" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} autoComplete="off" />
            </label>
            <button className="btn btn-main mt-3 w-full" disabled={!text.trim()}>{T.check[lang]}</button>
          </details>
          <Guard lang={lang} />
        </form>
      ) : (
        <>
          {item.kind === 'link' ? <LinkResult text={item.text} lang={lang} /> : <TextResult text={item.text} lang={lang} />}
          <button type="button" className="btn btn-line mt-7 w-full" onClick={() => { setItem(null); setText(''); setNote(null); }}>{T.again[lang]}</button>
        </>
      )}
      <p className="hint mt-6">{T.privacy[lang]}</p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Panel />);
