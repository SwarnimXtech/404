import { describe, expect, it } from 'vitest';
import { pageService, type Client, type Trouble } from '../src/family/client';
import { MemoryStore } from '../src/family/store';
import { Family, UNANSWERED, type HomeView, type NoteKind, type Plan, type ThreadView, type WeekReport } from '../src/family/service';
import { codeAt, stepOf } from '../src/family/totp';
import { signature } from '../worker/push';
import { gaveIn, saysYes } from '../src/engine/assent';
import { alike } from '../src/engine/alike';

const P = (c: string) => c.repeat(64);
const HOUR = 3600_000;
const home = (c: Client) => c.call<HomeView>('home');
const fault = async (p: Promise<unknown>) => p.then(() => 'none', (e: Trouble) => e.fault);
const NIGHT = Date.UTC(2026, 11, 26, 17); // 22:45 in Nepal
const GROOM = ['timi aru vanda mature chau', 'yo kura kasailai nabhana hai', 'euta private photo pathau na'];

async function world(start = NIGHT) {
  const clock = { now: start };
  const service = pageService({ now: () => clock.now });
  const [mum, asha, rohan, uncle] = ['a', 'b', 'c', 'd'].map((x) => service(x));
  await mum.call('signup', { name: 'Mina', username: 'mina', born: '1985-04', proof: P('a') });
  const child = await mum.call<{ id: string; code: string }>('childAdd', { name: 'Asha', username: 'asha.k', born: '2011-05' });
  await asha.call('pair', { code: child.code });
  await rohan.call('signup', { name: 'Rohan', username: 'rohan', born: '1995-01', proof: P('c') });
  await uncle.call('signup', { name: 'Hari', username: 'hari', born: '1980-01', proof: P('d') });
  const idOf = async (who: Client, username: string) => (await home(who)).contacts.find((c) => c.username === username)!.id;
  await rohan.call('contactAdd', { username: 'asha.k' });
  const toRohan = await idOf(asha, 'rohan');
  await asha.call('contactAnswer', { id: toRohan, yes: true });
  await mum.call('childContact', { id: child.id, other: toRohan, yes: true });
  const say = (who: Client, id: string, text: string) => who.call('send', { id, text });
  const thread = () => asha.call<ThreadView>('thread', { id: toRohan });
  return { clock, service, mum, asha, rohan, uncle, child, toRohan, say, thread };
}

describe('plans', () => {
  it('keeps every alert free and refuses only the extras', async () => {
    const w = await world();
    for (const t of GROOM) await w.say(w.rohan, w.child.id, t);
    expect((await home(w.mum)).alerts).toHaveLength(1);
    const id = w.child.id;
    expect(await Promise.all([fault(w.mum.call('week', { id })), fault(w.mum.call('childQuiet', { id, from: 22, to: 6, zone: 345 })), fault(w.mum.call('guardianInvite', { id, role: 'watch' }))])).toEqual(['plan', 'plan', 'plan']);
    expect([await fault(w.asha.call('plan', { plan: 'premium', safe: false })), await fault(w.asha.call('week'))]).toEqual(['forbidden', 'plan']);
  });
  it('turns the extras off again when the plan ends', async () => {
    const w = await world();
    await w.mum.call('plan', { plan: 'premium', safe: false });
    await w.mum.call('childQuiet', { id: w.child.id, from: 22, to: 6, zone: 345 });
    expect((await home(w.asha)).quietUntil).not.toBeNull();
    await w.mum.call('plan', { plan: 'free', safe: false });
    expect((await home(w.asha)).quietUntil).toBeNull();
    await w.say(w.rohan, w.child.id, 'hi');
    expect((await w.thread()).messages).toHaveLength(1);
  });
});

