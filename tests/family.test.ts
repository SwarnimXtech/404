import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import type { D1Database } from '@cloudflare/workers-types';
import { describe, expect, it } from 'vitest';
import { signsIn } from '../src/engine/detect';
import { refuses } from '../src/engine/pattern';
import { pageService, stretch, Trouble, weak, type Client } from '../src/family/client';
import { ageOn, type HomeView, type ThreadView } from '../src/family/service';
import { MemoryStore, type Store } from '../src/family/store';
import { D1Store } from '../worker/d1';
import { SealedStore } from '../worker/seal';
import worker, { type Env } from '../worker/index';

/** A small stand-in for D1 on real SQLite, so the real SQL runs. */
function d1(): D1Database {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync('migrations/0001_family.sql', 'utf8'));
  const prepare = (sql: string, args: (string | number)[] = []) => ({
    bind: (...a: (string | number)[]) => prepare(sql, a),
    first: async (col?: string) => {
      const row = db.prepare(sql).get(...args) as Record<string, unknown> | undefined;
      return row ? (col ? row[col] : row) : null;
    },
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => db.prepare(sql).run(...args),
  });
  return { prepare } as unknown as D1Database;
}

const KEY = Buffer.alloc(32, 7).toString('base64');
const DAY = 86_400_000;
const START = Date.UTC(2026, 11, 26, 6);
const P = (c: string) => c.repeat(64);
const home = (c: Client) => c.call<HomeView>('home');
const fault = async (p: Promise<unknown>) => p.then(() => 'none', (e: Trouble) => e.fault);

async function world(review?: Parameters<typeof pageService>[0]) {
  const clock = { now: START };
  const service = pageService({ ...review, now: () => clock.now });
  const [mum, asha, rohan] = ['a', 'b', 'c'].map((x) => service(x));
  await mum.call('signup', { name: 'Mina', username: 'mina', born: '1985-04', proof: P('a') });
  const child = await mum.call<{ id: string; code: string }>('childAdd', { name: 'Asha', username: 'asha.k', born: '2011-05' });
  await asha.call('pair', { code: child.code });
  await rohan.call('signup', { name: 'Rohan', username: 'rohan', born: '1995-01', proof: P('c') });
  const idOf = async (who: Client, username: string) => (await home(who)).contacts.find((c) => c.username === username)!.id;
  const meet = async () => {
    await rohan.call('contactAdd', { username: 'asha.k' });
    await asha.call('contactAnswer', { id: await idOf(asha, 'rohan'), yes: true });
    await mum.call('childContact', { id: child.id, other: (await home(mum)).children[0].asks[0].id, yes: true });
  };
  return { service, clock, mum, asha, rohan, child, idOf, meet };
}
const GROOM = ['timi aru vanda mature chau', 'yo kura kasailai nabhana hai', 'euta private photo pathau na'];

for (const [name, make] of [['memory', (n: () => number) => new MemoryStore(n)], ['D1', (n: () => number) => new D1Store(d1(), n)], ['sealed D1', (n: () => number) => new SealedStore(new D1Store(d1(), n), KEY)]] as [string, (n: () => number) => Store][]) {
  it(`${name} store: single use, expiry, order, prefixes and counting`, async () => {
    let now = 1000;
    const s = make(() => now);
    await s.put('code:1', 'x', 2000);
    expect(await s.take('code:1')).toBe('x');
    expect(await s.take('code:1')).toBeNull();
    expect([await s.add('n', 1, 1500), await s.add('n', 2)]).toEqual([true, false]);
    for (const k of ['m:2', 'm:1', 'm:3', 'mm:9', "m:' OR 1=1 --"]) await s.put(k, k);
    expect((await s.list('m:', 2)).map((x) => x.key)).toEqual(['m:2', 'm:3']);
    await s.delPrefix('m:');
    expect(await s.get('mm:9')).toBe('mm:9');
    expect([await s.hit('h', 500), await s.hit('h', 500)]).toEqual([1, 2]);
    now = 1600;
    expect([await s.get('n'), await s.add('n', 3), await s.hit('h', 500)]).toEqual([null, true, 1]);
  });
}

