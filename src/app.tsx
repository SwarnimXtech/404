import { createContext, lazy, startTransition, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Header, TabBar, Footer } from './components/Shell';
import { en, type Dict } from './i18n/en';
import { ne } from './i18n/ne';
import type { Finding, Lang, Level, Other, Text, Text3 } from './engine/types';
import { Help } from './pages/Help';
import { Home } from './pages/Home';
import { More } from './pages/More';
import { Notes } from './components/Kit';
import { PLANS } from './content/business';
import { ACCURACY, CONNECT, EVIDENCE, HISTORY, LINKS, PARENTS, REPORT } from './content/toolkit';
import { CHAT, FAMILY, HOW } from './content/family';
import { DOOR, TOUR } from './content/portal';
import { ASK } from './content/ask';
import { LOCKED, PRIVATE, WHY } from './content/private';
import { COACH, MORE, PROFILE } from './content/more';
import { LESSONS } from './content/lessons';
import { tidy } from './i18n/tidy';
import { recall, remember } from './session';
import { takeShared, type Incoming } from './share';

/**
 * Pages that few people open first. Each is its own small file, so the front page opens fast on a
 * slow phone. They are fetched quietly once the first page stands still.
 */
const waiting: (() => Promise<unknown>)[] = [];
function later<P extends object>(from: () => Promise<ComponentType<P>>) {
  waiting.push(from);
  return lazy(() => from().then((page) => ({ default: page }), () => ({ default: Lost as ComponentType<P> })));
}
/** The connection broke before the page arrived. */
function Lost() {
  const { t } = useApp();
  return <div className="page py-16"><p className="lead">{t.lost.body}</p><button type="button" className="btn btn-main mt-5" onClick={() => location.reload()}>{t.lost.again}</button></div>;
}
const Ask = later(() => import('./pages/Ask').then((m) => m.Ask));
const Check = later(() => import('./pages/Check').then((m) => m.Check));
const Picture = later(() => import('./components/Picture').then((m) => m.Picture));
const About = later(() => import('./pages/About').then((m) => m.About));
const Account = later(() => import('./pages/Account').then((m) => m.Account));
const Demo = later(() => import('./pages/Demo').then((m) => m.Demo));
const How = later(() => import('./pages/How').then((m) => m.How));
const LessonPage = later(() => import('./pages/Lesson').then((m) => m.LessonPage));
const Learn = later(() => import('./pages/Learn').then((m) => m.Learn));
const Practice = later(() => import('./pages/Practice').then((m) => m.Practice));
const Accuracy = later(() => import('./pages/Accuracy').then((m) => m.Accuracy));
const Connect = later(() => import('./pages/Connect').then((m) => m.Connect));
const Evidence = later(() => import('./pages/Evidence').then((m) => m.Evidence));
const HistoryPage = later(() => import('./pages/History').then((m) => m.HistoryPage));
const Links = later(() => import('./pages/Links').then((m) => m.Links));
const Parents = later(() => import('./pages/Parents').then((m) => m.Parents));
const Report = later(() => import('./pages/Report').then((m) => m.Report));
const Coach = later(() => import('./pages/Coach').then((m) => m.Coach));
const Profile = later(() => import('./pages/Profile').then((m) => m.Profile));
const Private = later(() => import('./pages/Private').then((m) => m.Private));
const Locked = later(() => import('./pages/Locked').then((m) => m.Locked));
const Reasons = later(() => import('./pages/Reasons').then((m) => m.Reasons));
const Plans = later(() => import('./pages/Plans').then((m) => m.Plans));

const DICTS: Record<Lang, Dict> = { en: tidy(en) as Dict, ne: tidy(ne) };

/** The last result, held in memory so that the report and the evidence pack can use it. */
export interface Reading {
  level: Level;
  about: Text3 | null;
  findings: Finding[];
  other: Other[];
  text: string;
}

/** Pages that open from More. */
const TOOL_PAGES: Record<string, { title: Text; view: () => ReactNode }> = {
  history: { title: HISTORY.title, view: () => <HistoryPage /> },
  links: { title: LINKS.title, view: () => <Links /> },
  report: { title: REPORT.title, view: () => <Report /> },
  evidence: { title: EVIDENCE.title, view: () => <Evidence /> },
  parents: { title: PARENTS.title, view: () => <Parents /> },
  connect: { title: CONNECT.title, view: () => <Connect /> },
  profile: { title: PROFILE.title, view: () => <Profile /> },
  coach: { title: COACH.title, view: () => <Coach /> },
  plans: { title: PLANS.title, view: () => <Plans /> },
  private: { title: PRIVATE.title, view: () => <Private /> },
  locked: { title: LOCKED.title, view: () => <Locked /> },
  why: { title: WHY.title, view: () => <Reasons /> },
};

/** Screens that fill the window and bring their own header. */
const FULL: Record<string, Text> = { account: FAMILY.title, chat: CHAT.title, demo: TOUR.title };