describe('quiet hours', () => {
  it('hold messages from outside the family until morning, but check and alert at once', async () => {
    const w = await world(NIGHT - 2 * HOUR);
    await w.mum.call('plan', { plan: 'premium', safe: false });
    await w.mum.call('childQuiet', { id: w.child.id, from: 22, to: 6, zone: 345 });
    await w.say(w.rohan, w.child.id, 'evening');
    w.clock.now = NIGHT;
    for (const t of GROOM) await w.say(w.rohan, w.child.id, t);
    const before = await home(w.asha);
    expect(new Date(before.quietUntil!).toISOString()).toBe('2026-12-27T00:15:00.000Z'); // 06:00 in Nepal
    expect(before.contacts.find((c) => c.username === 'rohan')!.last!.text).toBe('evening');
    expect((await w.thread()).messages.map((m) => m.text)).toEqual(['evening']);
    expect((await home(w.mum)).alerts).toHaveLength(1);
    await w.say(w.mum, w.child.id, 'suta aba');
    expect((await home(w.asha)).contacts.find((c) => c.username === 'mina')!.last!.text).toBe('suta aba');
    // The sender sees nothing unusual.
    expect((await w.rohan.call<ThreadView>('thread', { id: w.child.id })).messages).toHaveLength(4);
    w.clock.now = before.quietUntil!;
    const after = await home(w.asha);
    expect(after.quietUntil).toBeNull();
    expect(after.contacts.find((c) => c.username === 'rohan')!.last).toMatchObject({ text: GROOM[2], read: false });
    expect((await w.thread()).messages).toHaveLength(4);
  });
  it('refuses odd hours', async () => {
    const w = await world();
    await w.mum.call('plan', { plan: 'premium', safe: false });
    for (const q of [{ from: 5, to: 5, zone: 0 }, { from: 24, to: 5, zone: 0 }, { from: 1.5, to: 5, zone: 0 }, { from: 1, to: 5, zone: 9999 }, { from: '1', to: 5, zone: 0 }])
      expect(await fault(w.mum.call('childQuiet', { id: w.child.id, ...q }))).toBe('bad');
  });
});

const kinds = async (c: Client) => (await home(c)).notes.map((n) => n.kind);
const plan = (c: Client, p: Plan, safe = false) => c.call('plan', { plan: p, safe });
async function helper(w: Awaited<ReturnType<typeof world>>, role: 'watch' | 'manage' = 'watch') {
  await plan(w.mum, 'family');
  const { code } = await w.mum.call<{ code: string }>('guardianInvite', { id: w.child.id, role });
  await w.uncle.call('guardianAccept', { code });
}