describe('accounts', () => {
  it('works out age and keeps under-18s from opening an account', async () => {
    expect([ageOn('2008-12', START), ageOn('2008-11', START), ageOn('2009-01', START)]).toEqual([17, 18, 17]);
    const c = pageService({ now: () => START })();
    expect(await fault(c.call('signup', { name: 'A', username: 'kid', born: '2010-01', proof: P('a') }))).toBe('young');
  });
  it('stretches passwords and refuses weak ones', async () => {
    const a = await stretch('Mina', 'four quiet yaks');
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await stretch(' mina', 'four quiet yaks')).toBe(a);
    expect(await stretch('rohan', 'four quiet yaks')).not.toBe(a);
    expect([weak('short', 'x'), weak('password123', 'x'), weak('minamina12', 'mina'), weak('1111111111', 'x'), weak('four quiet yaks', 'mina')]).toEqual([true, true, true, true, false]);
  });
  it('gives the same answer for a wrong password and an unknown username, then slows guessing', async () => {
    const { service } = await world();
    const c = service('attacker');
    expect(await fault(c.call('login', { username: 'mina', proof: P('0') }))).toBe('wrong');
    expect(await fault(c.call('login', { username: 'nobody', proof: P('0') }))).toBe('wrong');
    // A child's account has no password, so it can never be opened with one.
    expect(await fault(c.call('login', { username: 'asha.k', proof: P('0') }))).toBe('wrong');
    for (let i = 0; i < 5; i++) await fault(c.call('login', { username: 'mina', proof: P('0') }));
    expect(await fault(c.call('login', { username: 'mina', proof: P('a') }))).toBe('busy');
    expect(await fault(service('elsewhere').call('login', { username: 'mina', proof: P('a') }))).toBe('none');
  });
  it('recovers with the code once, and signs out every device', async () => {
    const service = pageService();
    const [c, other] = [service(), service()];
    const { recovery } = await c.call<{ recovery: string }>('signup', { name: 'M', username: 'mina', born: '1985-04', proof: P('a') });
    expect(await fault(other.call('recover', { username: 'mina', code: 'AAAAA-AAAAA-AAAAA-AAAAA', proof: P('d') }))).toBe('wrong');
    await other.call('recover', { username: 'mina', code: recovery.toLowerCase(), proof: P('d') });
    expect(await fault(home(c))).toBe('auth');
    expect(await fault(service().call('recover', { username: 'mina', code: recovery, proof: P('e') }))).toBe('wrong');
  });
  it('uses each child code once, for 15 minutes, and only the newest', async () => {
    const { service, clock, mum, child } = await world();
    expect(await fault(service().call('pair', { code: child.code }))).toBe('code');
    const fresh = async () => (await mum.call<{ code: string }>('childCode', { id: child.id })).code;
    const old = await fresh();
    const now = await fresh();
    expect(await fault(service().call('pair', { code: old }))).toBe('code');
    clock.now += 16 * 60_000;
    expect(await fault(service().call('pair', { code: now }))).toBe('code');
  });
  it('hands the account over at 18', async () => {
    const { clock, mum, asha, child, service } = await world();
    clock.now = Date.UTC(2029, 5, 2);
    await mum.call('login', { username: 'mina', proof: P('a') });
    expect(await fault(mum.call('childCode', { id: child.id }))).toBe('grown');
    expect((await home(mum)).children[0].adult).toBe(true);
    expect(await fault(home(asha))).toBe('auth'); // The 90-day session has long ended.
    void service;
  });
});

