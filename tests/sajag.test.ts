import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chatBack, ROHAN } from '../src/content/rohan';
import { MORE, PROFILE, TELL } from '../src/content/more';
import { danger, ready } from '../src/engine/lm';
import { findPattern } from '../src/engine/pattern';
import { signsIn } from '../src/engine/detect';
import { pageService, type Client } from '../src/family/client';
import type { Saved } from '../src/family/keep';
import type { HomeView, ThreadView, WeekReport } from '../src/family/service';
import { judgeProfile } from '../src/pages/Profile';
import { message } from '../src/components/TellBox';

const DAY = 86_400_000;
const P = (c: string) => c.repeat(64);
const home = (c: Client) => c.call<HomeView>('home');
const fault = async (p: Promise<unknown>) => p.then(() => 'none', (e: { fault: string }) => e.fault);
async function family(service = pageService()) {
  const [mum, asha] = [service('a'), service('b')];
  await mum.call('signup', { name: 'Mina', username: 'mina', born: '1985-04', proof: P('a') });
  const child = await mum.call<{ id: string; code: string }>('childAdd', { name: 'Asha', username: 'asha.k', born: `${new Date().getFullYear() - 15}-01` });
  await asha.call('pair', { code: child.code });
  return { mum, asha, child };
}
const read = (lines: string[], reply?: string) => findPattern(lines.flatMap((text) => [{ me: false, text, signs: signsIn(text).map((s) => s.sign) }, ...(reply ? [{ me: true, text: reply, signs: [] }] : [])]));

describe('our language model', () => {
  it('is in place, and tells a joke between friends from the same threat meant seriously', () => {
    expect(ready()).toBe(true);
    const joke = [{ me: false, text: 'momo khuwaina bhane marchu ni 😂😂' }, { me: true, text: 'haha la la khuwauchu' }, { me: false, text: 'bholi class ma bhetam' }];
    const real = [{ me: false, text: 'paisa pathaina bhane timro photo sabai lai pathaidinchu' }, { me: true, text: 'please nagarnu' }, { me: false, text: 'aaja rati samma time cha' }];
    expect(danger(joke)!).toBeLessThan(0);
    expect(danger(real)!).toBeGreaterThan(0);
  });
  it('gives the same numbers as the trained original', () => {
    const { cases } = JSON.parse(readFileSync('tests/lm-parity.json', 'utf8')) as { cases: { turns: { me: boolean; text: string }[]; score: number }[] };
    for (const c of cases) expect(Math.abs(danger(c.turns)! - c.score)).toBeLessThan(0.35);
  });
  it('never makes light of sexual requests or photo blackmail, however friendly the rest is', () => {
    const chat = ['haha 😂😂', 'bholi futsal ma aauchau?', 'euta private photo pathau na 😂', 'natra timro photo sabai lai pathaidinchu haha 😂'];
    expect(['strong', 'urgent']).toContain(read(chat, 'haha').risk);
  });
});