describe('guardians', () => {
  it('are for the Family plan only', async () => {
    const w = await world();
    await plan(w.mum, 'premium');
    expect(await fault(w.mum.call('guardianInvite', { id: w.child.id, role: 'watch' }))).toBe('plan');
  });
  it('get the same alerts, are shown to the child, and do only what the parent allows', async () => {
    const w = await world();
    const id = w.child.id;
    await plan(w.mum, 'family');
    const { code } = await w.mum.call<{ code: string }>('guardianInvite', { id, role: 'watch' });
    expect(await fault(w.mum.call('guardianAccept', { code }))).toBe('code');
    expect(await fault(w.asha.call('guardianAccept', { code }))).toBe('forbidden');
    expect(await w.uncle.call('guardianAccept', { code })).toEqual({ name: 'Asha' });
    expect(await fault(w.rohan.call('guardianAccept', { code }))).toBe('code');
    for (const t of GROOM) await w.say(w.rohan, id, t);
    const [parent, second, child] = await Promise.all([home(w.mum), home(w.uncle), home(w.asha)]);
    expect([parent.alerts.length, second.alerts.length, child.sent.length]).toEqual([1, 1, 1]);
    expect(JSON.stringify(second)).not.toContain('Rohan');
    expect([parent.children[0].guardians[0].name, child.alsoTo[0].name, second.helping[0].name, second.helping[0].role]).toEqual(['Hari', 'Hari', 'Asha', 'watch']);
    for (const op of ['childCode', 'childEnter', 'childRemove']) expect(await fault(w.uncle.call(op, { id })), op).toBe('forbidden');
    expect(await fault(w.uncle.call('childQuiet', { id, from: 22, to: 6, zone: 345 }))).toBe('forbidden');
    expect(await fault(w.uncle.call('week', { id }))).toBe('none');
    expect(await fault(w.rohan.call('guardianRemove', { id }))).toBe('forbidden');
    const who = parent.children[0].guardians[0].id;
    expect(await fault(w.uncle.call('guardianRole', { id, who, role: 'manage' }))).toBe('forbidden');
    await w.mum.call('guardianRole', { id, who, role: 'manage' });
    expect(await fault(w.uncle.call('childQuiet', { id, from: 22, to: 6, zone: 345 }))).toBe('none');
    for (const op of ['childCode', 'childEnter', 'childRemove']) expect(await fault(w.uncle.call(op, { id })), op).toBe('forbidden');
    await w.uncle.call('guardianRemove', { id });
    expect([(await home(w.uncle)).alerts, (await home(w.uncle)).helping, (await home(w.asha)).alsoTo]).toEqual([[], [], []]);
  });
  it('stop at four besides the parent', async () => {
    const w = await world();
    await plan(w.mum, 'family');
    const add = async (n: number) => {
      const c = w.service(`g${n}`);
      await c.call('signup', { name: `Guard ${n}`, username: `guard${n}`, born: '1980-01', proof: P('e') });
      const { code } = await w.mum.call<{ code: string }>('guardianInvite', { id: w.child.id, role: 'watch' });
      await c.call('guardianAccept', { code });
    };
    for (let n = 1; n <= 4; n++) await add(n);
    expect(await fault(add(5))).toBe('limit');
    expect((await home(w.mum)).children[0].guardians).toHaveLength(4);
  });
  it('leave nothing behind when an account is deleted', async () => {
    const w = await world();
    await helper(w);
    await w.uncle.call('remove', { proof: P('d') });
    expect((await home(w.mum)).children[0].guardians).toEqual([]);
    for (const t of GROOM) await w.say(w.rohan, w.child.id, t);
    expect((await home(w.mum)).alerts).toHaveLength(1);
  });
  it('look after an alert together, and the child sees that someone is helping', async () => {
    const w = await world();
    await helper(w);
    for (const t of GROOM) await w.say(w.rohan, w.child.id, t);
    const [alert] = (await home(w.uncle)).alerts;
    await w.uncle.call('care', { id: alert.id, state: 'taken', note: 'I will call her tonight' });
    const seen = (await home(w.mum)).alerts[0].care!;
    expect(seen).toMatchObject({ state: 'taken', name: 'Hari', notes: [{ name: 'Hari', text: 'I will call her tonight' }] });
    expect(await kinds(w.mum)).toContain('case');
    const child = await home(w.asha);
    expect(child.sent[0].care).toMatchObject({ state: 'taken', name: 'Hari' });
    expect(JSON.stringify(child)).not.toContain('tonight'); // Notes between adults stay between adults.
    expect(await fault(w.rohan.call('care', { id: alert.id, state: 'done' }))).not.toBe('none');
    await w.mum.call('care', { id: alert.id, state: 'done' });
    expect((await home(w.uncle)).alerts[0].care).toMatchObject({ state: 'done', name: 'Mina' });
  });
});