describe('who may do what', () => {
  it('lets a parent hand over this device, and not get back without a password', async () => {
    const { mum, rohan, child } = await world();
    expect(await fault(rohan.call('childEnter', { id: child.id }))).toBe('forbidden');
    await mum.call('childEnter', { id: child.id });
    expect((await home(mum)).me).toMatchObject({ name: 'Asha', child: true });
    expect(await fault(mum.call('childCode', { id: child.id }))).toBe('forbidden');
    await mum.call('login', { username: 'mina', proof: P('a') });
    expect((await home(mum)).me.name).toBe('Mina');
  });
  it('brings a parent back with four digits, only on that device and only after a few tries', async () => {
    const { service, clock, mum, asha, child } = await world();
    await mum.call('childEnter', { id: child.id, pin: '4821' });
    expect((await home(mum)).back).toEqual({ name: 'Mina', username: 'mina', pin: true });
    // Asha's own phone was never the parent's.
    expect((await home(asha)).back).toBeNull();
    expect(await fault(asha.call('parentBack', { pin: '4821' }))).toBe('missing');
    expect(await fault(mum.call('gateSet', { pin: '0000' }))).toBe('forbidden');
    expect(await fault(mum.call('parentBack', { pin: '1111' }))).toBe('pin');
    await mum.call('parentBack', { pin: '4821' });
    expect((await home(mum)).me).toMatchObject({ name: 'Mina', gate: true });
    // A second hand-over cannot quietly replace the code.
    await mum.call('childEnter', { id: child.id, pin: '1111' });
    for (let i = 0; i < 5; i++) expect(await fault(mum.call('parentBack', { pin: '1111' }))).toBe('pin');
    expect(await fault(mum.call('parentBack', { pin: '4821' }))).toBe('busy');
    clock.now += 16 * 60_000;
    await mum.call('parentBack', { pin: '4821' });
    // After a new password, an old hand-over no longer leads back.
    await mum.call('childEnter', { id: child.id });
    const other = service();
    await other.call('login', { username: 'mina', proof: P('a') });
    await other.call('outAll');
    expect(await fault(mum.call('parentBack', { pin: '4821' }))).toBe('missing');
    expect((await home(mum)).back).toBeNull();
  });
  it('shows the latest line and whether it was read', async () => {
    const { asha, rohan, idOf, meet } = await world();
    await meet();
    await rohan.call('send', { id: await idOf(rohan, 'asha.k'), text: 'hi there' });
    const from = await idOf(asha, 'rohan');
    const last = async () => (await home(asha)).contacts.find((c) => c.id === from)!.last;
    expect(await last()).toMatchObject({ text: 'hi there', me: false, read: false });
    await asha.call('thread', { id: from });
    expect((await last())!.read).toBe(true);
  });
  it('keeps other people out of a child\'s account and chats', async () => {
    const { mum, asha, rohan, child, idOf, meet } = await world();
    await meet();
    for (const op of ['childCode', 'childSignOut', 'childRemove']) expect(await fault(rohan.call(op, { id: child.id })), op).toBe('forbidden');
    expect(await fault(rohan.call('childApprove', { id: child.id, on: false }))).toBe('forbidden');
    expect(await fault(asha.call('childAdd', { name: 'x', username: 'xxx', born: '2012-01' }))).toBe('forbidden');
    expect(await fault(asha.call('remove'))).toBe('forbidden');
    // Not even the parent can open the messages.
    expect(await fault(mum.call('thread', { id: await idOf(asha, 'rohan') }))).toBe('missing');
    for (const op of ['constructor', 'toString', '__proto__', 'nothing']) expect(await fault(rohan.call(op)), op).toBe('missing');
  });
  it('needs the young person and the parent to agree before a new person can write', async () => {
    const { mum, asha, rohan, child, idOf } = await world();
    await rohan.call('contactAdd', { username: 'asha.k' });
    const to = await idOf(rohan, 'asha.k');
    expect(await fault(rohan.call('send', { id: to, text: 'hi' }))).toBe('forbidden');
    const from = await idOf(asha, 'rohan');
    await asha.call('contactAnswer', { id: from, yes: true });
    expect(await fault(rohan.call('send', { id: to, text: 'hi' }))).toBe('forbidden');
    expect((await home(mum)).children[0].asks).toEqual([{ id: from, name: 'Rohan', username: 'rohan', adult: true }]);
    await mum.call('childContact', { id: child.id, other: from, yes: false });
    expect(await fault(rohan.call('send', { id: to, text: 'hi' }))).toBe('forbidden'); // The same answer as while waiting, so a refusal does not show.
    expect((await asha.call<ThreadView>('thread', { id: from })).messages).toEqual([]);
    expect(await fault(asha.call('contactBlock', { id: from, on: false }))).toBe('forbidden');
  });
  it('does not reveal whether a username exists', async () => {
    const { rohan } = await world();
    expect(await rohan.call('contactAdd', { username: 'nobody.here' })).toEqual(await rohan.call('contactAdd', { username: 'asha.k' }));
  });
  it('does not let the sender erase the proof', async () => {
    const { asha, rohan, idOf, meet } = await world();
    await meet();
    const to = await idOf(rohan, 'asha.k');
    const from = await idOf(asha, 'rohan');
    await rohan.call('send', { id: to, text: GROOM[1] });
    expect(await fault(rohan.call('contactAnswer', { id: to, yes: false }))).toBe('forbidden');
    await rohan.call('remove', { proof: P('c') });
    expect(await fault(home(rohan))).toBe('auth');
    const t = await asha.call<ThreadView>('thread', { id: from });
    expect([t.contact.state, t.messages.length]).toEqual(['gone', 1]);
    expect(await fault(asha.call('send', { id: from, text: 'x' }))).toBe('forbidden');
  });
  it('checks every input', async () => {
    const { rohan, mum } = await world();
    for (const body of [{}, { id: 'x' }, { id: 5 }, { id: '../user' }, { id: { $gt: '' } }]) expect(await fault(rohan.call('thread', body))).toBe('bad');
    expect(await fault(rohan.call('send', { id: P('a').slice(32), text: 'x'.repeat(1001) }))).toBe('long');
    for (const username of ['a', 'has space', "x'--", 'ab:cd']) expect(await fault(mum.call('childAdd', { name: 'x', username, born: '2012-01' })), username).toBe('bad');
    expect(await fault(mum.call('childAdd', { name: 'x', username: 'nepal.police', born: '2012-01' }))).toBe('taken');
    expect(await fault(mum.call('childAdd', { name: 'x', username: 'asha.k', born: '2012-01' }))).toBe('taken');
  });
});

