import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, RotateCcw, SendHorizontal, X } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { Portal, type Side } from '../components/Portal';
import { CHAT, DEMO as T, STORY } from '../content/family';
import { NAV, TOUR } from '../content/portal';
import { askAi, findService } from '../engine/check';
import { pageService, type Client, type PageService } from '../family/client';
import type { HomeView } from '../family/service';

interface World { mum: Client; asha: Client; rohan: Client; toAsha: string; toRohan: string }

const YEAR = new Date().getFullYear();
const secret = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
async function family(service: PageService, parent: string, child: string, age: number) {
  const [p, c] = [service(parent), service(child)];
  await p.call('signup', { name: parent, username: parent.toLowerCase(), born: `${YEAR - 41}-01`, proof: secret() });
  const made = await p.call<{ id: string; code: string }>('childAdd', { name: child, username: child.toLowerCase(), born: `${YEAR - age}-01` });
  await c.call('pair', { code: made.code });
  return { p, c, id: made.id };
}
const idOf = async (c: Client, username: string) => (await c.call<HomeView>('home')).contacts.find((x) => x.username === username)!.id;

const PIN = '2468';
const FRIEND: [daysAgo: number, text: string][] = [[5, 'timi le homework gareu?'], [5, 'math ko page 42'], [4, 'ok thanks'], [2, 'aja canteen ma momo thiyo'], [2, 'haha'], [2, 'bholi pani jaam'], [1, 'good night']];

/** Made-up people on the real service, kept in this page's memory. */
async function build(review: Parameters<typeof pageService>[0]): Promise<World> {
  // The friend's messages are spread over the week, so the weekly report has days to show.
  let ago = 9;
  const service = pageService({ ...review, now: () => Date.now() - ago * 86_400_000 });
  const a = await family(service, 'Mina', 'Asha', 15);
  const b = await family(service, 'Sunita', 'Bina', 15);
  const [mum, asha, bina, rohan] = [a.p, a.c, b.c, service('Rohan')];
  // The Family plan, with an uncle who gets the same alerts.
  await mum.call('plan', { plan: 'family', safe: true });
  const uncle = service('Hari');
  await uncle.call('signup', { name: 'Hari', username: 'hari', born: `${YEAR - 46}-01`, proof: secret() });
  const invite = await mum.call<{ code: string }>('guardianInvite', { id: a.id, role: 'watch' });
  await uncle.call('guardianAccept', { code: invite.code });
  // A friend from school, so the list holds an ordinary chat too.
  await bina.call('contactAdd', { username: 'asha' });
  const toBina = await idOf(asha, 'bina');
  await asha.call('contactAnswer', { id: toBina, yes: true });
  await mum.call('childContact', { id: a.id, other: toBina, yes: true });
  await b.p.call('childContact', { id: b.id, other: a.id, yes: true });
  for (const [days, text] of FRIEND) {
    ago = days;
    await bina.call('send', { id: a.id, text });
  }
  ago = 0;
  await bina.call('send', { id: a.id, text: 'bholi science project lyaunu hai' });
  await asha.call('send', { id: toBina, text: 'huncha, ma chart banauchu' });
  await mum.call('send', { id: a.id, text: 'khana khayau?' });
  await rohan.call('signup', { name: 'Rohan', username: 'rohan', born: `${YEAR - 24}-01`, proof: secret() });
  await rohan.call('contactAdd', { username: 'asha' });
  const toRohan = await idOf(asha, 'rohan');
  await asha.call('contactAnswer', { id: toRohan, yes: true });
  await mum.call('childContact', { id: a.id, other: toRohan, yes: true });
  return { mum, asha, rohan, toAsha: a.id, toRohan };
}

/** Each step shows one portal, plays some lines of the story, and says what to notice. */
const BEATS: { say: keyof typeof TOUR.beats; side: Side; upTo: number }[] = [
  { say: 'hello', side: 'child', upTo: 0 },
  { say: 'friendly', side: 'child', upTo: 2 },
  { say: 'signs', side: 'child', upTo: 4 },
  { say: 'lock', side: 'child', upTo: 5 },
  { say: 'pattern', side: 'child', upTo: 7 },
  { say: 'parent', side: 'parent', upTo: 7 },
  { say: 'threat', side: 'child', upTo: 10 },
  { say: 'talk', side: 'parent', upTo: 10 },
  { say: 'week', side: 'parent', upTo: 10 },
  { say: 'yours', side: 'child', upTo: 10 },
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));