interface AppState {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Dict;
  /** Picks the current language from a piece of content. */
  say: (x: Text) => string;
  /** Lessons and practice chats finished in this tab. */
  done: string[];
  finish: (id: string) => void;
  reading: Reading | null;
  setReading: (r: Reading | null) => void;
  /** Something sent from another page or app that a page should open. */
  incoming: Incoming | null;
  setIncoming: (x: Incoming | null) => void;
}
const Context = createContext<AppState | null>(null);
export const useApp = () => useContext(Context)!;

export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k]));
/** Nepali text uses Nepali digits. */
export const digits = (n: string | number, lang: Lang) =>
  lang === 'ne' ? String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[+d]) : String(n);

const route = () => {
  const page = location.hash.slice(1) || 'home';
  return page === 'tools' ? 'more' : page;
};
export const go = (to: string) => {
  location.hash = to;
};

export function App() {
  const [lang, setLangState] = useState<Lang>(() => (recall('lang') === 'ne' ? 'ne' : 'en'));
  const [done, setDone] = useState<string[]>(() => (recall('done') ?? '').split(',').filter(Boolean));
  const [page, setPage] = useState(route);
  /** Only wide screens have room for the example chat. */
  const [wide] = useState(() => matchMedia('(min-width: 1024px)').matches);
  /** The checker is loaded on the first visit and kept from then on. */
  const [checked, setChecked] = useState(() => route() === 'check');
  const [reading, setReading] = useState<Reading | null>(null);
  const [incoming, setIncoming] = useState<Incoming | null>(null);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  const t = DICTS[lang];

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    remember('lang', l);
  }, []);
  const finish = useCallback((id: string) => {
    setDone((d) => {
      if (d.includes(id)) return d;
      const next = [...d, id];
      remember('done', next.join(','));
      return next;
    });
  }, []);

  // Opened from the phone's Share menu.
  useEffect(() => {
    void takeShared().then((x) => {
      if (!x) return;
      setIncoming(x);
      go(x.kind === 'history' ? 'history' : x.kind === 'link' ? 'links' : 'check');
    });
  }, []);
  useEffect(() => {
    // The old page stays until the new one is here.
    const on = () => startTransition(() => {
      setPage(route());
      if (route() === 'check') setChecked(true);
    });
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    const id = setTimeout(() => waiting.splice(0).forEach((get) => void get().catch(() => {})), 2500);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  // On a new page, start at the top and move focus to its heading for screen readers.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (page === 'help-words') return; // That page moves focus to its own section.
    scrollTo(0, 0);
    main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }, [page]);

  const lesson = LESSONS.find((l) => page === `learn-${l.id}`);
  const tool = TOOL_PAGES[page];
  const full = FULL[page];
  const section = lesson || page === 'practice' ? 'learn' : tool || ['about', 'how', 'accuracy'].includes(page) ? 'more' : page.startsWith('help') ? 'help' : page;
  const name =
    lesson?.title[lang] ??
    (tool?.title ?? full)?.[lang] ??
    ({ ask: ASK.title[lang], check: t.check.title, learn: t.learn.title, practice: t.practice.title, help: t.nav.help, 'help-words': t.nav.help, about: t.footer.more, how: HOW.title[lang], more: MORE.title[lang], accuracy: ACCURACY.title[lang] } as Record<string, string>)[page];
  useEffect(() => {
    document.title = name ? `${name} | Sajag` : `Sajag | ${DOOR.title[lang]}`;
  }, [name, lang]);

  const state = useMemo<AppState>(
    () => ({ lang, setLang, t, say: (x) => x[lang], done, finish, reading, setReading, incoming, setIncoming }),
    [lang, setLang, t, done, finish, reading, incoming],
  );

  let view: ReactNode;
  if (lesson) view = <LessonPage key={lesson.id} lesson={lesson} />;
  else if (tool) view = tool.view();
  else if (page === 'ask') view = <Ask />;
  else if (page === 'how') view = <How />;
  else if (page === 'more') view = <More />;
  else if (page === 'accuracy') view = <Accuracy />;
  else if (page === 'learn') view = <Learn />;
  else if (page === 'practice') view = <Practice />;
  else if (section === 'help') view = <Help toWords={page === 'help-words'} />;
  else if (page === 'about') view = <About />;
  else if (page !== 'check') view = <Home picture={wide && <Suspense fallback={null}><Picture /></Suspense>} />;

  return (
    <Context.Provider value={state}>
      <Notes>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>
        {t.skip}
      </a>
      {!full && <Header section={section} />}
      <main id="main" data-page={page} ref={main} tabIndex={-1} className="outline-none">
        {/* One boundary for all, so that the page before stays until the next one is ready. */}
        <Suspense fallback={null}>
        {page === 'demo' ? <Demo /> : full ? <Account chats={page === 'chat'} /> : view}
        {/* Kept mounted so that a visit to Get help does not lose the result. It lives in memory only. */}
        <div hidden={page !== 'check'}>
          {checked && <Check />}
        </div>
        </Suspense>
      </main>
      {!full && page !== 'ask' && <Footer tabs={section !== 'home'} />}
      {!full && section !== 'home' && <TabBar section={section} />}
      </Notes>
    </Context.Provider>
  );
}