describe('automatic alerts', () => {
  it('goes to the parent once, with behaviours but no words and no name', async () => {
    const { mum, asha, rohan, idOf, meet } = await world();
    await meet();
    const to = await idOf(rohan, 'asha.k');
    await rohan.call('send', { id: to, text: GROOM[0] });
    await rohan.call('send', { id: to, text: GROOM[1] });
    expect((await home(mum)).alerts).toHaveLength(0);
    await rohan.call('send', { id: to, text: GROOM[2] });
    await rohan.call('send', { id: to, text: GROOM[2] });
    const { alerts } = await home(mum);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ name: 'Asha', risk: 'strong' });
    expect(alerts[0].seen).toContain('photos');
    expect(JSON.stringify(alerts)).not.toMatch(/Rohan|rohan|nabhana|photo pathau/);
    // The young person sees that it went, and when it was read.
    expect((await home(asha)).sent).toHaveLength(1);
    await mum.call('alertRead', { id: alerts[0].id });
    expect((await home(asha)).sent[0].read).toBe(START);
    // A threat is worse, so it goes out again.
    await rohan.call('send', { id: to, text: 'paisa pathau natra timro photo viral gardinchu' });
    expect((await home(mum)).alerts.map((a) => a.risk)).toContain('urgent');
    // The sender learns nothing.
    const seen = await home(rohan);
    expect([seen.alerts, seen.sent]).toEqual([[], []]);
  });
  it('never warns a parent about the parent\'s own chat', async () => {
    const { mum, asha, child } = await world();
    for (const text of GROOM) await mum.call('send', { id: child.id, text });
    expect([(await home(mum)).alerts, (await home(asha)).sent]).toEqual([[], []]);
  });
  it('goes to an adult\'s own trusted contact, and only if they chose one', async () => {
    const { service, mum, rohan, idOf } = await world();
    const sita = service('d');
    await sita.call('signup', { name: 'Sita', username: 'sita', born: '2000-01', proof: P('d') });
    await rohan.call('contactAdd', { username: 'sita' });
    await sita.call('contactAnswer', { id: await idOf(sita, 'rohan'), yes: true });
    const to = await idOf(rohan, 'sita');
    for (const text of GROOM) await rohan.call('send', { id: to, text });
    expect((await home(sita)).sent).toEqual([]);
    const { code } = await sita.call<{ code: string }>('trustInvite');
    expect(await fault(sita.call('trustAccept', { code }))).toBe('code');
    await mum.call('trustAccept', { code });
    expect((await home(sita)).alertsTo).toEqual({ name: 'Mina', kind: 'trusted' });
    await rohan.call('send', { id: to, text: 'paisa pathau natra photo viral gardinchu' });
    expect((await home(mum)).alerts[0]).toMatchObject({ name: 'Sita', risk: 'urgent' });
  });
  it('uses the AI for wording it does not know, and hides details from it', async () => {
    let seen = '';
    const { mum, rohan, idOf, meet } = await world({
      review: async (chat) => {
        seen = chat;
        return { about: null, selfHarm: false, other: [], findings: [{ sign: 'sexual', quotes: ['qqq one'] }, { sign: 'secrecy', quotes: ['qqq two', 'qqq three'] }] };
      },
    });
    await meet();
    const to = await idOf(rohan, 'asha.k');
    for (const text of ['qqq one 9841234567', 'qqq two', 'qqq three']) await rohan.call('send', { id: to, text });
    expect(seen).not.toContain('9841234567');
    expect((await home(mum)).alerts[0].seen).toEqual(['secrecy', 'photos']);
  });
  it('deletes messages after seven days', async () => {
    const { clock, asha, rohan, idOf, meet } = await world();
    await meet();
    await rohan.call('send', { id: await idOf(rohan, 'asha.k'), text: 'hi' });
    clock.now += 7 * DAY + 1;
    expect((await asha.call<ThreadView>('thread', { id: await idOf(asha, 'rohan') })).messages).toEqual([]);
  });
});

