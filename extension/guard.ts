/// <reference types="chrome" />
import { readPage } from './read';
import { SITES, type Ask, type AskBefore, type Before, type Told } from './sites';

/**
 * The background guard. It runs inside a chat page that the person has allowed, reads the lines on
 * screen each time they change, and asks the extension's background script about them. It shows a
 * small shield, covers a dangerous message until it is tapped, and asks once before a phone number
 * is sent. It has no way to reach the internet, and forgets everything when the page closes.
 */
const WORDS = {
  en: { fine: 'Sajag is on', friends: 'Looks like friends joking', watch: 'Worth watching', strong: 'A worrying pattern', urgent: 'Please get help now', why: 'What was noticed', nothing: 'Nothing worrying on this screen. If it feels wrong to you, trust that.', call: 'You do not have to answer. Keep the messages and tell someone you trust. Child helpline 1098, police 100.', cover: 'Covered by Sajag. Tap to read.', pause: 'Pause for one hour', close: 'Close', local: 'Read on this computer only. Messages are never sent or saved.', yes: 'You are about to say yes to something risky. You can say no, or answer later. Press Enter again to send it.', details: 'This has a phone number, email or account in it. Press Enter again to send it.', hurt: 'This could hurt someone. Press Enter again to send it.' },
  ne: { fine: 'सजग खुला छ', friends: 'साथीको ठट्टा जस्तो देखिन्छ', watch: 'ध्यान दिनुपर्ने', strong: 'चिन्ताजनक ढाँचा', urgent: 'कृपया अहिले नै सहयोग लिनुहोस्', why: 'के देखियो', nothing: 'यो स्क्रिनमा चिन्ताको कुरा छैन। तपाईंलाई ठीक लागेन भने आफ्नो मनको कुरा सुन्नुहोस्।', call: 'जवाफ दिनुपर्दैन। सन्देश राखेर भरोसाको मानिसलाई भन्नुहोस्। बाल हेल्पलाइन १०९८, प्रहरी १००।', cover: 'सजगले छोपेको। पढ्न थिच्नुहोस्।', pause: 'एक घण्टा रोक्नुहोस्', close: 'बन्द', local: 'यही कम्प्युटरमा मात्र पढिन्छ। सन्देश पठाइँदैन, राखिँदैन।', yes: 'तपाईं जोखिमपूर्ण कुरामा हुन्छ भन्दै हुनुहुन्छ। हुँदैन भन्न वा पछि जवाफ दिन सकिन्छ। पठाउन फेरि Enter थिच्नुहोस्।', details: 'यसमा फोन नम्बर, इमेल वा खाता छ। पठाउन फेरि Enter थिच्नुहोस्।', hurt: 'यसले कसैलाई चोट पुर्‍याउन सक्छ। पठाउन फेरि Enter थिच्नुहोस्।' },
};

const here = () => SITES.some((s) => s.only.test(location.href)) || Boolean((globalThis as { sajagTest?: boolean }).sajagTest);
const alive = () => Boolean(chrome.runtime?.id);

const host = document.createElement('div');
host.style.cssText = 'all: initial; position: fixed; z-index: 2147483647; right: 16px; bottom: 88px;';
const root = host.attachShadow({ mode: 'closed' });
const sheet = new CSSStyleSheet();
sheet.replaceSync(`
  * { box-sizing: border-box; font-family: system-ui, sans-serif; }
  button { font: inherit; cursor: pointer; }
  button:focus-visible { outline: 3px solid #287c78; outline-offset: 2px; }
  .pill { display: flex; align-items: center; gap: 8px; min-height: 44px; max-width: min(320px, 80vw); padding: 8px 16px; border: 1px solid #d5dad8; border-radius: 22px; background: #fff; color: #172b3a; font-size: 14px; font-weight: 600; text-align: start; box-shadow: 0 6px 20px rgb(23 43 58 / 0.18); margin-left: auto; }
  .pill i { flex: none; width: 10px; height: 10px; border-radius: 50%; background: #287c78; }
  .strong { background: #172b3a; color: #fff; border-color: #172b3a; } .strong i { background: #fff; }
  .urgent { background: #b64c4c; color: #fff; border-color: #b64c4c; } .urgent i { background: #fff; }
  .card { width: min(320px, 86vw); margin-bottom: 10px; padding: 16px 18px; border: 1px solid #d5dad8; border-radius: 16px; background: #fff; color: #252c32; font-size: 14px; line-height: 1.5; box-shadow: 0 12px 34px rgb(23 43 58 / 0.22); }
  .card h2 { margin: 0 0 6px; color: #172b3a; font-size: 16px; } .card p { margin: 0 0 10px; } .card ul { margin: 0 0 10px; padding-left: 18px; }
  .card small { display: block; color: #58646b; font-size: 13px; }
  .row { display: flex; gap: 8px; margin: 10px 0; } .row button { min-height: 40px; padding: 6px 12px; border: 1px solid #9aa6ab; border-radius: 10px; background: #fff; color: #172b3a; font-weight: 600; font-size: 13px; }
`);
root.adoptedStyleSheets = [sheet];