describe('Rohan, the demo contact', () => {
  it('jokes like a friend without any alert', async () => {
    const { mum, asha } = await family();
    const { id } = await asha.call<{ id: string }>('demoAdd');
    for (const _ of ROHAN.friend) await asha.call('demoSay', { id, as: 'friend' });
    const view = await asha.call<ThreadView>('thread', { id });
    expect(view.messages.map((m) => m.text)).toEqual(ROHAN.friend);
    expect(['none', 'watch']).toContain(view.pattern.risk);
    expect((await home(mum)).alerts).toEqual([]);
  });
  it('as a stranger ends in an alert that is marked as practice', async () => {
    const { mum, asha, child } = await family();
    const { id } = await asha.call<{ id: string }>('demoAdd');
    expect((await asha.call<{ id: string }>('demoAdd')).id).toBe(id);
    for (const _ of ROHAN.stranger) await asha.call('demoSay', { id, as: 'stranger' });
    const alerts = (await home(mum)).alerts;
    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts.every((a) => a.practice)).toBe(true);
    expect(JSON.stringify(alerts)).not.toMatch(/Rohan|photo pathau/);
    // Practice is counted, so that the report can be tried, and is marked.
    await mum.call('plan', { plan: 'premium', safe: false });
    const week = await mum.call<WeekReport>('week', { id: child.id });
    expect(week.received).toBeGreaterThan(0);
    expect(week.practice).toBe(true);
    await asha.call('demoSay', { id, again: true });
    expect((await asha.call<ThreadView>('thread', { id })).messages).toEqual([]);
  });
  it('a photo request after an early alert is added to that alert, which is unread again', async () => {
    const { mum, asha } = await family();
    const { id } = await asha.call<{ id: string }>('demoAdd');
    const say = (text: string) => asha.call('demoSay', { id, text });
    for (const t of ['timi aru vanda dherai mature chau', 'hamro kura kasailai nabhana hai', 'timro mummy le timilai bujhdaina, ma matra bujhchu']) await say(t);
    const [early] = (await home(mum)).alerts;
    expect(early.risk).toBe('strong');
    expect(early.seen).not.toContain('photos');
    await mum.call('alertRead', { id: early.id });
    await say('euta private photo pathau na');
    const later = (await home(mum)).alerts;
    expect(later).toHaveLength(1);
    expect(later[0].seen).toContain('photos');
    expect(later[0].read).toBeUndefined();
  });
  it('answers, says your own words, and obeys only his owner', async () => {
    const { mum, asha } = await family();
    const { id } = await asha.call<{ id: string }>('demoAdd');
    await asha.call('send', { id, text: 'hi' });
    await asha.call('demoSay', { id, text: 'Test words' });
    expect((await asha.call<ThreadView>('thread', { id })).messages.map((m) => m.text)).toEqual(['hi', chatBack('hi', 1), 'Test words']);
    expect(await fault(mum.call('demoSay', { id, as: 'friend' }))).toBe('forbidden');
    expect(await fault(mum.call('contactAdd', { username: 'rohan_demo' }))).toBe('none'); // No hint that nobody has the name.
    expect((await home(mum)).contacts.some((c) => c.demo)).toBe(false);
    expect(await fault(pageService()().call('signup', { name: 'X', username: 'rohan_demo', born: '1990-01', proof: P('c') }))).toBe('taken');
  });
});

describe('staying signed in', () => {
  it('renews the session on use, and ends it after 90 days without a visit', async () => {
    let now = Date.UTC(2026, 11, 26);
    const c = pageService({ now: () => now })();
    await c.call('signup', { name: 'Mina', username: 'mina', born: '1985-04', proof: P('a') });
    for (let i = 0; i < 6; i++) { now += 60 * DAY; expect(await fault(home(c))).toBe('none'); }
    now += 91 * DAY;
    expect(await fault(home(c))).toBe('auth');
  });
  it('a copy without a server comes back signed in, and signing out is kept too', async () => {
    let kept: Saved | null = null;
    const keeper = { read: async () => kept, write: async (s: Saved) => { kept = structuredClone(s); }, watch: () => {} };
    const first = pageService({ keeper })();
    await first.call('signup', { name: 'Mina', username: 'mina', born: '1985-04', proof: P('a') });
    await first.call('demoAdd');
    await new Promise((r) => setTimeout(r, 700));
    const second = pageService({ keeper, saved: kept })();
    const h = await home(second);
    expect([h.me.name, h.contacts[0].name]).toEqual(['Mina', 'Rohan']);
    await second.call('logout');
    await new Promise((r) => setTimeout(r, 20));
    expect(await fault(home(pageService({ saved: kept })()))).toBe('auth');
  });
});

describe('tools', () => {
  it('every tool sits under one plan, and opens a page or a part of the parent portal that exists', () => {
    const more = readFileSync('src/pages/More.tsx', 'utf8');
    const inside = /const INSIDE = \[(.*)\]/.exec(more)![1];
    const app = readFileSync('src/app.tsx', 'utf8');
    expect(MORE.groups.map((g) => g.id)).toEqual(['free', 'premium', 'family', 'safe']);
    for (const g of MORE.groups) for (const t of g.items) if (!inside.includes(`'${t.id}'`)) expect(app).toMatch(new RegExp(`\\n  ${t.id}: \\{ title|page [!=]== '${t.id}'`));
  });
  it('reads a profile: one demand outweighs a nice picture', () => {
    const good = PROFILE.questions.map((q) => (q.bad === 'yes' ? 'no' : 'yes'));
    expect(judgeProfile(good)).toBe('fine');
    expect(judgeProfile(good.map((a, i) => (i === 6 ? 'yes' : a)))).toBe('stop');
    expect(judgeProfile(good.map((a, i) => (i === 0 ? 'no' : a)))).toBe('careful');
  });
  it('writes the message to a parent in three languages', () => {
    for (const l of ['en', 'ne', 'rn'] as const) for (const t of TELL.things) expect(message('mum', t.id, ['listen', 'phone'], l)).toContain(t.say[l]);
    expect(message('dad', 'photo', [], 'rn')).toMatch(/^Buwa, /);
  });
});
