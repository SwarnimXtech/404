import { Tabs } from '@base-ui/react/tabs';
import { BookKey, ChartColumn, ChevronRight, EyeOff, FileCheck, KeyRound, Link2, LockKeyhole, MessageCircleQuestionMark, MessagesSquare, Moon, ScanFace, ScanText, ShieldCheck, Smartphone, Speech, UserRoundCheck, UsersRound, type LucideIcon } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { PRICE } from '../content/business';
import { MORE as T, type PlanId } from '../content/more';

const ICON: Record<string, LucideIcon> = {
  private: EyeOff, locked: LockKeyhole, connect: ShieldCheck, profile: ScanFace, ask: MessageCircleQuestionMark, check: ScanText, history: MessagesSquare, links: Link2, evidence: FileCheck,
  coach: Speech, week: ChartColumn, quiet: Moon, words: BookKey, guardians: UsersRound, care: UserRoundCheck, twostep: KeyRound, devices: Smartphone,
};

/** These live inside the parent portal, so outside it they lead there. */
const INSIDE = ['week', 'quiet', 'words', 'guardians', 'care', 'twostep', 'devices'];

/** Every tool, one plan at a time. The portals show the same list, and open their own parts directly. */
export function ToolList({ only, open }: { only?: PlanId; open?: (id: string) => void }) {
  const { say, lang } = useApp();
  const list = (g: (typeof T.groups)[number]) => (
    <ul className="rows" data-plan={g.id}>
      {g.items.map((x) => {
        const Icon = ICON[x.id];
        const inside = INSIDE.includes(x.id);
        return (
          <li key={x.id}>
            <a href={inside ? '#account' : `#${x.id}`} onClick={inside && open ? (e) => { e.preventDefault(); open(x.id); } : undefined} className="group flex min-h-16 items-center gap-4 py-3">
              <Icon size={22} strokeWidth={1.8} className="flex-none text-teal" aria-hidden="true" />
              <span className="min-w-0 flex-1 leading-snug"><span className="block font-semibold text-navy group-hover:underline">{say(x.title)}</span><span className="block text-sm text-quiet">{say(x.body)}</span></span>
              <ChevronRight size={18} className="flex-none text-quiet" aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
  if (only) return <div className="mt-6">{list(T.groups.find((g) => g.id === only)!)}</div>;
  return (
    <Tabs.Root defaultValue="free" className="mt-7">
      <Tabs.List className="tabs" aria-label={say(T.title)}>
        {T.groups.map((g) => <Tabs.Tab key={g.id} value={g.id} className="tab">{say(g.name)}</Tabs.Tab>)}
      </Tabs.List>
      {T.groups.map((g) => (
        <Tabs.Panel key={g.id} value={g.id} className="outline-offset-4">
          <p className="py-4 text-sm text-quiet">{g.id === 'free' ? say(g.note) : fill(say(g.note), { n: digits(PRICE[g.id], lang) })}</p>
          {list(g)}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}

export function More() {
  const { say } = useApp();
  return (
    <div className="wrap max-w-[760px]! py-10 lg:py-14">
      <h1 tabIndex={-1} className="text-page">{say(T.title)}</h1>
      <p className="lead mt-3">{say(T.intro)}</p>
      <ToolList />
      <ul className="mt-10 flex flex-wrap gap-x-7 border-t border-line pt-4">
        {T.about.map((x) => <li key={x.id}><a href={`#${x.id}`} className="link link-row">{say(x.title)}</a></li>)}
      </ul>
    </div>
  );
}
