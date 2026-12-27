import { BookOpen, MessageCircleQuestionMark, Ellipsis, LifeBuoy, LogOut, MessageSquareText, UserRound } from 'lucide-react';
import mark from '../assets/logo.svg';
import { CONTACTS } from '../content/contacts';
import { DOOR, NAV } from '../content/portal';
import { digits, useApp } from '../app';
import { quickExit, recall } from '../session';
import type { Lang } from '../engine/types';

export const Logo = () => <img src={mark} alt="" width={36} height={36} className="size-9 flex-none" />;

export function LanguageSwitch() {
  const { lang, setLang, t } = useApp();
  return (
    <div role="group" aria-label={t.nav.language} className="flex text-sm font-semibold">
      {(['en', 'ne'] as Lang[]).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={`min-h-11 min-w-10 px-2 ${lang === l ? 'text-navy underline decoration-teal decoration-[3px] underline-offset-[7px]' : 'text-quiet hover:text-navy'}`}
        >
          {l === 'en' ? 'EN' : 'ने'}
          <span className="sr-only"> {l === 'en' ? 'English' : 'नेपाली'}</span>
        </button>
      ))}
    </div>
  );
}

/** The guest pages: five places to go, and the way in to a family account. */
export function Header({ section }: { section: string }) {
  const { t, say } = useApp();
  const items = [['ask', say(NAV.ask)], ['check', t.nav.checkShort], ['learn', t.nav.learn], ['help', t.nav.help], ['more', say(NAV.more)]];
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="wrap flex h-16 items-center gap-1.5 sm:gap-3">
        <a href="#home" className="mr-auto flex min-h-11 items-center gap-2.5 font-head font-bold leading-tight tracking-tight text-navy">
          <Logo />
          <span className="max-[479px]:sr-only">Sajag</span>
        </a>
        {section !== 'home' && section !== 'account' && (
          <nav aria-label={t.nav.main} className="mr-2 hidden lg:flex">
            {items.map(([id, label]) => (
              <a key={id} href={`#${id}`} aria-current={section === id ? 'page' : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 text-[0.9375rem] font-semibold whitespace-nowrap ${section === id ? 'bg-teal-wash text-navy' : 'text-quiet hover:text-navy'}`}>{label}</a>
            ))}
          </nav>
        )}
        <LanguageSwitch />
        {section !== 'home' && section !== 'account' && <a href="#account" className="btn btn-line min-h-11 px-3.5 py-1.5 text-sm whitespace-nowrap"><UserRound size={17} aria-hidden="true" />{say(recall('in') ? NAV.portal : NAV.signIn)}</a>}
        <button type="button" onClick={quickExit} title={t.exit.hint} className="btn btn-line min-h-11 px-3 py-1.5 text-sm whitespace-nowrap">
          <LogOut size={17} aria-hidden="true" />
          <span className={section === 'home' || section === 'account' ? '' : 'max-md:sr-only'}>{t.exit.label}</span>
        </button>
      </div>
    </header>
  );
}

/** Phone and tablet navigation, within reach of a thumb. */
export function TabBar({ section }: { section: string }) {
  const { t, say } = useApp();
  const tabs = [
    ['ask', say(NAV.ask), MessageCircleQuestionMark],
    ['check', t.nav.checkShort, MessageSquareText],
    ['learn', t.nav.learn, BookOpen],
    ['help', t.nav.help, LifeBuoy],
    ['more', say(NAV.moreShort), Ellipsis],
  ] as const;
  return (
    <nav aria-label={t.nav.main} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {tabs.map(([id, label, Icon]) => {
          const on = section === id;
          return (
            <li key={id}>
              <a href={`#${id}`} aria-current={on ? 'page' : undefined} className={`flex h-[60px] flex-col items-center justify-center gap-1 text-xs font-semibold ${on ? 'text-teal-dark' : 'text-quiet'}`}>
                <Icon size={22} strokeWidth={on ? 2.4 : 1.9} aria-hidden="true" />
                {label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Footer({ tabs }: { tabs?: boolean }) {
  const { t, say, lang } = useApp();
  return (
    <footer className={`border-t border-line text-sm text-quiet ${tabs ? 'pb-[calc(60px+env(safe-area-inset-bottom))] lg:pb-0' : ''}`}>
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-5">
        <p className="flex flex-wrap items-center gap-x-4">
          {say(DOOR.help)}
          {CONTACTS.slice(0, 3).map((c) => <a key={c.id} href={`tel:${c.tel}`} title={say(c.name)} className="inline-flex min-h-11 items-center font-semibold text-navy underline underline-offset-4">{digits(c.number, lang)}</a>)}
        </p>
        <nav aria-label={t.footer.explore} className="flex flex-wrap gap-x-6">
          {[['learn', t.nav.learn], ['help', t.nav.help], ['about', t.footer.more]].map(([id, label]) => <a key={id} href={`#${id}`} className="inline-flex min-h-11 items-center hover:text-navy hover:underline">{label}</a>)}
        </nav>
      </div>
    </footer>
  );
}