let told: Told | null = null;
let open = false;
let warning: Before = null;

function make<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', look = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = look;
  return e;
}

function draw() {
  // Everything is set as text, never as HTML, because some of it comes from the page.
  const w = WORDS[told?.lang ?? 'en'];
  const parts: Node[] = [];
  if (warning) {
    const card = make('div', '', 'card');
    card.setAttribute('role', 'alert');
    card.append(make('p', w[warning]));
    parts.push(card);
  }
  if (told && open) {
    const card = make('div', '', 'card');
    card.setAttribute('role', 'dialog');
    card.append(make('h2', told.seen.length ? w.why : told.friends ? w.friends : w.fine));
    if (told.seen.length) {
      const list = make('ul');
      told.seen.forEach((s) => list.append(make('li', s)));
      card.append(list);
    }
    card.append(make('p', told.risk === 'none' ? w.nothing : w.call));
    const row = make('div', '', 'row');
    const pause = make('button', w.pause);
    pause.addEventListener('click', () => void chrome.runtime.sendMessage({ sajag: 'pause' }).then(() => { open = false; uncover(); host.remove(); told = null; }));
    const close = make('button', w.close);
    close.addEventListener('click', () => { open = false; draw(); });
    row.append(pause, close);
    card.append(row, make('small', w.local));
    parts.push(card);
  }
  if (told) {
    const pill = make('button', '', `pill ${told.risk}`);
    pill.setAttribute('aria-expanded', String(open));
    pill.append(make('i'), make('span', told.risk === 'none' ? (told.friends ? w.friends : w.fine) : w[told.risk]));
    pill.addEventListener('click', () => { open = !open; draw(); });
    parts.push(pill);
  }
  root.replaceChildren(...parts);
  if (!host.isConnected) document.documentElement.append(host);
}

// ---------- covering a message ----------
const covered = new Map<HTMLElement, string>();
const shown = new WeakSet<Element>();
function cover(at: Element) {
  if (!(at instanceof HTMLElement) || covered.has(at) || shown.has(at)) return;
  covered.set(at, at.style.cssText);
  at.style.setProperty('filter', 'blur(7px)', 'important');
  at.style.setProperty('cursor', 'pointer', 'important');
  at.title = WORDS[told?.lang ?? 'en'].cover;
}
function reveal(at: HTMLElement) {
  at.style.cssText = covered.get(at)!;
  at.removeAttribute('title');
  covered.delete(at);
  shown.add(at);
}
const uncover = () => [...covered.keys()].forEach(reveal);
addEventListener('click', (e) => {
  const at = [...covered.keys()].find((c) => c.contains(e.target as Node));
  if (!at) return;
  e.preventDefault();
  e.stopPropagation();
  reveal(at);
}, true);

// ---------- reading ----------
let last = '';
async function look() {
  if (!alive()) return stop.disconnect(); // The extension was removed or updated.
  if (!here()) {
    host.remove();
    told = null;
    return;
  }
  const at: Element[] = [];
  const lines: Ask['lines'] = [];
  readPage((e, me, text) => { at.push(e); lines.push({ me, text: text.slice(0, 1000) }); });
  const recent = lines.slice(-40);
  const from = lines.length - recent.length;
  const now = JSON.stringify(recent);
  if (now === last) return;
  last = now;
  const answer = (await chrome.runtime.sendMessage({ sajag: 'read', lines: recent } satisfies Ask).catch(() => null)) as Told | null;
  if (!answer) return;
  if (answer.paused) {
    told = null;
    host.remove();
    return;
  }
  told = answer;
  answer.cover.forEach((i) => cover(at[from + i]));
  draw();
}

let timer: ReturnType<typeof setTimeout> | undefined;
const soon = () => {
  clearTimeout(timer);
  timer = setTimeout(() => void look(), 600);
};
const stop = new MutationObserver(soon);
stop.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
addEventListener('scroll', soon, { capture: true, passive: true });
soon();

// ---------- a second thought before sending ----------
let checked = '';
const answers = new Map<string, Before>();
/** Enter must be answered at once, so what is typed is checked while it is being typed. */
const typed = (e: Event) => {
  const box = (e.target as Element | null)?.closest?.('[contenteditable=true], textarea, input[type=text]');
  return box ? ((box as HTMLInputElement).value ?? box.textContent ?? '').trim() : '';
};
addEventListener('input', (e) => {
  if (warning) { warning = null; draw(); }
  const text = typed(e);
  if (!text || !here() || !told || !alive()) return;
  void (chrome.runtime.sendMessage({ sajag: 'before', text: text.slice(0, 1000), asked: told.asked } satisfies AskBefore) as Promise<Before>).then((r) => {
    answers.clear(); // Only the newest words are kept, in memory.
    answers.set(text, r);
  }, () => {});
}, true);
addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing || !told) return;
  const text = typed(e);
  const why = answers.get(text);
  if (!why || checked === text) {
    checked = '';
    if (warning) { warning = null; draw(); }
    return;
  }
  e.preventDefault();
  e.stopImmediatePropagation();
  checked = text;
  warning = why;
  draw();
}, true);
