import { useState, type FormEvent, type ReactNode } from 'react';
import { ChevronRight, EyeOff, MessageSquareText, Play, SendHorizontal, UsersRound } from 'lucide-react';
import { go, useApp } from '../app';
import { DOOR } from '../content/portal';
import { PRIVATE } from '../content/private';

/** One box to write in. Everything else is one quiet line each. */
export function Home({ picture }: { picture: ReactNode }) {
  const { say, setIncoming } = useApp();
  const [text, setText] = useState('');
  const ask = (e?: FormEvent) => {
    e?.preventDefault();
    if (text.trim()) setIncoming({ kind: 'ask', text });
    go('ask');
  };
  return (
    <div className="wrap grid grid-cols-1 items-center gap-16 pt-10 pb-12 sm:pt-16 lg:min-h-[calc(100dvh-150px)] lg:grid-cols-[minmax(0,1fr)_auto] lg:py-14 xl:gap-28">
      <div className="w-full max-w-[600px] min-w-0">
        <h1 tabIndex={-1} className="text-h1">{say(DOOR.title)}</h1>
        <p className="lead mt-3.5">{say(DOOR.intro)}</p>
        <form onSubmit={ask} className="mt-8">
          <div className="flex items-end gap-2 rounded-(--radius-m) border border-[#9aa6ab] bg-white p-2 focus-within:border-teal focus-within:ring-2 focus-within:ring-teal">
            <textarea aria-label={say(DOOR.box)} placeholder={say(DOOR.boxHint)} rows={2} className="min-w-0 flex-1 resize-none bg-transparent px-3 py-2 leading-snug outline-none placeholder:text-quiet" value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(hover: hover)').matches) ask(e); }} />
            <button className="btn btn-main size-12 flex-none rounded-full p-0" aria-label={say(DOOR.ask)}><SendHorizontal size={20} aria-hidden="true" /></button>
          </div>
          <p className="who mt-2 px-1">{say(DOOR.boxNote)}</p>
        </form>
        <ul className="rows mt-7">
          {([['check', DOOR.guest, DOOR.guestBody, MessageSquareText], ['private', PRIVATE.short, PRIVATE.shortBody, EyeOff], ['account', DOOR.family, DOOR.familyBody, UsersRound]] as const).map(([id, title, body, Icon]) => (
            <li key={id}>
              <a href={`#${id}`} className="group flex min-h-16 items-center gap-4 py-3">
                <Icon size={22} strokeWidth={1.8} className="flex-none text-teal" aria-hidden="true" />
                <span className="min-w-0 flex-1 leading-snug"><span className="block font-semibold text-navy group-hover:underline">{say(title)}</span><span className="block text-sm text-quiet">{say(body)}</span></span>
                <ChevronRight size={18} className="flex-none text-quiet" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <a href="#demo" className="link link-row mt-3"><Play size={17} aria-hidden="true" />{say(DOOR.demo)}</a>
      </div>
      {picture}
    </div>
  );
}