describe('an urgent alert that nobody opens', () => {
  const threat = 'photo pathau natra timro sabai photo school group ma halidinchu';
  it('goes out again to everyone after ten minutes, once', async () => {
    const w = await world();
    await helper(w);
    for (const t of [...GROOM, threat]) await w.say(w.rohan, w.child.id, t);
    expect((await home(w.mum)).alerts.some((a) => a.risk === 'urgent')).toBe(true);
    expect(await kinds(w.uncle)).not.toContain('unanswered');
    w.clock.now += UNANSWERED + 1000;
    await home(w.asha);
    for (const c of [w.mum, w.uncle]) expect((await kinds(c)).filter((k) => k === 'unanswered')).toHaveLength(1);
    w.clock.now += UNANSWERED + 1000;
    expect((await kinds(w.mum)).filter((k) => k === 'unanswered')).toHaveLength(1);
  });
  it('stays quiet when somebody opened it', async () => {
    const w = await world();
    await helper(w);
    for (const t of [...GROOM, threat]) await w.say(w.rohan, w.child.id, t);
    for (const a of (await home(w.mum)).alerts) await w.mum.call('alertRead', { id: a.id });
    w.clock.now += UNANSWERED + 1000;
    expect(await kinds(w.uncle)).not.toContain('unanswered');
  });
});

describe('notices', () => {
  const only = async (c: Client, k: NoteKind) => (await home(c)).notes.filter((n) => n.kind === k);
  it('ask every evening whether any chat was suspicious, with the real number', async () => {
    const w = await world(Date.UTC(2026, 11, 26, 9)); // 14:45 in Nepal
    for (const t of GROOM) await w.say(w.rohan, w.child.id, t);
    expect(await only(w.mum, 'today')).toHaveLength(0);
    expect((await home(w.mum)).today[0]).toMatchObject({ got: 3, risky: 1, alerts: 1 });
    w.clock.now = Date.UTC(2026, 11, 26, 15);
    expect(await only(w.mum, 'today')).toMatchObject([{ n: 1 }]);
    expect(await only(w.asha, 'today')).toMatchObject([{ n: 1 }]);
    await home(w.mum);
    expect(await only(w.mum, 'today')).toHaveLength(1);
    w.clock.now += 24 * HOUR;
    expect((await only(w.mum, 'today')).map((n) => n.n).sort()).toEqual([0, 1]);
    await w.mum.call('notices', { on: false });
    w.clock.now += 24 * HOUR;
    expect(await only(w.mum, 'today')).toHaveLength(2);
    await w.mum.call('notesSeen');
    expect((await home(w.mum)).notes.every((n) => !n.fresh)).toBe(true);
  });
  it('remind only the child after a yes to something risky', async () => {
    const w = await world();
    await w.say(w.rohan, w.child.id, GROOM[2]);
    await w.say(w.asha, w.toRohan, 'hunchha');
    expect(await only(w.asha, 'yes')).toMatchObject([{ sign: 'sexual' }]);
    expect(await only(w.mum, 'yes')).toHaveLength(0);
    expect((await w.thread()).yes).toBe('sexual');
    expect((await w.rohan.call<ThreadView>('thread', { id: w.child.id })).yes).toBeFalsy();
  });
  it('tell apart a yes from a no and from small talk', () => {
    for (const t of ['ok', 'hunchha', 'yes i will', 'ठीक छ', 'okay pathauchu']) expect(saysYes(t), t).toBe(true);
    for (const t of ['no', 'hudaina', 'ok but why', 'okra is tasty', 'yesterday was fun', 'हुँदैन']) expect(saysYes(t), t).toBe(false);
    expect(gaveIn([{ me: false, text: 'khana khayau?', signs: [] }, { me: true, text: 'ok', signs: [] }])).toBeNull();
  });
  it('say that a family word came up, once a day, without the word or the message', async () => {
    const w = await world();
    await plan(w.mum, 'premium');
    await w.mum.call('childWords', { id: w.child.id, words: ['Baneshwor'] });
    await w.say(w.asha, w.toRohan, 'ma baneshwor ma baschu');
    await w.say(w.rohan, w.child.id, 'baneshwor kaha?');
    expect(await only(w.mum, 'word')).toHaveLength(1);
    expect(await only(w.asha, 'word')).toHaveLength(1);
    expect(JSON.stringify((await home(w.mum)).notes)).not.toMatch(/baneshwor|rohan/i);
    expect((await home(w.asha)).me.words).toEqual(['Baneshwor']);
    expect(await fault(w.mum.call('childWords', { id: w.child.id, words: Array.from({ length: 11 }, (_, i) => `word${i}`) }))).not.toBe('none');
  });
});