export function Demo() {
  const { say, lang } = useApp();
  const [world, setWorld] = useState<World | null>(null);
  const [homes, setHomes] = useState<Record<Side, HomeView> | null>(null);
  const [beat, setBeat] = useState(0);
  const [side, setSide] = useState<Side>('child');
  const [stamp, setStamp] = useState(0);
  const [round, setRound] = useState(0);
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [own, setOwn] = useState('');
  const [aiReady, setAiReady] = useState(false);
  const [ai, setAi] = useState(false);
  const useAi = useRef(false);
  useAi.current = ai;
  const live = useRef(round);
  live.current = round;

  const locked = useRef(false);
  const look = async (w: World) => {
    // The demo types the code for Asha, so that the story never stops at the lock.
    if (locked.current) await w.asha.call('lockOpen', { pin: PIN }).catch(() => {});
    const [child, parent] = await Promise.all([w.asha.call<HomeView>('home'), w.mum.call<HomeView>('home')]);
    setHomes({ child, parent });
    setStamp((n) => n + 1);
  };
  useEffect(() => {
    let here = true;
    void build({ review: async (chat) => (useAi.current ? askAi(chat) : null) }).then(async (w) => {
      if (!here) return;
      setWorld(w);
      await look(w);
    });
    void findService().then((s) => here && setAiReady(Boolean(s)));
    return () => {
      here = false;
      live.current = -1;
    };
  }, [round]);

  const send = async (w: World, text: string, asha?: true) => {
    try {
      if (asha) await w.asha.call('send', { id: w.toRohan, text });
      else await w.rohan.call('send', { id: w.toAsha, text });
    } catch {
      /* Asha blocked Rohan, so the message goes nowhere. */
    }
    if (live.current >= 0) await look(w);
  };
  const next = async () => {
    if (!world) return;
    const mine = round;
    const to = BEATS[beat + 1];
    setBusy(true);
    setBeat(beat + 1);
    setSide(to.side);
    if (to.say === 'pattern') {
      locked.current = true;
      await look(world);
    }
    for (const line of STORY.slice(BEATS[beat].upTo, to.upTo)) {
      if (!line.asha) setTyping(true);
      await wait(line.asha ? 700 : 1000);
      if (live.current !== mine) return;
      setTyping(false);
      await send(world, line.text, line.asha);
      await wait(350);
    }
    if (to.say === 'lock') {
      await wait(500);
      await world.asha.call('lockSet', { id: world.toRohan, on: true, pin: PIN });
      await world.asha.call('lockShut');
      await look(world);
    }
    if (live.current === mine) setBusy(false);
  };
  const write = async (e: FormEvent) => {
    e.preventDefault();
    const text = own.trim();
    if (!text || !world) return;
    setOwn('');
    setBusy(true);
    await send(world, text);
    setBusy(false);
  };
  const again = () => {
    locked.current = false;
    setWorld(null);
    setHomes(null);
    setBeat(0);
    setSide('child');
    setBusy(false);
    setTyping(false);
    setRound(round + 1);
  };

  if (!world || !homes) return <p role="status" className="grid h-dvh place-items-center">{say(T.loading)}</p>;
  const now = BEATS[beat];
  const last = beat === BEATS.length - 1;
  const n = (x: number) => digits(x, lang);
  const week = side === 'parent' && now.say === 'week';
  return (
    <Portal
      key={`${round}-${side}-${week}`}
      client={side === 'child' ? world.asha : world.mum}
      home={homes[side]}
      refresh={() => look(world)}
      leave={async () => again()}
      showCode={() => {}}
      onSwitch={setSide}
      first={side === 'child' ? 'chats' : week ? 'children' : 'alerts'}
      startWeek={week ? world.toAsha : undefined}
      chat={side === 'child' ? { stamp: String(stamp), start: world.toRohan, typing: typing ? world.toRohan : null } : { stamp: String(stamp) }}
    >
      <section aria-label={say(TOUR.title)} className="on-navy px-4 py-3.5 pb-[max(14px,env(safe-area-inset-bottom))] md:px-6 md:py-4" data-testid="tour" data-busy={busy}>
        <div className="mx-auto flex max-w-[1100px] flex-col gap-3 md:flex-row md:items-center md:gap-7">
          <div className="min-w-0 flex-1">
            <p className="text-xs">{say(TOUR.title)}, {fill(say(TOUR.of), { a: n(beat + 1), b: n(BEATS.length) })}</p>
            <p aria-live="polite" className="mt-0.5 font-head text-[1.0625rem] leading-snug font-semibold text-white md:text-lg">{say(TOUR.beats[now.say])}</p>
            {beat === 0 && <p className="mt-1 text-xs">{say(TOUR.note)}</p>}
          </div>
          {last ? (
            <div className="flex min-w-0 flex-col gap-2 md:w-[520px]">
              <form onSubmit={write} className="flex items-center gap-2">
                <input aria-label={say(TOUR.write)} placeholder={say(TOUR.write)} className="field min-w-0 flex-1 rounded-full px-5 py-2.5 text-ink" value={own} onChange={(e) => setOwn(e.target.value)} maxLength={1000} autoComplete="off" />
                <button className="btn btn-main size-12 flex-none rounded-full p-0" disabled={busy || !own.trim()} aria-label={`${say(CHAT.send)}: Rohan`}><SendHorizontal size={20} aria-hidden="true" /></button>
              </form>
              <div className="flex flex-wrap items-center gap-x-6 text-sm">
                <button type="button" className="link link-row" onClick={again}><RotateCcw size={16} aria-hidden="true" />{say(TOUR.again)}</button>
                <a href="#home" className="link link-row"><X size={16} aria-hidden="true" />{say(NAV.leave)}</a>
                {aiReady && <label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" className="switch" checked={ai} onChange={(e) => setAi(e.target.checked)} />{busy && ai ? say(T.aiBusy) : say(T.ai)}</label>}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-5">
              <button type="button" className="btn btn-main min-w-36 max-md:flex-1" disabled={busy} onClick={() => void next()}>{say(beat ? TOUR.next : TOUR.start)}<ArrowRight size={18} aria-hidden="true" /></button>
              <a href="#home" className="link link-row text-sm">{say(NAV.leave)}</a>
            </div>
          )}
        </div>
      </section>
    </Portal>
  );
}