it('small talk cannot push the pattern out of view', async () => {
  const { clock, mum, rohan, idOf, meet } = await world();
  await meet();
  const to = await idOf(rohan, 'asha.k');
  const send = async (text: string) => {
    clock.now += 2000;
    await rohan.call('send', { id: to, text });
  };
  await send(GROOM[0]);
  await send(GROOM[1]);
  for (let i = 0; i < 120; i++) await send(`hello ${i}`);
  await send(GROOM[2]);
  expect((await home(mum)).alerts[0].seen).toContain('steps');
}, 30_000);

it('reads hostile text quickly, so one message cannot tie up the server', () => {
  const parts = ['a ', 'timi ', 'photo ', 'you are so ', 'no', "don't ", 'कसैलाई ', 'natra ', '-', '1', 'kati barsa ', 'aaa', '. '];
  for (const p of parts) {
    const text = p.repeat(Math.ceil(4000 / p.length)).slice(0, 4000);
    const start = performance.now();
    signsIn(text);
    refuses(text);
    expect(performance.now() - start, JSON.stringify(p)).toBeLessThan(150);
  }
});

describe('POST /api/family', () => {
  const setup = () => {
    const env: Env = { ASSETS: { fetch: async () => new Response('') }, DB: d1() };
    const jar = { cookie: '' };
    const post = async (op: string, body: unknown = {}, headers: Record<string, string> = {}) => {
      const r = await worker.fetch(new Request(`https://ds.test/api/family/${op}`, { method: 'POST', headers: { 'content-type': 'application/json', cookie: jar.cookie, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }), env);
      const set = r.headers.get('set-cookie');
      if (set) jar.cookie = set.split(';')[0];
      return { status: r.status, set, body: (await r.json()) as Record<string, unknown>, cache: r.headers.get('cache-control') };
    };
    return { env, post, jar };
  };
  const NEW = { name: '<img src=x onerror=alert(1)>', username: 'mina', born: '1985-04', proof: P('a') };
  it('keeps the session in a cookie that scripts and other sites cannot use', async () => {
    const { post, jar, env } = setup();
    const r = await post('signup', NEW);
    expect(r.set).toMatch(/^__Host-ds=[0-9a-f]{64}; Path=\/; HttpOnly; Secure; SameSite=Strict; Max-Age=7776000$/);
    expect(JSON.stringify(r.body)).not.toContain(jar.cookie.split('=')[1]);
    expect((await post('home')).status).toBe(200);
    expect(r.cache).toBe('no-store');
    const old = jar.cookie;
    expect((await post('logout')).set).toContain('Max-Age=0');
    expect((await post('home', {}, { cookie: old })).body).toEqual({ error: 'auth' });
    expect((await post('childAdd', {}, { cookie: old })).status).toBe(401);
    void env;
  });
  it('stores no password, token or code that could be used if the database leaked', async () => {
    const { post, jar, env } = setup();
    const { body } = await post('signup', NEW);
    const { body: kid } = await post('childAdd', { name: 'A', username: 'asha', born: '2012-01' });
    const rows = JSON.stringify(await (env.DB as D1Database).prepare('SELECT k, v FROM kv').all());
    for (const secret of [NEW.proof, jar.cookie.split('=')[1], String(body.recovery).replaceAll('-', ''), String(kid.code).replace('-', '')]) expect(rows).not.toContain(secret);
  });
  it('locks names, messages and alerts in the database, reads older rows, and opens nothing with another key', async () => {
    const { post, env } = setup();
    env.DATA_KEY = KEY;
    const { body: me } = await post('signup', NEW);
    expect(me).toHaveProperty('recovery');
    await post('childAdd', { name: 'Zebrina', username: 'asha', born: '2012-01' });
    const db = env.DB as D1Database;
    const { results } = await db.prepare("SELECT k, v FROM kv WHERE k LIKE 'user:%'").all<{ k: string; v: string }>();
    expect(results.length).toBe(2);
    for (const { v } of results) expect(v).toMatch(/^"s1:[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+"$/);
    expect(JSON.stringify(results)).not.toMatch(/Zebrina|2012-01/);
    expect((await post('home')).body).toMatchObject({ children: [{ name: 'Zebrina' }] });
    // A value copied into another row, another key, or no key at all: an error, and nothing about why.
    env.DATA_KEY = Buffer.alloc(32, 9).toString('base64');
    expect(await post('home')).toMatchObject({ status: 500, body: { error: 'busy' } });
    env.DATA_KEY = undefined;
    expect(await post('home')).toMatchObject({ status: 500, body: { error: 'busy' } });
    const store = new SealedStore(new D1Store(db), KEY);
    await db.prepare('UPDATE kv SET v = ? WHERE k = ?').bind(results[0].v, results[1].k).run();
    await expect(store.get(results[1].k)).rejects.toThrow();
    await new D1Store(db).put('plain', { a: 1 });
    expect(await store.get('plain')).toEqual({ a: 1 });
  });
  it('accepts the https address of a tunnel to this computer, and nothing else', async () => {
    const { env } = setup();
    const from = (url: string, origin: string) => worker.fetch(new Request(`${url}/api/family/home`, { method: 'POST', headers: { 'content-type': 'application/json', origin }, body: '{}' }), env).then((r) => r.status);
    expect([await from('http://a.trycloudflare.com', 'https://a.trycloudflare.com'), await from('http://a.trycloudflare.com', 'https://b.trycloudflare.com'), await from('https://ds.test', 'http://ds.test')]).toEqual([200, 403, 403]);
  });
  it('refuses other sites, other methods, other types, big bodies and odd ones', async () => {
    const { post, env } = setup();
    expect((await post('signup', NEW, { origin: 'https://evil.test' })).status).toBe(403);
    expect((await post('signup', NEW, { 'content-type': 'text/plain' })).status).toBe(415);
    expect((await post('signup', 'x'.repeat(20_001))).status).toBe(413);
    for (const odd of ['[]', 'null', '1', '{']) expect((await post('signup', odd)).status, odd).toBe(400);
    expect((await worker.fetch(new Request('https://ds.test/api/family/home'), env)).status).toBe(405);
    for (const op of ['constructor', '__proto__', 'hasOwnProperty']) expect([401, 404]).toContain((await post(op)).status);
  });
  it('is off when no database is attached, and cleans up when one is', async () => {
    const off: Env = { ASSETS: { fetch: async () => new Response('') } };
    const status = await (await worker.fetch(new Request('https://ds.test/api/status'), off)).json();
    expect(status).toEqual({ ai: false, accounts: false, sealed: false, push: null });
    const { env } = setup();
    await env.DB!.prepare("INSERT INTO kv VALUES ('old', '1', 5)").bind().run();
    await worker.scheduled(null, env);
    expect((await env.DB!.prepare('SELECT k FROM kv').bind().all()).results).toEqual([]);
  });
});
