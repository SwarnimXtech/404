import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { digits, useApp } from '../app';
import { NAV } from '../content/portal';
import type { Lang } from '../engine/types';

/** The heading every tool page shares. */
export function ToolHead({ title, intro, children }: { title: string; intro: string; children?: ReactNode }) {
  const { say } = useApp();
  return (
    <header>
      <a href="#more" className="link link-row"><ArrowLeft size={18} aria-hidden="true" />{say(NAV.more)}</a>
      <h1 tabIndex={-1} className="mt-5 max-w-[22ch] text-page">{title}</h1>
      <p className="lead mt-3 max-w-[64ch]">{intro}</p>
      {children}
    </header>
  );
}

const MONTHS = ['जनवरी', 'फेब्रुअरी', 'मार्च', 'अप्रिल', 'मे', 'जुन', 'जुलाई', 'अगस्ट', 'सेप्टेम्बर', 'अक्टोबर', 'नोभेम्बर', 'डिसेम्बर'];
/** Written out here because many browsers have no Nepali date format and fall back to English. */
export function day(at: number, lang: Lang) {
  const d = new Date(at);
  if (lang === 'ne') return `${digits(d.getFullYear(), 'ne')} ${MONTHS[d.getMonth()]} ${digits(d.getDate(), 'ne')}`;
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}
