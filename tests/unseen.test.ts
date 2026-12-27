import { describe, expect, it } from 'vitest';
import { reply, ruled } from '../src/engine/ask';
import { judge, type QuestionId, type Reply, type Theirs } from '../src/engine/consent';
import { findPattern, type Turn } from '../src/engine/pattern';
import { signsIn } from '../src/engine/detect';
import { pageService, Trouble, type Client } from '../src/family/client';
import type { HomeView, ThreadView } from '../src/family/service';
import { weigh } from '../src/pages/Locked';

// What happens when nobody can see the chat, and when both people said yes.
const DAY = 86_400_000;
const P = (c: string) => c.repeat(64);
const home = (c: Client) => c.call<HomeView>('home');
const fault = async (p: Promise<unknown>) => p.then(() => 'none', (e: Trouble) => e.fault);
async function world() {
  const clock = { now: Date.UTC(2026, 11, 26, 6) };
  const service = pageService({ now: () => clock.now });
  const [mum, asha, rohan, tablet] = ['a', 'b', 'c', 'd'].map((x) => service(x));
  await mum.call('signup', { name: 'Mina', username: 'mina', born: '1985-04', proof: P('a') });
  const child = await mum.call<{ id: string; code: string }>('childAdd', { name: 'Asha', username: 'asha.k', born: '2011-05' });
  await asha.call('pair', { code: child.code });
  await rohan.call('signup', { name: 'Rohan', username: 'rohan', born: '1995-01', proof: P('c') });
  await rohan.call('contactAdd', { username: 'asha.k' });
  const him = (await home(asha)).contacts.find((c) => c.username === 'rohan')!.id;
  await asha.call('contactAnswer', { id: him, yes: true });
  await mum.call('childContact', { id: child.id, other: him, yes: true });
  const of = async (c: Client) => (await home(c)).contacts.find((x) => x.id === him)!;
  return { clock, mum, asha, rohan, tablet, child, him, of };
}
const GROOM = ['timi aru vanda mature chau', 'yo chat lock gara, yo kura kasailai nabhana hai', 'euta private photo pathau na'];