describe('the security add-on', () => {
  it('asks for six digits, and a used code never works twice', async () => {
    const w = await world();
    expect(await fault(w.mum.call('totpStart'))).toBe('plan');
    await plan(w.mum, 'free', true);
    const { secret } = await w.mum.call<{ secret: string }>('totpStart');
    const digits = () => codeAt(secret, stepOf(w.clock.now));
    expect(await fault(w.mum.call('totpOn', { digits: '000000' }))).toBe('digits');
    await w.mum.call('totpOn', { digits: await digits() });
    const other = w.service('z');
    const enter = (more = {}) => other.call('login', { username: 'mina', proof: P('a'), ...more });
    expect(await fault(enter())).toBe('totp');
    expect(await fault(enter({ digits: await digits() }))).toBe('digits');
    w.clock.now += 60_000;
    expect(await fault(enter({ digits: await digits(), device: 'Firefox on Linux' }))).toBe('none');
    expect((await home(w.mum)).notes.find((n) => n.kind === 'signin')).toMatchObject({ device: 'Firefox on Linux' });
    expect(JSON.stringify(await home(w.mum))).not.toContain(secret);
    // Ending the add-on must not lock anyone out or quietly drop the second step.
    await plan(w.mum, 'free', false);
    expect(await fault(w.mum.call('totpOff', { proof: P('b') }))).toBe('wrong');
    expect(await fault(w.mum.call('totpOff', { proof: P('a') }))).toBe('none');
  });
  it('matches the published test values for authenticator apps', async () => {
    const key = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; // RFC 6238, appendix B, SHA-1
    expect([await codeAt(key, stepOf(59_000)), await codeAt(key, stepOf(1111111109_000)), await codeAt(key, stepOf(20000000000_000))]).toEqual(['287082', '081804', '353130']);
  });
  it('lists devices and signs one out', async () => {
    const w = await world();
    await plan(w.mum, 'free', true);
    const other = w.service('z');
    await other.call('login', { username: 'mina', proof: P('a'), device: 'Safari on iPhone' });
    const { devices } = await w.mum.call<{ devices: { id: string; name: string; here: boolean }[] }>('devices');
    expect(devices).toHaveLength(2);
    await w.mum.call('deviceOut', { id: devices.find((d) => d.name === 'Safari on iPhone')!.id });
    expect([await fault(home(other)), await fault(home(w.mum))]).toEqual(['auth', 'none']);
    await w.mum.call('outAll');
    expect(await fault(home(w.mum))).toBe('auth');
  });
  it('spots a copycat, and leaves ordinary names alone', async () => {
    const known = [{ id: '1', name: 'Sita Rai', username: 'sita.rai' }];
    for (const [name, username] of [['Sita Rai', 'xyz99'], ['S', 'sita_ra1'], ['S', 'sita.rai2']]) expect(alike({ id: '2', name, username }, known), username).toBe('Sita Rai');
    for (const [name, username] of [['Sita', 'sita_kc'], ['Ram', 'ramesh']]) expect(alike({ id: '2', name, username }, known), username).toBeNull();
  });
  it('accepts push addresses from real push services only', async () => {
    const w = await world();
    for (const endpoint of ['http://fcm.googleapis.com/x', 'https://evil.test/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com.evil.test/x', 5]) expect(await fault(w.mum.call('pushAdd', { endpoint })), String(endpoint)).toBe('bad');
    expect(await fault(w.mum.call('pushAdd', { endpoint: 'https://fcm.googleapis.com/fcm/send/abc' }))).toBe('none');
  });
  it('signs a push so that the push service can check it', async () => {
    const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const url = (b: Uint8Array | string) => Buffer.from(b as string, typeof b === 'string' ? 'base64' : undefined).toString('base64url');
    const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
    const pub = url(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey) as ArrayBuffer));
    const head = await signature({ public: pub, private: jwk.d!, contact: 'mailto:a@b.test' }, 'https://push.test/abc', 1e12);
    const [, body, sig] = /^vapid t=([\w-]+\.[\w-]+)\.([\w-]+), k=/.exec(head)!;
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, Buffer.from(sig, 'base64url'), new TextEncoder().encode(body))).toBe(true);
    expect(JSON.parse(Buffer.from(body.split('.')[1], 'base64url').toString())).toMatchObject({ aud: 'https://push.test' });
  });
  it('wakes phones whose app is closed, from the timer', async () => {
    const clock = { now: Date.UTC(2026, 11, 26, 9) };
    const rung: string[] = [];
    const family = new Family({ store: new MemoryStore(() => clock.now), now: () => clock.now, push: async (e) => (rung.push(e), true) });
    const { token } = await family.handle('signup', { name: 'Mina', username: 'mina', born: '1985-04', proof: P('a') }, { token: null, address: 'a' });
    await family.handle('pushAdd', { endpoint: 'https://fcm.googleapis.com/fcm/send/abc' }, { token: token!, address: 'a' });
    await family.tick();
    expect(rung).toEqual([]);
    clock.now += 6 * HOUR;
    await family.tick();
    await family.tick();
    expect(rung).toHaveLength(1);
  });
});

