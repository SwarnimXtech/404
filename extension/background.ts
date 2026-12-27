/// <reference types="chrome" />
import { PATTERN } from '../src/content/family';
import { SIGNS } from '../src/content/signs';
import { NOTICES } from '../src/content/notices';
import { SERIOUS_ASK, saysYes } from '../src/engine/assent';
import { signsIn } from '../src/engine/detect';
import { install, ready, type Packed } from '../src/engine/lm';
import weights from '../src/engine/lm.json';
import { nudge } from '../src/engine/nudge';
import { findPattern } from '../src/engine/pattern';
import type { Lang, SignId } from '../src/engine/types';
import { readPage } from './read';
import { SITES, today, type Ask, type AskBefore, type Before, type Kept, type Told } from './sites';

// Reads a page only when the person clicks the icon, uses the shortcut or picks the right-click item,
// or on the chat sites where they have switched the background guard on.

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'text', title: 'Check with Sajag', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'link', title: 'Check this link with Sajag', contexts: ['link'] });
});

// Session storage is kept in memory and is emptied when the browser closes. The panel removes it at once.
const hand = (kind: 'text' | 'link' | 'tab', text: string, tab: number) => chrome.storage.session.set({ pending: { kind, text: text.slice(0, 20_000), tab } });

chrome.action.onClicked.addListener((tab) => {
  if (!tab.id) return;
  // The panel must open before anything else is awaited, or Chrome refuses it.
  void chrome.sidePanel.open({ tabId: tab.id });
  void (async () => {
    // Only a selection is taken here. The rest of the page waits for the button in the panel.
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id! }, func: readPage }).catch(() => []);
    await hand(r?.result?.picked ? 'text' : 'tab', r?.result?.picked ? r.result.text : '', tab.id!);
  })();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return;
  void chrome.sidePanel.open({ tabId: tab.id });
  void (async () => {
    let text = info.menuItemId === 'link' ? (info.linkUrl ?? '') : (info.selectionText ?? '');
    if (info.menuItemId === 'text') {
      // The menu gives the selection on one line. Asking the page keeps one message to a line.
      const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id!, frameIds: [info.frameId ?? 0] }, func: readPage }).catch(() => []);
      if (r?.result?.picked) text = r.result.text;
    }
    await hand(info.menuItemId as 'text' | 'link', text, tab.id!);
  })();
});

// ---------- the background guard ----------
/** Runs guard.js on exactly the sites that the person has allowed in Chrome's own question. */
async function arrange() {
  const allowed = await Promise.all(SITES.map(async (s) => ((await chrome.permissions.contains({ origins: [...s.match] })) ? [...s.match] : [])));
  const matches = allowed.flat();
  const [now] = await chrome.scripting.getRegisteredContentScripts({ ids: ['guard'] });
  if (now) await chrome.scripting.unregisterContentScripts({ ids: ['guard'] });
  if (matches.length) await chrome.scripting.registerContentScripts([{ id: 'guard', js: ['guard.js'], matches, runAt: 'document_idle', persistAcrossSessions: true }]);
}
chrome.permissions.onAdded.addListener(() => void arrange());
chrome.permissions.onRemoved.addListener(() => void arrange());
chrome.runtime.onInstalled.addListener(() => void arrange());

const HARD: SignId[] = ['sexual', 'threat', 'meeting'];
const HOUR = 3600_000;

/** What the guard should show for the lines on the screen. The lines are forgotten as soon as this returns. */
async function read({ lines }: Ask): Promise<Told> {
  if (!ready()) install(weights as unknown as Packed);
  const { lang } = (await chrome.storage.local.get('lang')) as { lang?: Lang };
  const { paused } = (await chrome.storage.session.get('paused')) as { paused?: number };
  const say = lang === 'ne' ? 'ne' : 'en';
  if (paused && paused > Date.now()) return { risk: 'none', friends: false, seen: [], cover: [], lang: say, paused: true };
  const turns = lines.map((l) => ({ ...l, signs: l.me ? [] : signsIn(l.text).map((s) => s.sign) }));
  const { risk, seen, friends } = findPattern(turns);
  const names = seen.map((s) => PATTERN.behaviour[s.behaviour].name[say]);
  // What they wrote since the person's last answer is what a "yes" would agree to.
  const since = turns.slice(turns.map((t) => t.me).lastIndexOf(true) + 1).slice(-3).flatMap((t) => t.signs);
  const signs = [...new Set(turns.flatMap((t) => t.signs))].map((s) => SIGNS[s].name[say]);
  return {
    risk, friends: Boolean(friends), lang: say, paused: false, asked: SERIOUS_ASK.find((s) => since.includes(s)) ?? null,
    seen: risk === 'none' ? [] : names.length ? names : signs,
    cover: risk === 'strong' || risk === 'urgent' ? turns.flatMap((t, i) => (t.signs.some((s) => HARD.includes(s)) ? [i] : [])) : [],
  };
}