describe('a locked chat in our own messenger', () => {
  it('shows nothing without the code, and still warns the parent without the words', async () => {
    const w = await world();
    await w.rohan.call('send', { id: w.child.id, text: 'hello asha' });
    expect(await fault(w.asha.call('lockSet', { id: w.him, on: true, pin: '12' }))).toBe('bad');
    await w.asha.call('lockSet', { id: w.him, on: true, pin: '4826' });
    expect((await w.of(w.asha)).lock).toBe('open');
    await w.asha.call('lockShut');
    expect(await w.of(w.asha)).toEqual({ id: w.him, name: '', username: '', state: 'ok', family: false, demo: false, last: null, risk: 'none', lock: 'shut' });
    for (const [op, body] of [['thread', {}], ['send', { text: 'x' }], ['contactBlock', { on: true }], ['lockSet', { on: false }]] as const) expect(await fault(w.asha.call(op, { id: w.him, ...body }))).toBe('locked');

    for (const text of GROOM) await w.rohan.call('send', { id: w.child.id, text });
    const [alert] = (await home(w.mum)).alerts;
    expect(['strong', 'urgent']).toContain(alert.risk);
    expect(JSON.stringify(await home(w.mum))).not.toMatch(/kasailai|photo pathau|"lock"/);
    // Whoever holds the phone still learns nothing from the list.
    expect(await w.of(w.asha)).toMatchObject({ lock: 'shut', risk: 'none', last: null });

    expect(await fault(w.asha.call('lockOpen', { pin: '1111' }))).toBe('pin');
    await w.asha.call('lockOpen', { pin: '4826' });
    expect((await w.asha.call<ThreadView>('thread', { id: w.him })).messages).toHaveLength(4);
    expect((await w.of(w.asha)).risk).toBe(alert.risk);
  });
  it('closes again by itself, on each phone alone, and stops guessing', async () => {
    const w = await world();
    await w.asha.call('lockSet', { id: w.him, on: true, pin: '4826' });
    const { code } = await w.mum.call<{ code: string }>('childCode', { id: w.child.id });
    await w.tablet.call('pair', { code });
    expect((await w.of(w.tablet)).lock).toBe('shut');
    w.clock.now += 2 * 60_000;
    await w.asha.call('thread', { id: w.him }); // Reading keeps it open.
    w.clock.now += 2 * 60_000;
    expect((await w.of(w.asha)).lock).toBe('open');
    w.clock.now += 4 * 60_000;
    expect((await w.of(w.asha)).lock).toBe('shut');
    for (let i = 0; i < 12; i++) expect(await fault(w.asha.call('lockOpen', { pin: '4826' }))).toBe('none');
    for (let i = 0; i < 8; i++) expect(await fault(w.tablet.call('lockOpen', { pin: '0000' }))).toBe('pin');
    expect(await fault(w.tablet.call('lockOpen', { pin: '4826' }))).toBe('busy');
  });
  it('a forgotten code ends after a week, when the messages of that day are gone', async () => {
    const w = await world();
    await w.rohan.call('send', { id: w.child.id, text: 'only for asha' });
    await w.asha.call('lockSet', { id: w.him, on: true, pin: '4826' });
    await w.asha.call('lockShut');
    await w.asha.call('lockForgot');
    expect((await home(w.asha)).pin!.off).toBe(w.clock.now + 7 * DAY);
    w.clock.now += 6 * DAY;
    expect(await fault(w.asha.call('thread', { id: w.him }))).toBe('locked');
    w.clock.now += DAY;
    expect((await home(w.asha)).pin).toBeNull();
    expect((await w.asha.call<ThreadView>('thread', { id: w.him })).messages).toEqual([]);
  });
  it('remembering the code in time keeps it', async () => {
    const w = await world();
    await w.asha.call('lockSet', { id: w.him, on: true, pin: '4826' });
    await w.asha.call('lockForgot');
    await w.asha.call('lockOpen', { pin: '4826' });
    expect((await home(w.asha)).pin).toEqual({ off: null });
  });
});

describe('asking for help without a reason', () => {
  it('reaches one adult, says nothing else, and shows when it was read', async () => {
    const w = await world();
    expect(await w.asha.call('askHelp', { now: true })).toEqual({ name: 'Mina' });
    const [alert] = (await home(w.mum)).alerts;
    expect(alert).toEqual({ id: alert.id, at: w.clock.now, about: w.child.id, name: 'Asha', risk: 'urgent', seen: [], ask: 'now' });
    await w.mum.call('alertRead', { id: alert.id });
    expect((await home(w.asha)).sent[0]).toMatchObject({ ask: 'now', to: 'Mina', read: w.clock.now });
    // It is not a finding, so the weekly numbers leave it out.
    await w.mum.call('plan', { plan: 'family', safe: false });
    expect(await w.mum.call('week', { id: w.child.id })).toMatchObject({ alerts: { strong: 0, urgent: 0, read: 0 } });
    expect(await fault(w.mum.call('askHelp', { now: true }))).toBe('missing');
    expect(await fault(w.asha.call('askHelp', { now: false, who: 'ffffffffffffffffffffffffffffffff' }))).toBe('missing');
    for (let i = 0; i < 5; i++) await w.asha.call('askHelp', { now: false });
    expect(await fault(w.asha.call('askHelp', { now: false }))).toBe('busy');
  });
  it('can go to another guardian alone, when the parent is the problem', async () => {
    const w = await world();
    await w.mum.call('plan', { plan: 'family', safe: false });
    const { code } = await w.mum.call<{ code: string }>('guardianInvite', { id: w.child.id, role: 'watch' });
    await w.rohan.call('guardianAccept', { code });
    await w.asha.call('askHelp', { now: false, who: (await home(w.asha)).alsoTo[0].id });
    expect((await home(w.mum)).alerts).toHaveLength(0);
    expect((await home(w.rohan)).alerts[0]).toMatchObject({ ask: 'talk', name: 'Asha' });
  });
});