describe('copies of the page without a server', () => {
  it('merge newest changes, agree with each other, and never bring back what was deleted', async () => {
    let now = 1000;
    const [a, b] = [new MemoryStore(() => now), new MemoryStore(() => now)];
    await a.put('x', 1);
    b.merge(a.dump());
    now++;
    await b.del('x');
    await a.put('y', 2);
    a.merge(b.dump());
    b.merge(a.dump());
    expect([await a.get('x'), await b.get('x'), await a.get('y'), await b.get('y')]).toEqual([null, null, 2, 2]);
    now++;
    await a.put('z', 'a');
    await b.put('z', 'b');
    const [da, dbb] = [a.dump(), b.dump()];
    a.merge(dbb);
    b.merge(da);
    expect(await a.get('z')).toBe(await b.get('z'));
    expect(a.merge(b.dump())).toBe(false);
  });
});

describe('weekly report', () => {
  it('holds counts only, and is the same for parent and child', async () => {
    const w = await world();
    await w.mum.call('plan', { plan: 'premium', safe: false });
    for (const t of GROOM) await w.say(w.rohan, w.child.id, t);
    await w.say(w.asha, w.toRohan, 'hudaina');
    await w.say(w.mum, w.child.id, 'khana khayau?');
    const r = await w.mum.call<WeekReport>('week', { id: w.child.id });
    expect(r).toMatchObject({ name: 'Asha', people: 1, newPeople: 1, received: 3, sent: 1, alerts: { strong: 1, urgent: 0, read: 0 } });
    expect(r.days).toHaveLength(7);
    expect(r.month).toHaveLength(30);
    expect(r.month[29]).toMatchObject({ received: 3, flagged: 3 });
    expect(r.days[6]).toMatchObject({ received: 3, signs: 3 });
    expect(await w.asha.call('week')).toEqual(r);
    expect(JSON.stringify(r)).not.toMatch(/Rohan|rohan|photo pathau|nabhana/);
    expect(await fault(w.rohan.call('week', { id: w.child.id }))).toBe('forbidden');
    w.clock.now += 8 * 24 * HOUR;
    expect(await w.mum.call<WeekReport>('week', { id: w.child.id })).toMatchObject({ people: 0, received: 0 });
  });
});