// ---------- today, and the notices ----------
const kept = () => chrome.storage.local.get(['lang', 'day', 'notices', 'evening']) as Promise<Kept>;
const NOTE = {
  strong: { en: ['A chat has a worrying pattern', 'You do not have to answer. Click to see what helps.'], ne: ['एउटा च्याटमा चिन्ताजनक ढाँचा छ', 'जवाफ दिनुपर्दैन। के गर्ने हेर्न थिच्नुहोस्।'] },
  urgent: { en: ['A chat looks dangerous', 'Keep the messages and tell someone you trust. Child helpline 1098, police 100.'], ne: ['एउटा च्याट खतरनाक देखिन्छ', 'सन्देश राखेर भरोसाको मानिसलाई भन्नुहोस्। बाल हेल्पलाइन १०९८, प्रहरी १००।'] },
};
const notify = (id: string, [title, message]: string[]) => chrome.notifications.create(id, { type: 'basic', iconUrl: 'icon-128.png', title, message });

/** One at a time, so that two pages reading at once cannot lose a number. */
let turn: Promise<unknown> = Promise.resolve();
function count(tab: number, url: string, t: Told) {
  const next = turn.then(() => countNow(tab, url, t));
  turn = next.catch(() => {});
  return next;
}

/**
 * Counts a chat once a day, and says so once when it turns worrying. Which chats were already counted
 * is held in session storage, which stays in memory; only the two numbers are written down.
 */
async function countNow(tab: number, url: string, t: Told) {
  const { seen } = (await chrome.storage.session.get('seen')) as { seen?: { date: string; chats: Record<string, number> } };
  const chats = seen?.date === today() ? seen.chats : {};
  const page = new URL(url);
  // Some sites keep one address for every chat. There, one tab counts as one chat.
  const key = page.pathname.length > 1 ? page.host + page.pathname : `${page.host} ${tab}`;
  const level = t.risk === 'urgent' ? 2 : t.risk === 'strong' ? 1 : 0;
  const before = chats[key];
  if (before !== undefined && before >= level) return;
  await chrome.storage.session.set({ seen: { date: today(), chats: { ...chats, [key]: level } } });
  const { day, lang, notices } = await kept();
  const now = day?.date === today() ? day : { date: today(), chats: 0, worrying: 0 };
  await chrome.storage.local.set({ day: { date: now.date, chats: now.chats + (before === undefined ? 1 : 0), worrying: now.worrying + (level && !before ? 1 : 0) } });
  if (level && notices !== false) await notify(`risk-${Date.now()}`, NOTE[level === 2 ? 'urgent' : 'strong'][lang === 'ne' ? 'ne' : 'en']);
}

/** The question of the day, at eight in the evening. */
async function evening() {
  const { day } = await kept();
  if (day && day.date !== today()) await chrome.storage.local.remove('day');
  const at = new Date();
  at.setHours(20, 0, 0, 0);
  if (at.getTime() <= Date.now()) at.setDate(at.getDate() + 1);
  await chrome.alarms.create('evening', { when: at.getTime() });
}
chrome.runtime.onInstalled.addListener(() => void evening());
chrome.runtime.onStartup.addListener(() => void evening());
chrome.alarms.onAlarm.addListener((a) => {
  if (a.name !== 'evening') return;
  void (async () => {
    await evening();
    const { day, lang, evening: on } = await kept();
    if (on === false) return;
    const say = lang === 'ne' ? 'ne' : 'en';
    const some = day?.date === today() && day.worrying > 0;
    await notify('evening', [NOTICES.ask[say], `${(some ? NOTICES.today.childN : NOTICES.today.child0)[say]} ${NOTICES.safety[say]}`]);
  })();
});
chrome.notifications.onClicked.addListener((id) => {
  void chrome.notifications.clear(id);
  void chrome.tabs.create({ url: chrome.runtime.getURL('panel.html') });
});

chrome.runtime.onMessage.addListener((m: Ask | AskBefore | { sajag: 'pause' }, from, reply) => {
  if (from.id !== chrome.runtime.id) return;
  if (m.sajag === 'before') reply((m.asked && saysYes(m.text) ? 'yes' : nudge(m.text)) satisfies Before);
  else if (m.sajag === 'pause') void chrome.storage.session.set({ paused: Date.now() + HOUR }).then(() => reply(true));
  else if (m.sajag === 'read') {
    void read(m).then((t) => {
      const tabId = from.tab?.id;
      if (tabId) {
        void chrome.action.setBadgeBackgroundColor({ tabId, color: t.risk === 'urgent' ? '#b64c4c' : '#172b3a' });
        void chrome.action.setBadgeText({ tabId, text: t.risk === 'urgent' || t.risk === 'strong' ? '!' : '' });
        if (!t.paused) void count(tabId, from.tab?.url ?? '', t).catch(() => {});
      }
      reply(t);
    }, () => reply(null));
  }
  return true; // The answer comes later.
});