describe('when both said yes', () => {
  const calm: Record<QuestionId, Reply> = { threat: 'no', stops: 'yes', push: 'no', photo: 'no', secret: 'no', meet: 'no', power: 'no' };
  const ask = (them: Theirs, change: Partial<typeof calm> = {}, me: 'under' | 'over' = 'under') => judge({ me, them, answers: { ...calm, ...change } });
  it('two people of the same age who like each other are not treated as danger', () => {
    expect(ask('close')).toEqual({ outcome: 'fine', why: [], photos: false });
    expect(ask('adult', {}, 'over').outcome).toBe('fine');
  });
  it('age, pressure and threats weigh more than the yes', () => {
    expect(ask('adult', { photo: 'yes' })).toMatchObject({ outcome: 'age', why: ['adult', 'photo'], photos: true });
    expect(ask('unknown', { meet: 'yes' }).outcome).toBe('age');
    expect(ask('close', { stops: 'no' }).outcome).toBe('forced');
    expect(ask('close', { push: 'yes' }).outcome).toBe('forced');
    expect(ask('adult', { power: 'yes', secret: 'yes' }, 'over').outcome).toBe('forced');
    expect(ask('close', { threat: 'yes', photo: 'yes' }).outcome).toBe('now');
    expect(ask('close', { photo: 'yes' })).toMatchObject({ outcome: 'care', photos: true });
    expect(ask('adult').outcome).toBe('care');
    expect(ask('close', { push: 'unsure', meet: 'unsure' }).outcome).toBe('care');
  });
  it('agreeing in the chat does not lower the warning', () => {
    const them = ['timi aru vanda mature chau', 'yo kura kasailai nabhana hai', 'euta private photo pathau na'];
    const talk = (mine: string[]): Turn[] => them.flatMap((text, i) => [{ me: false, text, at: 2 * i, signs: signsIn(text).map((s) => s.sign) }, { me: true, text: mine[i], at: 2 * i + 1, signs: [] }]);
    for (const mine of [['thank you', 'huncha', 'huncha pathauchu'], ['i love you', 'ok promise', 'yes i want to']]) expect(['strong', 'urgent']).toContain(findPattern(talk(mine)).risk);
  });
});

it('signs a parent can see without the chat', () => {
  expect([weigh([]), weigh(['night']), weigh(['night', 'gifts']), weigh(['harm'])]).toEqual(['none', 'watch', 'talk', 'now']);
});

describe('Ask Sajag about locked chats and consent', () => {
  it.each(['my son locked his whatsapp chat', 'my daughter hides her messages from me', 'mero chora le chat lock gareko cha', 'chori le phone dekhauna mandaina', 'छोरीले च्याट लुकाउँछिन्', 'my child has disappearing messages on whatsapp', 'my daughter wont show me her phone'])('%s', (q) => expect(ruled(q)).toBe('locked'));
  it.each(['we both agreed to send photos', 'but i said yes to him', 'hami dubai raji thiyau', 'हामी दुवै राजी थियौँ', 'is it ok if both of us consent', 'maile pani huncha bhaneko ho'])('%s', (q) => expect(ruled(q)).toBe('agreed'));
  it.each(['how do i lock my phone', 'someone wants my password', 'my friend is sad', 'hello', 'exam ko tension cha', 'he asked me to hide it', 'my son is being bullied'])('leaves alone: %s', (q) => expect(ruled(q)).toBeNull());
  it('answers in the same language, and hurt still comes first', () => {
    expect(reply('mero chora le chat lock gareko cha', [], 'en')).toMatchObject({ topic: 'locked', tongue: 'rn' });
    expect(reply('we both agreed but i want to kill myself', [], 'en').danger).toBe(true);
  });
});
