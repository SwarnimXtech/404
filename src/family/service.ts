import { alike } from '../engine/alike';
import { gaveIn } from '../engine/assent';
import { mentionsSelfHarm, signsIn } from '../engine/detect';
import { finalText, prepare } from '../engine/mask';
import { findPattern, RISKS, stages, type Behaviour, type Pattern, type Risk, type Stage, type Turn } from '../engine/pattern';
import { normalise } from '../engine/phrases';
import { chatBack, ROHAN, type Mood } from '../content/rohan';
import type { SignId } from '../engine/types';
import type { Answer } from '../engine/validate';
import type { Store } from './store';
import { checkCode, newSecret } from './totp';

/**
 * Accounts, the demo chat and automatic alerts. The same code runs on the server and, for the
 * demo, inside the page. Rules it keeps:
 *  - Under 18, a parent opens and runs the account. The young person signs in with a one-time code.
 *  - An alert says which behaviours were seen. It never holds a message or the other person's name.
 *  - The young person sees every alert that went out about them.
 *  - A lock on a chat hides it from whoever holds the phone. The check and the alerts go on.
 *  - A request for help carries no reason, so it can be sent without explaining anything.
 *  - A reminder that a yes can be taken back goes to the young person only.
 *  - Safety is never paid for: a plan adds comfort, overview and more guardians.
 *  - Nothing is ever sent to the police or anyone else outside the app.
 */
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
export const KEEP_MESSAGES = 7 * DAY;
const KEEP_ALERTS = 90 * DAY;
/** A session ends after this long without a visit. Each day of use starts the count again. */
const KEEP_SESSION = 90 * DAY;
/** Locked chats close again after this long without being looked at. */
const KEEP_OPEN = 3 * MINUTE;
export const MAX_MESSAGE = 1000;
const MAX_CHILDREN = 8;
const MAX_CONTACTS = 40;
const REVIEW_EVERY = 3;
const KEEP_NOTES = 30 * DAY;
/** Numbers per day, for the 30-day view. */
const KEEP_DAYS = 90 * DAY;
/** An urgent alert that nobody has opened for this long is brought up again with every guardian. */
export const UNANSWERED = 10 * MINUTE;
/** Besides the parent. */
export const MAX_HELPERS = 4;
export const MAX_WORDS = 10;
const NEPAL = 345;
const EVENING = 19;

interface User {
  id: string;
  name: string;
  username: string;
  /** Year and month only. */
  born: string;
  /** SHA-256 of a salt and the stretched password. Missing for a child's account. */
  salt?: string;
  hash?: string;
  recovery?: string;
  guardian?: string;
  trusted?: string;
  /** Paid with a plan. Safety itself never depends on it: only comfort and overview do. Missing means free. */
  plan?: 'premium' | 'family';
  /** The security add-on. */
  safe?: true;
  /** Six-digit codes at sign-in. Keeps working when the add-on ends, and can be switched off at any time. */
  totp?: { secret: string; on: boolean; used?: number };
  /** A child's other guardians, who get the same alerts. They count while the parent has the Family plan. */
  helpers?: Record<string, Role>;
  quiet?: Quiet;
  /** Words the family wants to hear about, such as the home address. The child sees the list. */
  words?: string[];
  /** Minutes ahead of UTC, and the hour of the daily notice. */
  zone?: number;
  noticeAt?: number;
  /** The daily notice is switched off. */
  calm?: true;
  /** New contacts wait for the parent. */
  approve?: boolean;
  /** The code for locked chats, as a salted hash. With `off`, a forgotten code ends at that moment. */
  pin?: { salt: string; hash: string; off?: number };
  /** Four digits that bring a parent back from the child's portal on the same device, as a salted hash. */
  gate?: { salt: string; hash: string };
  /** Raised to end every session at once. */
  epoch: number;
  /** Rohan, the made-up contact of one person. Nobody can sign in as him, and he belongs to that person only. */
  demo?: string;
  /** The account was deleted. Its name stays only until the messages it sent have expired. */
  gone?: true;
}
export type Plan = 'free' | 'premium' | 'family';
/** 'watch' gets alerts. 'manage' may also answer contact requests and change quiet hours and family words. */
export type Role = 'watch' | 'manage';
const PLANS: Plan[] = ['free', 'premium', 'family'];
/** Whole hours in the family's own time. */
export interface Quiet { from: number; to: number; /** Minutes ahead of UTC. */ zone: number }
interface Session { user: string; epoch: number; at?: number; device?: string; /** The parent who opened the child's portal on this device. */ from?: { id: string; epoch: number } }
interface DeviceRow { id: string; hash: string; name: string; at: number; last: number }
/** One day in numbers. */
interface Day { got: number; flagged: number; risky: number; alerts: number; practice?: true }
export interface Care { state: 'taken' | 'done'; name: string; at: number; notes: { name: string; text: string; at: number }[] }

export type NoteKind = 'today' | 'aware' | 'yes' | 'word' | 'signin' | 'unanswered' | 'case';
/** A notice. It never holds a message or the name of the other person in a chat. */
export interface Note { id: string; at: number; kind: NoteKind; /** The child it is about, or the guardian who acted. */ name?: string; n?: number; sign?: SignId; device?: string; done?: true }
interface Pair { a: string; b: string; yes: Record<string, true>; parent: Record<string, true>; since?: number }
interface Message { from: string; text: string; at: number; signs: SignId[]; /** Sent in quiet hours: the child sees it from this moment. */ hold?: number }
interface Last { text: string; at: number; me: boolean; read: boolean; hold?: number; /** What the list shows until then. */ prev?: Last | null }
interface Watch { risk: Risk; seen: Behaviour[]; unread: number; /** The end of the key of the last alert that went out. */ tail?: string }

export interface Alert { id: string; at: number; about: string; name: string; risk: Risk; seen: Behaviour[]; read?: number; /** From a chat with the made-up contact. */ practice?: true;
  /** Not found by the check: the person asked for help, now or for a talk. No reason is given. */
  ask?: 'now' | 'talk';
  /** Who was asked. Only the person who asked sees it. */
  to?: string;
  /** Which guardian looks after it. The child sees who, never the notes. */
  care?: Care }
export interface Contact { id: string; name: string; username: string; state: 'ok' | 'answer' | 'waiting' | 'parent' | 'blocked' | 'gone'; family: boolean; last: Last | null; risk: Risk; demo: boolean; /** The name of someone they already know whom this contact looks like. Part of the security add-on. */ like?: string; /** 'shut' until the code is typed: then no name, words or warning is given out. */ lock?: 'shut' | 'open' }
export interface Guardian { id: string; name: string; role: Role }
export interface Child { id: string; name: string; username: string; born: string; adult: boolean; approve: boolean; quiet: Quiet | null; words: string[]; guardians: Guardian[]; /** What I may do for this child. */ role: 'parent' | Role; plan: Plan; asks: { id: string; name: string; username: string; adult: boolean; like?: string }[] }
export interface Today { id: string; name: string; got: number; risky: number; alerts: number; practice: boolean }
export interface Device { id: string; name: string; at: number; last: number; here: boolean }
export interface HomeView {
  me: { id: string; name: string; username: string; age: number; child: boolean; needsPassword: boolean; /** A child has the plan of the parent. */ plan: Plan; safe: boolean; twoStep: boolean; noticeAt: number; daily: boolean; words: string[]; /** I have a code for coming back from a child's portal. */ gate: boolean };
  /** The parent who opened this portal here. With `pin`, their code is enough to go back. */
  back: { name: string; username: string; pin: boolean } | null;
  /** Who gets an alert about me, if anyone. */
  alertsTo: { name: string; kind: 'parent' | 'trusted' } | null;
  /** Other guardians who get the same alerts about me. */
  alsoTo: { id: string; name: string }[];
  /** When quiet hours are on for me right now, the moment they end. */
  quietUntil: number | null;
  /** Whether I have a code for locked chats, and when a forgotten one ends. */
  pin: { off: number | null } | null;
  children: Child[];
  /** Children of another parent, whom I help to look after. */
  helping: Child[];
  /** Today in numbers, for each child I look after, or for me. */
  today: Today[];
  notes: (Note & { fresh: boolean })[];
  /** People who chose me as their trusted contact. */
  alerts: Alert[];
  /** Alerts that went out about me. */
  sent: Alert[];
  contacts: Contact[];
}
export interface ThreadView {
  contact: Contact;
  messages: { id: string; me: boolean; text: string; at: number; signs: SignId[] }[];
  pattern: Pattern;
  selfHarm: boolean;
  /** How far this has gone, step by step. */
  stages: Stage[];
  /** I have just agreed to something serious. Only I see this. */
  yes: SignId | null;
  /** How the made-up contact is writing now. */
  mood?: Mood;
}

/** One week in counts. No words, no names of other people. The child can open the same page. */
export interface WeekReport {
  name: string;
  from: number;
  to: number;
  people: number;
  newPeople: number;
  received: number;
  sent: number;
  /** Seven days, oldest first: messages that arrived, and how many showed a warning sign. */
  days: { at: number; received: number; signs: number }[];
  behaviours: { behaviour: Behaviour; chats: number }[];
  alerts: { strong: number; urgent: number; read: number };
  /** Thirty days, oldest first. */
  month: { at: number; received: number; flagged: number }[];
  /** Some of it comes from the made-up contact. */
  practice: boolean;
}

export type Fault = 'bad' | 'auth' | 'busy' | 'young' | 'grown' | 'taken' | 'wrong' | 'code' | 'forbidden' | 'missing' | 'limit' | 'long' | 'plan' | 'locked' | 'pin' | 'totp' | 'digits';
export class Refused extends Error {
  constructor(public fault: Fault) {
    super(fault);
  }
}
const no = (f: Fault): never => {
  throw new Refused(f);
};

export interface Deps {
  store: Store;
  now: () => number;
  /** An optional AI reading of the latest messages, with personal details already hidden. */
  review?: (chat: string) => Promise<Answer | null>;
  /** Wakes a phone whose app is closed. It carries no words. Returns false when that phone is gone. */
  push?: (endpoint: string) => Promise<boolean>;
  /** Lets slow work finish after the answer is sent. */
  later?: (work: Promise<unknown>) => void;
}
export interface Caller {
  token: string | null;
  /** Used only to slow down guessing, and kept for minutes. */
  address: string;
}
export interface Reply {
  body: unknown;
  /** A new session token, or an empty string to sign out. */
  token?: string;
  maxAge?: number;
}

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const random = (bytes: number) => hex(crypto.getRandomValues(new Uint8Array(bytes)).buffer);
// No 0, O, 1, I or L, which are easy to misread.
const LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
function code(length: number): string {
  let out = '';
  while (out.length < length) {
    const [n] = crypto.getRandomValues(new Uint8Array(1));
    if (n < 248) out += LETTERS[n % 31]; // 248 = 8 × 31, so every letter is equally likely.
  }
  return out;
}
const plainCode = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, '');

export function ageOn(born: string, now: number): number {
  const [y, m] = born.split('-').map(Number);
  const d = new Date(now);
  // Only the month is known, so a birthday counts from the month after it.
  return d.getUTCFullYear() - y - (d.getUTCMonth() + 1 > m ? 0 : 1);
}

type Body = Record<string, unknown>;
function text(body: Body, key: string, max: number): string {
  const v = body[key];
  if (typeof v !== 'string') return no('bad');
  // Control and direction-changing characters can disguise a name.
  const clean = v.normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  if (!clean) return no('bad');
  if (clean.length > max) return no('long');
  return clean;
}
const RESERVED = /admin|police|prahari|surakshya|sajag|support|official|helpline|1098|_demo$/;
const username = (body: Body) => {
  const u = text(body, 'username', 40).toLowerCase();
  return /^[a-z0-9_.]{3,20}$/.test(u) ? u : no('bad');
};
const newUsername = (body: Body) => {
  const u = username(body);
  return RESERVED.test(u) ? no('taken') : u;
};
const proof = (body: Body) => (typeof body.proof === 'string' && /^[0-9a-f]{64}$/.test(body.proof) ? body.proof : no('bad'));
const deviceIn = (body: Body) => (typeof body.device === 'string' ? body.device.replace(/[^\w .()-]/g, '').slice(0, 40) : '') || 'Unknown device';
const zoneIn = (n: unknown) => (Number.isInteger(n) && Math.abs(n as number) <= 840 ? (n as number) : no('bad'));
const hourIn = (n: unknown) => (Number.isInteger(n) && (n as number) >= 0 && (n as number) < 24 ? (n as number) : no('bad'));
const pinIn = (body: Body) => (typeof body.pin === 'string' && /^\d{4,8}$/.test(body.pin) ? body.pin : no('bad'));
const id = (body: Body, key = 'id') => (typeof body[key] === 'string' && /^[0-9a-f]{32}$/.test(body[key]) ? body[key] : no('bad'));
function born(body: Body, now: number): string {
  const b = body.born;
  if (typeof b !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(b)) return no('bad');
  const age = ageOn(b, now);
  return age < 5 || age > 110 ? no('bad') : b;
}

export class Family {
  constructor(private d: Deps) {}

  async handle(op: string, body: Body, caller: Caller): Promise<Reply> {
    const open = OPEN[op];
    if (open) return open.call(this, body, caller);
    const run = Object.hasOwn(SIGNED, op) ? SIGNED[op] : undefined;
    if (!run) return no('missing');
    const me = await this.who(caller);
    const reply = (await run.call(this, body, me, caller)) ?? { body: { ok: true } };
    if (reply.token === undefined && (await this.renew(caller))) return { ...reply, token: caller.token!, maxAge: KEEP_SESSION / 1000 };
    return reply;
  }

  // ---------- people ----------
  user = (uid: string) => this.d.store.get<User>(`user:${uid}`);
  save = (u: User) => this.d.store.put(`user:${u.id}`, u);
  minor = (u: User) => ageOn(u.born, this.d.now()) < 18;
  managed = (u: User) => Boolean(u.guardian) && this.minor(u);

  async who(caller: Caller): Promise<User> {
    if (!caller.token || !/^[0-9a-f]{64}$/.test(caller.token)) return no('auth');
    const s = await this.d.store.get<Session>(`sess:${await sha(caller.token)}`);
    const u = s && (await this.user(s.user));
    return u && !u.gone && u.epoch === s.epoch ? u : no('auth');
  }
  /** Once a day, someone who uses the app is given another 90 days, so they need not sign in again. */
  async renew(caller: Caller): Promise<boolean> {
    const key = `sess:${await sha(caller.token!)}`;
    const s = await this.d.store.get<Session>(key);
    if (!s || this.d.now() - (s.at ?? 0) < DAY) return false;
    const dev = s.device && (await this.d.store.get<DeviceRow>(`dev:${s.user}:${s.device}`));
    if (dev) await this.d.store.put(`dev:${s.user}:${s.device}`, { ...dev, last: this.d.now() }, this.d.now() + KEEP_SESSION);
    await this.d.store.put(key, { ...s, at: this.d.now() } satisfies Session, this.d.now() + KEEP_SESSION);
    return true;
  }
  /** A new session. With the security add-on, the family hears about every new sign-in. */
  async session(u: User, name: string, first = false, from?: Session['from']): Promise<Reply> {
    const { store, now } = this.d;
    const token = random(32);
    const [hash, device, at] = [await sha(token), random(16), now()];
    await store.put(`sess:${hash}`, { user: u.id, epoch: u.epoch, at, device, ...(from && { from }) } satisfies Session, at + KEEP_SESSION);
    await store.put(`dev:${u.id}:${device}`, { id: device, hash, name, at, last: at } satisfies DeviceRow, at + KEEP_SESSION);
    if (!first && (await this.secure(u))) {
      const who = [u.id, ...(this.managed(u) ? (await this.guardians(u)).map((g) => g.id) : [])];
      for (const x of who) await this.addNote(x, { kind: 'signin', device: name, name: u.name });
    }
    return { body: { ok: true }, token, maxAge: KEEP_SESSION / 1000 };
  }
  /** Ends the session of this device. */
  async end(caller: Caller) {
    if (!caller.token) return;
    const s = await this.d.store.take<Session>(`sess:${await sha(caller.token)}`);
    if (s?.device) await this.d.store.del(`dev:${s.user}:${s.device}`);
  }
  /** The parent who turned this device into the child's, as long as they changed no password since. */
  async opener(child: User, caller: Caller): Promise<User | null> {
    if (!this.managed(child)) return null;
    const from = (await this.d.store.get<Session>(`sess:${await sha(caller.token!)}`))?.from;
    const u = from && from.id === child.guardian ? await this.user(from.id) : null;
    return u && !u.gone && u.epoch === from!.epoch ? u : null;
  }
  /** With two-step sign-in, a parent asked for more than four digits. */
  byGate = (u: User) => Boolean(u.gate) && !u.totp?.on;
  async setGate(u: User, body: Body) {
    const salt = random(16);
    u.gate = { salt, hash: await sha(`${salt}:${pinIn(body)}`) };
    await this.save(u);
  }
  async endAll(u: User) {
    u.epoch++;
    await this.d.store.delPrefix(`dev:${u.id}:`);
  }
  async slow(what: string, key: string, max: number, windowMs: number) {
    if ((await this.d.store.hit(`hit:${what}:${key}`, windowMs)) > max) no('busy');
  }
  async lock(u: User, p: string) {
    u.salt = random(16);
    u.hash = await sha(`${u.salt}:${p}`);
    const recovery = code(20);
    u.recovery = await sha(`${u.salt}:${recovery}`);
    return recovery.replace(/(.{5})(?=.)/g, '$1-');
  }
  /** The parent of someone under 18, or the trusted person an adult chose. */
  async alertsTo(u: User): Promise<{ user: User; kind: 'parent' | 'trusted' } | null> {
    const kind = this.minor(u) ? 'parent' : 'trusted';
    const target = kind === 'parent' ? u.guardian : u.trusted;
    const user = target ? await this.user(target) : null;
    return user && !user.gone ? { user, kind } : null;
  }
  /** A child has whatever plan the parent has. */
  async payer(u: User): Promise<User | null> {
    return this.managed(u) ? this.user(u.guardian!) : u;
  }
  planOf = async (u: User): Promise<Plan> => (await this.payer(u))?.plan ?? 'free';
  secure = async (u: User) => Boolean((await this.payer(u))?.safe);
  paid = async (u: User) => (await this.planOf(u)) !== 'free';
  /** Everyone besides the parent who gets a child's alerts right now. */
  async helpers(c: User): Promise<(Guardian & { user: User })[]> {
    if (!c.helpers || !this.managed(c) || (await this.planOf(c)) !== 'family') return [];
    const all = await Promise.all(Object.entries(c.helpers).map(async ([uid, role]) => ({ id: uid, role, user: await this.user(uid) })));
    return all.flatMap(({ id, role, user }) => (user && !user.gone ? [{ id, role, user, name: user.name }] : []));
  }
  /** The parent and the helpers. */
  async guardians(c: User): Promise<User[]> {
    const parent = (await this.alertsTo(c))?.user;
    return [...(parent ? [parent] : []), ...(await this.helpers(c)).map((h) => h.user)];
  }
  /** The end of the quiet hours running now, or null. */
  async quietUntil(c: User): Promise<number | null> {
    if (!c.quiet || !this.managed(c) || !(await this.paid(c))) return null;
    const { from, to, zone } = c.quiet;
    const now = this.d.now();
    const minutes = Math.floor(now / MINUTE + zone) % 1440;
    const hour = Math.floor(minutes / 60);
    if (!(from < to ? hour >= from && hour < to : hour >= from || hour < to)) return null;
    return Math.floor(now / MINUTE) * MINUTE + ((to * 60 - minutes + 1440) % 1440) * MINUTE;
  }
  /** A child I look after. Some things only the parent may do, some a helper who manages, some every guardian. */
  async child(me: User, uid: string, least: 'parent' | Role = 'parent'): Promise<User> {
    const c = await this.user(uid);
    if (!c || c.gone) return no('forbidden');
    if (c.guardian !== me.id) {
      const role = least === 'parent' ? undefined : (await this.helpers(c)).find((h) => h.id === me.id)?.role;
      if (!role || (least === 'manage' && role !== 'manage')) return no('forbidden');
    }
    return this.minor(c) ? c : no('grown');
  }

  // ---------- notices ----------
  async addNote(uid: string, n: Omit<Note, 'id' | 'at'>) {
    const at = this.d.now();
    const note: Note = { id: random(16), at, ...n };
    await this.d.store.put(`note:${uid}:${at}:${note.id}`, note, at + KEEP_NOTES);
    if (n.kind !== 'aware') await this.buzz(uid);
  }
  /** Wakes this person's phones. The push itself says nothing: the app asks what is new. */
  async buzz(uid: string) {
    const { push, store, later } = this.d;
    if (!push) return;
    for (const { key, value } of await store.list<string>(`push:${uid}:`, 10)) {
      const work = push(value).then((ok) => (ok ? undefined : store.del(key)), () => {});
      if (later) later(work);
      else await work;
    }
  }
  local(u: User, at = this.d.now()) {
    const t = new Date(at + (u.zone ?? NEPAL) * MINUTE);
    return { date: t.toISOString().slice(0, 10), hour: t.getUTCHours() };
  }
  dayKey = (u: User, at?: number) => `day:${u.id}:${this.local(u, at).date}`;
  /** Adds to today's numbers. Two messages in the same instant may count as one, which is fine for an overview. */
  async count(u: User, more: Partial<Record<'got' | 'flagged' | 'risky' | 'alerts', number>>, practice: boolean) {
    const key = this.dayKey(u);
    const d = (await this.d.store.get<Day>(key)) ?? { got: 0, flagged: 0, risky: 0, alerts: 0 };
    for (const [k, n] of Object.entries(more) as ['got', number][]) d[k] += n;
    if (practice) d.practice = true;
    await this.d.store.put(key, d, this.d.now() + KEEP_DAYS);
  }
  async todayOf(u: User): Promise<Today> {
    const d = await this.d.store.get<Day>(this.dayKey(u));
    return { id: u.id, name: u.name, got: d?.got ?? 0, risky: d?.risky ?? 0, alerts: d?.alerts ?? 0, practice: Boolean(d?.practice) };
  }
  /** The children I look after, my own first. */
  async mine(me: User): Promise<{ child: User; role: 'parent' | Role }[]> {
    const { store } = this.d;
    const ids = async (what: string) => (await store.list<number>(`${what}:${me.id}:`, 20)).sort((a, b) => a.value - b.value).map((x) => x.key.split(':')[2]);
    const own = await Promise.all((await ids('child')).map((x) => this.user(x)));
    const others = await Promise.all((await ids('helps')).map((x) => this.user(x)));
    const out: { child: User; role: 'parent' | Role }[] = own.flatMap((c) => (c && !c.gone ? [{ child: c, role: 'parent' as const }] : []));
    for (const c of others) {
      const role = c && !c.gone ? (await this.helpers(c)).find((h) => h.id === me.id)?.role : undefined;
      if (role) out.push({ child: c!, role });
    }
    return out;
  }
  /** Once a day: a thought to be aware of, and in the evening the question whether anything felt wrong today. */
  async daily(me: User, mine?: { child: User }[]) {
    const { store, now } = this.d;
    const { date, hour } = this.local(me);
    const key = `daily:${me.id}`;
    const was = (await store.get<{ aware?: string; today?: string }>(key)) ?? {};
    const evening = !me.calm && hour >= (me.noticeAt ?? EVENING) && was.today !== date;
    if (was.aware === date && !evening) return;
    await store.put(key, { aware: date, today: evening ? date : was.today }, now() + KEEP_NOTES);
    if (was.aware !== date) await this.addNote(me.id, { kind: 'aware', n: Math.floor(now() / DAY) });
    if (!evening) return;
    const kids = (mine ?? (await this.mine(me))).filter((x) => this.minor(x.child));
    const list = await Promise.all((kids.length ? kids.map((k) => k.child) : [me]).map((u) => this.todayOf(u)));
    await this.addNote(me.id, { kind: 'today', n: list.reduce((n, t) => n + t.risky, 0) });
  }
  /** An urgent alert that nobody opened: everyone who looks after the child hears about it once more. */
  async unanswered(childId: string, tail: string) {
    const { store, now } = this.d;
    const alertId = tail.split(':')[1];
    if (await store.get(`nag:${alertId}`)) return;
    const c = await this.user(childId);
    if (!c || c.gone || (await store.get<Alert>(`sent:${childId}:${tail}`))?.read) return;
    if (!(await store.add(`nag:${alertId}`, 1, now() + KEEP_ALERTS))) return;
    for (const g of await this.guardians(c)) if (await store.get(`alert:${g.id}:${tail}`)) await this.addNote(g.id, { kind: 'unanswered', name: c.name });
  }
  /** Runs on the server every few minutes, for people whose app is closed. */
  async tick() {
    const { store, now } = this.d;
    for (const { key, value } of await store.list<{ child: string; tail: string }>('due:')) {
      if (Number(key.split(':')[1]) > now()) continue;
      if (await store.take(key)) await this.unanswered(value.child, value.tail);
    }
    const people = new Set((await store.list('push:')).map((x) => x.key.split(':')[1]));
    for (const uid of people) {
      const u = await this.user(uid);
      if (u && !u.gone) await this.daily(u);
    }
  }
  /** Tells the guardians and the child that a family word came up. It does not say which, or in which chat. */
  async listen(c: User, other: User, message: string) {
    if (!c.words?.length || !this.managed(c) || !(await this.paid(c))) return;
    const line = ` ${normalise(message).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')} `;
    if (!c.words.some((w) => line.includes(` ${normalise(w).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `))) return;
    if (!(await this.d.store.add(`word:${c.id}:${other.id}:${this.local(c).date}`, 1, this.d.now() + 2 * DAY))) return;
    for (const u of [c, ...(await this.guardians(c))]) if (u.id !== other.id) await this.addNote(u.id, { kind: 'word', name: c.name });
  }

  // ---------- locked chats ----------
  /** The code for locked chats. One that was forgotten ends after a week, when the messages from that time are gone too. */
  async pinOf(u: User) {
    if (u.pin?.off && u.pin.off <= this.d.now()) {
      delete u.pin;
      await this.save(u);
      await this.d.store.delPrefix(`lock:${u.id}:`);
    }
    return u.pin;
  }
  /** Whether this phone has typed the code a moment ago. Looking at a locked chat keeps it open. */
  async unlocked(caller: Caller, keep = false): Promise<boolean> {
    const key = `open:${await sha(caller.token!)}`;
    if (!(await this.d.store.get(key))) return false;
    if (keep) await this.d.store.put(key, 1, this.d.now() + KEEP_OPEN);
    return true;
  }
  locked = async (me: User, other: string) => Boolean((await this.pinOf(me)) && (await this.d.store.get(`lock:${me.id}:${other}`)));
  /** Refuses anything about a locked chat until the code has been typed on this phone. */
  async pass(me: User, other: string, caller: Caller) {
    if ((await this.locked(me, other)) && !(await this.unlocked(caller, true))) no('locked');
  }

  // ---------- contacts ----------
  pairKey = (x: string, y: string) => (x < y ? `${x}.${y}` : `${y}.${x}`);
  pair = (x: string, y: string) => this.d.store.get<Pair>(`pair:${this.pairKey(x, y)}`);
  async savePair(p: Pair, expires?: number) {
    await this.d.store.put(`pair:${this.pairKey(p.a, p.b)}`, p, expires);
    await this.d.store.put(`link:${p.a}:${p.b}`, 1, expires);
    await this.d.store.put(`link:${p.b}:${p.a}`, 1, expires);
  }
  needsParent = (u: User) => this.managed(u) && u.approve !== false;
  async blocked(x: string, y: string) {
    return Boolean((await this.d.store.get(`block:${x}:${y}`)) || (await this.d.store.get(`block:${y}:${x}`)));
  }
  async contact(me: User, uid: string): Promise<{ view: Contact; other: User; pair: Pair } | null> {
    const { store } = this.d;
    const [pair, other, mine, last, watch] = await Promise.all([
      this.pair(me.id, uid),
      this.user(uid),
      store.get(`block:${me.id}:${uid}`),
      store.get<Last>(`last:${me.id}:${uid}`).then((l) => this.shown(l)),
      store.get<Watch>(`watch:${me.id}:${uid}`),
    ]);
    if (!pair || !other) return null;
    const ready = (u: User) => pair.yes[u.id] && (!this.needsParent(u) || pair.parent[u.id]);
    let state: Contact['state'] = 'waiting';
    if (other.gone) state = 'gone';
    else if (mine) state = 'blocked';
    else if (!pair.yes[me.id]) state = 'answer';
    else if (!ready(me)) state = 'parent';
    else if (ready(other)) state = 'ok';
    const family = other.id === me.guardian || other.guardian === me.id;
    return { view: { id: other.id, name: other.name, username: other.username, state, family, last: last && { text: last.text, at: last.at, me: last.me, read: last.read }, risk: watch?.risk ?? 'none', demo: Boolean(other.demo) }, other, pair };
  }
  shown = (l: Last | null): Last | null => (l?.hold && l.hold > this.d.now() ? (l.prev ?? null) : l);
  async wipePair(x: string, y: string) {
    const k = this.pairKey(x, y);
    await Promise.all([
      this.d.store.del(`pair:${k}`),
      this.d.store.del(`link:${x}:${y}`),
      this.d.store.del(`link:${y}:${x}`),
      this.d.store.del(`last:${x}:${y}`),
      this.d.store.del(`last:${y}:${x}`),
      this.d.store.del(`watch:${x}:${y}`),
      this.d.store.del(`watch:${y}:${x}`),
      this.d.store.del(`lock:${x}:${y}`),
      this.d.store.del(`lock:${y}:${x}`),
      this.d.store.delPrefix(`msg:${k}:`),
    ]);
  }
  /**
   * Deletes an account. Messages it sent stay with the people who received them until they expire,
   * so that nobody can destroy the proof by deleting their account.
   */
  async wipe(u: User) {
    const { store, now } = this.d;
    const until = now() + KEEP_MESSAGES;
    for (const { key } of await store.list(`link:${u.id}:`)) {
      const other = key.split(':')[2];
      const p = await this.pair(u.id, other);
      if ((await this.user(other))?.demo) await store.del(`user:${other}`);
      if (p && (await this.messages(u.id, other, 1)).length) await this.savePair(p, until);
      else await this.wipePair(u.id, other);
    }
    for (const a of await store.list<Alert>(`sent:${u.id}:`)) await store.del(`care:${a.value.id}`);
    for (const x of ['alert', 'sent', 'child', 'block', 'last', 'watch', 'lock', 'note', 'day', 'dev', 'push', 'word', 'yes', 'mark']) await store.delPrefix(`${x}:${u.id}:`);
    await store.del(`daily:${u.id}`);
    await store.del(`seen:${u.id}`);
    for (const { key } of await store.list(`helps:${u.id}:`)) {
      const c = await this.user(key.split(':')[2]);
      if (c) await this.dropHelper(c, u.id);
    }
    for (const h of Object.keys(u.helpers ?? {})) await store.del(`helps:${h}:${u.id}`);
    for (const to of [u.guardian, u.trusted, ...Object.keys(u.helpers ?? {})]) {
      if (!to) continue;
      await store.del(`child:${to}:${u.id}`);
      for (const a of await store.list<Alert>(`alert:${to}:`)) if (a.value.about === u.id) await store.del(a.key);
    }
    await store.del(`demo:${u.id}`);
    await store.del(`name:${u.username}`);
    const left: User = { id: u.id, name: u.name, username: u.username, born: u.born, epoch: u.epoch + 1, gone: true };
    await store.put(`user:${u.id}`, left, until);
  }

  async dropHelper(c: User, uid: string) {
    const { store } = this.d;
    await store.del(`helps:${uid}:${c.id}`);
    for (const a of await store.list<Alert>(`alert:${uid}:`)) if (a.value.about === c.id) await store.del(a.key);
    if (!c.helpers?.[uid]) return;
    delete c.helpers[uid];
    if (!Object.keys(c.helpers).length) delete c.helpers;
    await this.save(c);
  }

  // ---------- reading the chat ----------
  async messages(x: string, y: string, limit = 200) {
    return this.d.store.list<Message>(`msg:${this.pairKey(x, y)}:`, limit);
  }
  turns = (list: { value: Message }[], reader: string): Turn[] =>
    list.map(({ value: m }) => ({ me: m.from === reader, text: m.text, at: m.at, signs: m.signs }));

  /** Reads the latest messages for the person who received them, and alerts if the pattern got worse. */
  async watch(reader: User, sender: User) {
    const { store, now } = this.d;
    const key = `watch:${reader.id}:${sender.id}`;
    const before = (await store.get<Watch>(key)) ?? { risk: 'none' as Risk, seen: [], unread: 0 };
    // As many as the reader sees, so that a burst of small talk cannot push the pattern out of view.
    let list = await this.messages(reader.id, sender.id);
    let unread = before.unread + 1;
    if (this.d.review && unread >= REVIEW_EVERY && !list.some((m) => mentionsSelfHarm(m.value.text))) {
      if (await this.reviewed(list.slice(-20), reader.id)) list = await this.messages(reader.id, sender.id);
      unread = 0;
    }
    const { risk, seen, friends } = findPattern(this.turns(list, reader.id));
    const practice = Boolean(sender.demo);
    const { date } = this.local(reader);
    // One chat counts once a day, however many messages it brings.
    // Chats inside the family are not counted, and a parent is never told about their own chat.
    const own = sender.id === reader.guardian;
    const inside = own || Boolean(reader.helpers?.[sender.id]);
    const risky = !own && risk !== 'none' && !friends && (await store.add(`mark:${reader.id}:${sender.id}:${date}`, 1, now() + 2 * DAY));
    await this.count(reader, { got: inside ? 0 : 1, flagged: !inside && list.at(-1)?.value.signs.length ? 1 : 0, risky: risky ? 1 : 0 }, practice);
    const worse = RISKS.indexOf(risk) > RISKS.indexOf(before.risk);
    const top = worse ? risk : before.risk;
    const known = seen.map((s) => s.behaviour);
    const watch: Watch = { risk: top, seen: known, unread, tail: before.tail };
    const serious = risk === 'strong' || risk === 'urgent';
    const to = serious ? await this.alertsTo(reader) : null;
    // A warning about a chat with the parent themself must not go to that parent.
    if (!to || to.user.id === sender.id || (!worse && !before.tail)) return store.put(key, watch, now() + KEEP_MESSAGES);
    if (!worse) {
      // Nothing more serious, but something new: the alert that went out names it too, and counts as unread again.
      if (known.some((b) => !before.seen.includes(b))) await this.addToAlert(reader, before.tail!, known);
      return store.put(key, watch, now() + KEEP_MESSAGES);
    }
    const alert: Alert = { id: random(16), at: now(), about: reader.id, name: reader.name, risk, seen: known, ...(sender.demo && { practice: true as const }) };
    const tail = `${alert.at}:${alert.id}`;
    await store.put(key, { ...watch, tail }, now() + KEEP_MESSAGES);
    const also = (await this.helpers(reader)).map((h) => h.user);
    await store.put(`sent:${reader.id}:${tail}`, alert, now() + KEEP_ALERTS);
    for (const u of [to.user, ...also]) if (u.id !== sender.id) await this.tell(u, alert);
    await this.count(reader, { alerts: 1 }, practice);
  }
  /** Puts an alert in front of one guardian. An urgent one is looked at again if nobody opens it. */
  async tell(u: User, alert: Alert) {
    const { store, now } = this.d;
    const tail = `${alert.at}:${alert.id}`;
    await store.put(`alert:${u.id}:${tail}`, alert, now() + KEEP_ALERTS);
    if (alert.risk === 'urgent') await store.put(`due:${alert.at + UNANSWERED}:${alert.id}`, { child: alert.about, tail }, now() + DAY);
    await this.buzz(u.id);
  }
  async addToAlert(reader: User, tail: string, seen: Behaviour[]) {
    const { store, now } = this.d;
    const keys = [`sent:${reader.id}:${tail}`, ...[reader.guardian, reader.trusted, ...Object.keys(reader.helpers ?? {})].filter(Boolean).map((u) => `alert:${u}:${tail}`)];
    for (const key of keys) {
      const old = await store.get<Alert>(key);
      if (old) await store.put(key, { ...old, seen, read: undefined }, now() + KEEP_ALERTS);
    }
  }
  /** Adds the signs the AI found to the messages that hold its quotes. */
  async reviewed(list: { key: string; value: Message }[], reader: string): Promise<boolean> {
    const lines = list.map(({ value: m }) => finalText(prepare(`${m.from === reader ? 'Me' : 'Person A'}: ${m.text.replace(/\s+/g, ' ').slice(0, 180)}`)));
    const answer = await this.d.review!(lines.join('\n')).catch(() => null);
    if (!answer) return false;
    await Promise.all(
      list.map(({ key, value: m }, i) => {
        if (m.from === reader) return;
        const extra = answer.findings.filter((f) => !m.signs.includes(f.sign) && f.quotes.some((q) => normalise(lines[i]).includes(normalise(q)))).map((f) => f.sign);
        return extra.length ? this.d.store.put(key, { ...m, signs: [...m.signs, ...extra] }, m.at + KEEP_MESSAGES) : undefined;
      }),
    );
    return true;
  }

  /** Stores a message, reads it for the person who gets it, and alerts if needed. */
  async deliver(me: User, to: User, message: string, family: boolean) {
    const { store, now, later } = this.d;
    // Never the same moment as the message before, because the order decides the pattern.
    const before = (await this.messages(me.id, to.id, 1))[0]?.value.at ?? 0;
    const at = Math.max(now(), before + 1);
    const until = family || me.demo ? null : await this.quietUntil(to);
    const m: Message = { from: me.id, text: message, at, signs: signsIn(message).map((s) => s.sign), ...(until && { hold: until }) };
    await store.put(`msg:${this.pairKey(me.id, to.id)}:${String(at).padStart(14, '0')}:${random(4)}`, m, at + KEEP_MESSAGES);
    const last: Last = { text: message.slice(0, 80), at, me: true, read: true };
    await store.put(`last:${me.id}:${to.id}`, last, at + KEEP_MESSAGES);
    const theirs = `last:${to.id}:${me.id}`;
    const held = until && { hold: until, prev: this.shown(await store.get<Last>(theirs)) };
    await store.put(theirs, { ...last, me: false, read: false, ...held }, at + KEEP_MESSAGES);
    if (!family) {
      await this.listen(me, to, message);
      await this.listen(to, me, message);
      await this.lookAtYes(me, to);
    }
    if (to.demo) return;
    const work = this.watch(to, me);
    if (later && this.d.review) later(work);
    else await work;
  }
  /** Someone may have just agreed to something serious. Only they are told that a yes can be taken back. */
  async lookAtYes(me: User, to: User) {
    if (me.demo) return;
    const sign = gaveIn(this.turns(await this.messages(me.id, to.id, 5), me.id));
    if (sign && (await this.d.store.add(`yes:${me.id}:${to.id}`, 1, this.d.now() + 60 * MINUTE))) await this.addNote(me.id, { kind: 'yes', sign });
  }
  /** Rohan's next line. */
  async demoLine(me: User, demo: User, mood: Mood) {
    const key = `rohan:${demo.id}`;
    const was = await this.d.store.get<{ mood: Mood; next: number }>(key);
    const next = was?.mood === mood ? was.next : 0;
    if (next < ROHAN[mood].length) await this.deliver(demo, me, ROHAN[mood][next], false);
    await this.d.store.put(key, { mood, next: next + 1 }, this.d.now() + KEEP_MESSAGES);
  }

  /** Counts for one child's last seven days. Chats inside the family are left out. */
  async week(c: User): Promise<WeekReport> {
    const { store, now } = this.d;
    const to = now();
    const zone = (c.zone ?? NEPAL) * MINUTE; // Nepal is 5 hours 45 minutes ahead of UTC.
    const midnight = Math.floor((to + zone) / DAY) * DAY - zone;
    const days = Array.from({ length: 7 }, (_, i) => ({ at: midnight - (6 - i) * DAY, received: 0, signs: 0 }));
    const from = days[0].at;
    const seen = new Map<Behaviour, number>();
    let practice = false;
    let [people, newPeople, received, sent] = [0, 0, 0, 0];
    for (const { key } of await store.list(`link:${c.id}:`, MAX_CONTACTS)) {
      const other = key.split(':')[2];
      if (other === c.guardian || c.helpers?.[other]) continue;
      const list = (await this.messages(c.id, other)).filter((m) => m.value.at >= from);
      if (!list.length) continue;
      people++;
      if ((await this.user(other))?.demo) practice = true;
      if (((await this.pair(c.id, other))?.since ?? 0) >= from) newPeople++;
      for (const { value: m } of list) {
        if (m.from === c.id) {
          sent++;
          continue;
        }
        received++;
        const d = days[Math.min(6, Math.floor((m.at - from) / DAY))];
        d.received++;
        if (m.signs.length) d.signs++;
      }
      for (const s of findPattern(this.turns(list, c.id)).seen) seen.set(s.behaviour, (seen.get(s.behaviour) ?? 0) + 1);
    }
    const alerts = (await store.list<Alert>(`sent:${c.id}:`)).map((a) => a.value).filter((a) => a.at >= from && !a.ask);
    const kept = new Map((await store.list<Day>(`day:${c.id}:`, 31)).map((d) => [d.key.split(':')[2], d.value]));
    const month = Array.from({ length: 30 }, (_, i) => {
      const at = midnight - (29 - i) * DAY;
      const d = kept.get(new Date(at + zone).toISOString().slice(0, 10));
      return { at, received: d?.got ?? 0, flagged: d?.flagged ?? 0 };
    });
    return {
      month,
      practice,
      name: c.name,
      from,
      to,
      people,
      newPeople,
      received,
      sent,
      days,
      behaviours: [...seen].map(([behaviour, chats]) => ({ behaviour, chats })).sort((a, b) => b.chats - a.chats),
      alerts: { strong: alerts.filter((a) => a.risk === 'strong').length, urgent: alerts.filter((a) => a.risk === 'urgent').length, read: alerts.filter((a) => a.read).length },
    };
  }

  /** A child as a guardian sees them. */
  async childView(c: User, role: Child['role']): Promise<Child> {
    const { store } = this.d;
    const adult = !this.minor(c);
    const other = (k: string) => k.split(':')[2];
    let asks: Child['asks'] = [];
    if (!adult && role !== 'watch') {
      const all = (await Promise.all((await store.list(`link:${c.id}:`, MAX_CONTACTS)).map((l) => this.contact(c, other(l.key))))).flatMap((x) => (x ? [x] : []));
      if (await this.secure(c)) this.compare(all.map((x) => x.view));
      asks = all.filter((x) => x.view.state === 'parent').map((x) => ({ id: x.other.id, name: x.other.name, username: x.other.username, adult: !this.minor(x.other), ...(x.view.like && { like: x.view.like }) }));
    }
    const guardians = (await Promise.all(Object.entries(c.helpers ?? {}).map(async ([uid, r]) => ({ id: uid, name: (await this.user(uid))?.name ?? '', role: r })))).filter((g) => g.name);
    return { id: c.id, name: c.name, username: c.username, born: c.born, adult, approve: c.approve !== false, quiet: c.quiet ?? null, words: c.words ?? [], guardians, role, plan: adult ? 'free' : await this.planOf(c), asks };
  }
  /** Marks new contacts that look like someone already known. */
  compare(contacts: Contact[]) {
    const known = contacts.filter((c) => c.state === 'ok' && !c.demo);
    for (const c of contacts) {
      const like = ['answer', 'parent'].includes(c.state) ? alike(c, known) : null;
      if (like) c.like = like;
    }
  }

  async home(me: User, caller: Caller): Promise<HomeView> {
    const { store, now } = this.d;
    const mine = await this.mine(me);
    await this.daily(me, mine);
    for (const { value: a } of await store.list<Alert>(`alert:${me.id}:`, 10)) {
      if (a.risk === 'urgent' && !a.read && now() - a.at > UNANSWERED) await this.unanswered(a.about, `${a.at}:${a.id}`);
    }
    const [alerts, sent, links, to, also, quietUntil, notes, seenAt, payer] = await Promise.all([
      store.list<Alert>(`alert:${me.id}:`, 50),
      store.list<Alert>(`sent:${me.id}:`, 50),
      store.list(`link:${me.id}:`, MAX_CONTACTS),
      this.alertsTo(me),
      this.helpers(me),
      this.quietUntil(me),
      store.list<Note>(`note:${me.id}:`, 40),
      store.get<number>(`seen:${me.id}`),
      this.payer(me),
    ]);
    const other = (k: string) => k.split(':')[2];
    const all = await Promise.all(mine.map(({ child, role }) => this.childView(child, role)));
    const contacts = (await Promise.all(links.map((l) => this.contact(me, other(l.key))))).flatMap((c) => (c ? [c.view] : []));
    if (payer?.safe) this.compare(contacts);
    const opener = await this.opener(me, caller);
    const pin = await this.pinOf(me);
    if (pin) {
      const shut = new Set((await store.list(`lock:${me.id}:`)).map((l) => other(l.key)));
      const lock = shut.size && (await this.unlocked(caller)) ? 'open' : 'shut';
      for (const [i, c] of contacts.entries()) {
        if (shut.has(c.id)) contacts[i] = lock === 'open' ? { ...c, lock } : { ...c, lock, name: '', username: '', family: false, demo: false, last: null, risk: 'none', like: undefined };
      }
    }
    const cared = (list: { value: Alert }[], own: boolean) =>
      Promise.all(list.map(async ({ value: a }) => {
        const care = await store.get<Care>(`care:${a.id}`);
        return care ? { ...a, care: own ? { ...care, notes: [] } : care } : a;
      }));
    const minors = mine.filter((x) => this.minor(x.child)).map((x) => x.child);
    return {
      me: {
        id: me.id, name: me.name, username: me.username, age: ageOn(me.born, now()), child: this.managed(me), needsPassword: !me.hash && !this.minor(me),
        plan: payer?.plan ?? 'free', safe: Boolean(payer?.safe), twoStep: Boolean(me.totp?.on), noticeAt: me.noticeAt ?? EVENING, daily: !me.calm, words: me.words ?? [], gate: Boolean(me.gate),
      },
      back: opener && { name: opener.name, username: opener.username, pin: this.byGate(opener) },
      alertsTo: to && { name: to.user.name, kind: to.kind },
      alsoTo: also.map(({ id, name }) => ({ id, name })),
      quietUntil,
      pin: pin ? { off: pin.off ?? null } : null,
      children: all.filter((c) => c.role === 'parent'),
      helping: all.filter((c) => c.role !== 'parent' && !c.adult),
      today: await Promise.all((minors.length ? minors : [me]).map((u) => this.todayOf(u))),
      notes: notes.map(({ value: n }) => ({ ...n, fresh: n.at > (seenAt ?? 0) })).reverse(),
      alerts: (await cared(alerts, false)).reverse(),
      sent: (await cared(sent, true)).reverse(),
      contacts,
    };
  }
  get deps() {
    return this.d;
  }
}

/** The push services of Chrome, Firefox, Safari and Edge. Nothing else is ever contacted. */
const PUSH_HOSTS = /^https:\/\/(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/[\w\-./:?=&%~]+$/;

type OpenOp = (this: Family, body: Body, caller: Caller) => Promise<Reply>;
type SignedOp = (this: Family, body: Body, me: User, caller: Caller) => Promise<Reply | void>;

/** Steps that need no session. Every one is slowed down, because these are the ones worth guessing at. */
const OPEN: Record<string, OpenOp> = Object.assign(Object.create(null), {
  async signup(body, caller) {
    const { store, now } = this.deps;
    const u: User = { id: random(16), name: text(body, 'name', 40), username: newUsername(body), born: born(body, now()), epoch: 0 };
    if (this.minor(u)) no('young');
    const p = proof(body);
    await this.slow('signup', caller.address, 20, 60 * MINUTE);
    if (!(await store.add(`name:${u.username}`, u.id))) no('taken');
    const recovery = await this.lock(u, p);
    await this.save(u);
    return { ...(await this.session(u, deviceIn(body), true)), body: { ok: true, recovery } };
  },
  async login(body, caller) {
    const name = username(body);
    const p = proof(body);
    await this.slow('login-pair', `${name}:${caller.address}`, 6, 15 * MINUTE);
    await this.slow('login-from', caller.address, 60, 15 * MINUTE);
    await this.slow('login-name', name, 60, 15 * MINUTE);
    const uid = await this.deps.store.get<string>(`name:${name}`);
    const u = uid ? await this.user(uid) : null;
    // The same work and the same answer whether or not the username exists.
    const ok = (await sha(`${u?.salt ?? 'none'}:${p}`)) === u?.hash;
    if (!ok) no('wrong');
    if (u!.totp?.on) {
      if (typeof body.digits !== 'string') no('totp');
      const used = await checkCode(u!.totp.secret, body.digits as string, this.deps.now(), u!.totp.used);
      if (used === null) return no('digits');
      u!.totp.used = used;
      await this.save(u!);
    }
    return this.session(u!, deviceIn(body));
  },
  async recover(body, caller) {
    const name = username(body);
    const p = proof(body);
    const typed = plainCode(text(body, 'code', 60));
    await this.slow('recover-from', caller.address, 10, 60 * MINUTE);
    await this.slow('recover-name', name, 20, 60 * MINUTE);
    const uid = await this.deps.store.get<string>(`name:${name}`);
    const u = uid ? await this.user(uid) : null;
    if ((await sha(`${u?.salt ?? 'none'}:${typed}`)) !== u?.recovery) no('wrong');
    const recovery = await this.lock(u!, p);
    // The recovery code also stands in for a lost phone.
    delete u!.totp;
    await this.endAll(u!);
    await this.save(u!);
    return { ...(await this.session(u!, deviceIn(body))), body: { ok: true, recovery } };
  },
  async pair(body, caller) {
    const typed = plainCode(text(body, 'code', 40));
    await this.slow('pair-from', caller.address, 15, 15 * MINUTE);
    await this.slow('pair-all', 'x', 600, 15 * MINUTE);
    const uid = await this.deps.store.take<string>(`code:child:${await sha(typed)}`);
    const u = uid ? await this.user(uid) : null;
    return u && this.managed(u) ? this.session(u, deviceIn(body)) : no('code');
  },
  async logout(_, caller) {
    await this.end(caller);
    return { body: { ok: true }, token: '' };
  },
} satisfies Record<string, OpenOp>);

async function childCode(f: Family, c: User): Promise<string> {
  const { store, now } = f.deps;
  // Only the newest code works.
  const old = await store.take<string>(`latest:${c.id}`);
  if (old) await store.del(old);
  const fresh = code(8);
  const key = `code:child:${await sha(fresh)}`;
  await store.put(key, c.id, now() + 15 * MINUTE);
  await store.put(`latest:${c.id}`, key, now() + 15 * MINUTE);
  return `${fresh.slice(0, 4)}-${fresh.slice(4)}`;
}
const adultOnly = (f: Family, me: User) => {
  if (f.minor(me)) no('forbidden');
};

const SIGNED: Record<string, SignedOp> = {
  async home(_, me, caller) {
    return { body: await this.home(me, caller) };
  },

  // ---------- a parent and their child ----------
  async childAdd(body, me) {
    const { store, now } = this.deps;
    adultOnly(this, me);
    const c: User = { id: random(16), name: text(body, 'name', 40), username: newUsername(body), born: born(body, now()), guardian: me.id, approve: true, epoch: 0 };
    if (!this.minor(c)) no('grown');
    if ((await store.list(`child:${me.id}:`)).length >= MAX_CHILDREN) no('limit');
    await this.slow('child', me.id, 20, DAY);
    if (!(await store.add(`name:${c.username}`, c.id))) no('taken');
    await this.save(c);
    await store.put(`child:${me.id}:${c.id}`, now());
    await this.savePair({ a: me.id, b: c.id, yes: { [me.id]: true, [c.id]: true }, parent: { [c.id]: true } });
    return { body: { id: c.id, code: await childCode(this, c) } };
  },
  async childCode(body, me) {
    const c = await this.child(me, id(body));
    await this.slow('code', me.id, 20, 60 * MINUTE);
    return { body: { code: await childCode(this, c) } };
  },
  /** Turns this device into the child's. Coming back takes the parent's code or password, because this session ends. */
  async childEnter(body, me, caller) {
    const c = await this.child(me, id(body));
    if (!me.gate && body.pin !== undefined) await this.setGate(me, body);
    await this.end(caller);
    return this.session(c, deviceIn(body), true, { id: me.id, epoch: me.epoch });
  },
  /** Back to the parent's portal, on the device where the parent opened the child's. */
  async parentBack(body, me, caller) {
    const u = await this.opener(me, caller);
    if (!u || !this.byGate(u)) return no('missing');
    const typed = pinIn(body);
    await this.slow('gate-day', me.id, 20, DAY);
    await this.slow('gate', me.id, 5, 15 * MINUTE);
    if ((await sha(`${u.gate!.salt}:${typed}`)) !== u.gate!.hash) no('pin');
    await this.deps.store.del(`hit:gate:${me.id}`);
    await this.deps.store.del(`hit:gate-day:${me.id}`);
    await this.end(caller);
    return this.session(u, deviceIn(body), true);
  },
  async gateSet(body, me) {
    adultOnly(this, me);
    await this.setGate(me, body);
  },
  async childSignOut(body, me) {
    const c = await this.child(me, id(body));
    await this.endAll(c);
    await this.save(c);
  },
  async childApprove(body, me) {
    const c = await this.child(me, id(body), 'manage');
    if (typeof body.on !== 'boolean') no('bad');
    c.approve = body.on as boolean;
    await this.save(c);
  },
  async childRemove(body, me) {
    await this.wipe(await this.child(me, id(body)));
  },
  async childContact(body, me) {
    const c = await this.child(me, id(body), 'manage');
    const other = id(body, 'other');
    const p = await this.pair(c.id, other);
    if (!p) return no('missing');
    if (body.yes === true) {
      p.parent[c.id] = true;
      await this.savePair(p);
      if ((await this.deps.store.get(`block:${c.id}:${other}`)) === 'parent') await this.deps.store.del(`block:${c.id}:${other}`);
    } else {
      // A block set by the parent can only be lifted by the parent.
      await this.deps.store.put(`block:${c.id}:${other}`, 'parent');
    }
  },

  // ---------- paid extras. Alerts, blocking and help are never among them ----------
  /** This is a concept: nothing is charged, so anyone can switch plans. */
  async plan(body, me) {
    adultOnly(this, me);
    const plan = PLANS.find((p) => p === body.plan);
    if (!plan || typeof body.safe !== 'boolean') return no('bad');
    if (plan === 'free') delete me.plan;
    else me.plan = plan;
    if (body.safe) me.safe = true;
    else delete me.safe;
    await this.save(me);
  },
  async childQuiet(body, me) {
    const c = await this.child(me, id(body), 'manage');
    if (body.on === false) delete c.quiet;
    else {
      if (!(await this.paid(c))) no('plan');
      const [from, to, zone] = [hourIn(body.from), hourIn(body.to), zoneIn(body.zone)];
      if (from === to) no('bad');
      c.quiet = { from, to, zone };
    }
    await this.save(c);
  },
  async childWords(body, me) {
    const c = await this.child(me, id(body), 'manage');
    if (!Array.isArray(body.words) || body.words.length > MAX_WORDS) return no('bad');
    const words = [...new Set(body.words.map((w) => text({ w }, 'w', 30)))];
    if (words.some((w) => w.length < 3)) no('bad');
    if (words.length && !(await this.paid(c))) no('plan');
    if (words.length) c.words = words;
    else delete c.words;
    await this.save(c);
  },

  // ---------- several guardians ----------
  async guardianInvite(body, me) {
    const c = await this.child(me, id(body));
    if (body.role !== 'watch' && body.role !== 'manage') return no('bad');
    if (me.plan !== 'family') no('plan');
    if (Object.keys(c.helpers ?? {}).length >= MAX_HELPERS) no('limit');
    await this.slow('guardian', me.id, 20, 60 * MINUTE);
    const fresh = code(8);
    await this.deps.store.put(`code:guardian:${await sha(fresh)}`, { child: c.id, from: me.id, role: body.role }, this.deps.now() + DAY);
    return { body: { code: `${fresh.slice(0, 4)}-${fresh.slice(4)}` } };
  },
  async guardianAccept(body, me) {
    adultOnly(this, me);
    await this.slow('accept', me.id, 10, 15 * MINUTE);
    const { store } = this.deps;
    const key = `code:guardian:${await sha(plainCode(text(body, 'code', 40)))}`;
    const row = await store.get<{ child: string; from: string; role: Role }>(key);
    if (row?.from === me.id) no('code');
    const c = row && (await store.take(key)) ? await this.user(row.child) : null;
    // The parent may have changed the plan, or the child may have been removed, since the code was made.
    if (!c || c.gone || c.guardian !== row!.from || !this.minor(c) || (await this.planOf(c)) !== 'family') return no('code');
    if (!c.helpers?.[me.id] && Object.keys(c.helpers ?? {}).length >= MAX_HELPERS) no('limit');
    c.helpers = { ...c.helpers, [me.id]: row!.role };
    await this.save(c);
    await store.put(`helps:${me.id}:${c.id}`, this.deps.now());
    return { body: { name: c.name } };
  },
  async guardianRole(body, me) {
    const c = await this.child(me, id(body));
    const who = id(body, 'who');
    if (!c.helpers?.[who] || (body.role !== 'watch' && body.role !== 'manage')) return no('bad');
    c.helpers[who] = body.role;
    await this.save(c);
  },
  /** The parent can remove anyone. A helper can stop helping. */
  async guardianRemove(body, me) {
    const c = await this.user(id(body));
    const who = body.who === undefined ? me.id : id(body, 'who');
    if (!c || !c.helpers?.[who] || (c.guardian !== me.id && who !== me.id)) return no('forbidden');
    await this.dropHelper(c, who);
  },
  /** Who looks after an alert, so that five people do not all call at once, or nobody does. */
  async care(body, me) {
    const { store, now } = this.deps;
    const row = (await store.list<Alert>(`alert:${me.id}:`)).find((a) => a.value.id === id(body));
    if (!row) return no('missing');
    const c = await this.child(me, row.value.about, 'watch');
    if ((await this.planOf(c)) !== 'family') no('plan');
    if (body.state !== 'taken' && body.state !== 'done') return no('bad');
    const key = `care:${row.value.id}`;
    const was = await store.get<Care>(key);
    const notes = was?.notes ?? [];
    if (body.note !== undefined) notes.push({ name: me.name, text: text(body, 'note', 300), at: now() });
    const same = was?.state === body.state;
    await store.put(key, { state: body.state, name: same ? was.name : me.name, at: same ? was.at : now(), notes: notes.slice(-20) } satisfies Care, now() + KEEP_ALERTS);
    if (!row.value.read) await SIGNED.alertRead.call(this, { id: row.value.id }, me, { token: null, address: '' });
    if (same) return;
    for (const u of [c, ...(await this.guardians(c))]) if (u.id !== me.id) await this.addNote(u.id, { kind: 'case', name: me.name, ...(body.state === 'done' && { done: true as const }) });
  },
  /** A guardian asks for a child by id. A child asks without one and sees exactly the same page. */
  async week(body, me) {
    const c = this.managed(me) ? me : await this.child(me, id(body), 'watch');
    if (!(await this.paid(c))) no('plan');
    return { body: await this.week(c) };
  },

  // ---------- notices ----------
  async notesSeen(_, me) {
    await this.deps.store.put(`seen:${me.id}`, this.deps.now(), this.deps.now() + KEEP_NOTES);
  },
  async notices(body, me) {
    if (body.zone !== undefined) me.zone = zoneIn(body.zone);
    if (body.at !== undefined) me.noticeAt = hourIn(body.at);
    if (body.on === false) me.calm = true;
    else if (body.on === true) delete me.calm;
    await this.save(me);
  },
  /** An address from the browser's own push service, for notices while the app is closed. */
  async pushAdd(body, me) {
    const { store, now } = this.deps;
    const endpoint = text(body, 'endpoint', 600);
    if (!PUSH_HOSTS.test(endpoint)) no('bad');
    await this.slow('push', me.id, 20, DAY);
    await store.put(`push:${me.id}:${(await sha(endpoint)).slice(0, 32)}`, endpoint, now() + KEEP_SESSION);
  },

  // ---------- the security add-on ----------
  async totpStart(_, me) {
    adultOnly(this, me);
    if (!me.safe) no('plan');
    if (me.totp?.on) no('forbidden');
    me.totp = { secret: newSecret(), on: false };
    await this.save(me);
    return { body: { secret: me.totp.secret } };
  },
  async totpOn(body, me) {
    if (!me.totp || me.totp.on) return no('forbidden');
    await this.slow('totp', me.id, 10, 15 * MINUTE);
    const used = await checkCode(me.totp.secret, text(body, 'digits', 6), this.deps.now());
    if (used === null) return no('digits');
    me.totp = { ...me.totp, on: true, used };
    await this.save(me);
  },
  /** Needs the password, but never a plan: nobody may be locked out for not paying. */
  async totpOff(body, me) {
    await this.slow('totp', me.id, 10, 15 * MINUTE);
    if ((await sha(`${me.salt}:${proof(body)}`)) !== me.hash) no('wrong');
    delete me.totp;
    await this.save(me);
  },
  async devices(body, me, caller) {
    const u = body.id === undefined ? me : await this.child(me, id(body));
    if (!(await this.secure(u))) no('plan');
    const here = await sha(caller.token!);
    const list = await this.deps.store.list<DeviceRow>(`dev:${u.id}:`, 30);
    return { body: { devices: list.map(({ value: d }): Device => ({ id: d.id, name: d.name, at: d.at, last: d.last, here: d.hash === here })).sort((a, b) => b.last - a.last) } };
  },
  async deviceOut(body, me) {
    const u = body.child === undefined ? me : await this.child(me, id(body, 'child'));
    const row = await this.deps.store.take<DeviceRow>(`dev:${u.id}:${id(body)}`);
    if (row) await this.deps.store.del(`sess:${row.hash}`);
  },
  /** Signing out everywhere is free. */
  async outAll(_, me) {
    await this.endAll(me);
    await this.save(me);
    return { body: { ok: true }, token: '' };
  },

  // ---------- an adult and someone they trust ----------
  async trustInvite(_, me) {
    adultOnly(this, me);
    await this.slow('trust', me.id, 20, 60 * MINUTE);
    const c = code(8);
    await this.deps.store.put(`code:trust:${await sha(c)}`, me.id, this.deps.now() + DAY);
    return { body: { code: `${c.slice(0, 4)}-${c.slice(4)}` } };
  },
  async trustAccept(body, me) {
    adultOnly(this, me);
    await this.slow('accept', me.id, 10, 15 * MINUTE);
    const key = `code:trust:${await sha(plainCode(text(body, 'code', 40)))}`;
    const uid = await this.deps.store.get<string>(key);
    if (uid === me.id) no('code'); // Do not use up your own invitation.
    const u = uid && (await this.deps.store.take<string>(key)) ? await this.user(uid) : null;
    if (!u) return no('code');
    u.trusted = me.id;
    await this.save(u);
    return { body: { name: u.name } };
  },
  async trustRemove(_, me) {
    delete me.trusted;
    await this.save(me);
  },

  // ---------- chat ----------
  async contactAdd(body, me) {
    const { store } = this.deps;
    const name = username(body);
    await this.slow('contact', me.id, 20, 60 * MINUTE);
    if ((await store.list(`link:${me.id}:`)).length >= MAX_CONTACTS) no('limit');
    const uid = await store.get<string>(`name:${name}`);
    // The answer is the same if nobody has this name or they blocked you, so names cannot be fished for.
    if (!uid || uid === me.id || (await this.user(uid))?.gone !== undefined || (await this.blocked(me.id, uid))) return;
    const p = (await this.pair(me.id, uid)) ?? { a: me.id, b: uid, yes: {}, parent: {}, since: this.deps.now() };
    p.yes[me.id] = true;
    await this.savePair(p);
  },
  async contactAnswer(body, me) {
    const other = id(body);
    const p = await this.pair(me.id, other);
    if (!p) return no('missing');
    // Only a new request can be declined. Otherwise this would let the other side erase the messages.
    if (p.yes[me.id]) return no('forbidden');
    if (body.yes !== true) return void (await this.wipePair(me.id, other));
    p.yes[me.id] = true;
    await this.savePair(p);
  },
  async contactBlock(body, me, caller) {
    const other = id(body);
    await this.pass(me, other, caller);
    if (!(await this.pair(me.id, other))) return no('missing');
    const key = `block:${me.id}:${other}`;
    if ((await this.deps.store.get(key)) === 'parent') return no('forbidden');
    if (body.on === false) await this.deps.store.del(key);
    else await this.deps.store.put(`block:${me.id}:${other}`, 1);
  },
  async thread(body, me, caller) {
    const c = await this.contact(me, id(body));
    if (!c) return no('missing');
    await this.pass(me, c.other.id, caller);
    if (!['ok', 'blocked', 'gone'].includes(c.view.state)) return no('forbidden');
    // A message sent in quiet hours is not here yet for the child. It is already checked, and alerts have gone out.
    const list = (await this.messages(me.id, c.other.id)).filter(({ value: m }) => m.from === me.id || !m.hold || m.hold <= this.deps.now());
    if (c.view.last && !c.view.last.read) {
      const key = `last:${me.id}:${c.other.id}`;
      const row = await this.deps.store.get<Last>(key);
      const waiting = row?.hold && row.hold > this.deps.now();
      if (row) await this.deps.store.put(key, waiting ? { ...row, prev: row.prev && { ...row.prev, read: true } } : { ...row, read: true }, row.at + KEEP_MESSAGES);
    }
    const turns = this.turns(list, me.id);
    // A yes stays in view until the talk has moved on.
    const yes = c.view.family ? null : ([0, 1, 2, 3].map((back) => gaveIn(turns.slice(0, turns.length - back))).find((s) => s !== null) ?? null);
    const view: ThreadView = {
      contact: c.view,
      messages: list.map(({ key, value: m }) => ({ id: key.split(':').slice(2).join(':'), me: m.from === me.id, text: m.text, at: m.at, signs: m.from === me.id ? [] : m.signs })),
      pattern: findPattern(turns),
      stages: stages(turns),
      yes,
      selfHarm: list.some((m) => mentionsSelfHarm(m.value.text)),
      ...(c.other.demo && { mood: (await this.deps.store.get<{ mood: Mood }>(`rohan:${c.other.id}`))?.mood ?? 'friend' }),
    };
    return { body: view };
  },
  async send(body, me, caller) {
    const { store } = this.deps;
    const message = text(body, 'text', MAX_MESSAGE);
    const c = await this.contact(me, id(body));
    if (!c || c.view.state !== 'ok') return no('forbidden');
    await this.pass(me, c.other.id, caller);
    await this.slow('send', me.id, 40, MINUTE);
    // Someone who has been blocked is not told.
    if (await store.get(`block:${c.other.id}:${me.id}`)) return;
    await this.deliver(me, c.other, message, c.view.family);
    if (!c.other.demo) return;
    // Rohan answers in the way chosen last. As a stranger he starts by himself, when asked to.
    const said = await store.get<{ mood: Mood; next: number }>(`rohan:${c.other.id}`);
    if (said?.mood === 'stranger') return void (await this.demoLine(me, c.other, 'stranger'));
    // The page may have an AI that answers for him. Then it says so, and sends the answer with demoSay.
    if (body.wait === true) return;
    await this.deliver(c.other, me, chatBack(message, (await this.messages(me.id, c.other.id, 50)).length), false);
  },
  /**
   * Hides a chat behind a code on this person's own phone. The first lock sets the code. It does not
   * touch the check: `watch` never looks at locks, so an alert still goes out, without the words.
   */
  async lockSet(body, me, caller) {
    const { store, now } = this.deps;
    const other = id(body);
    if (!(await this.pair(me.id, other))) no('missing');
    if (body.on === false) {
      await this.pass(me, other, caller);
      return store.del(`lock:${me.id}:${other}`);
    }
    if (!(await this.pinOf(me))) {
      const salt = random(16);
      me.pin = { salt, hash: await sha(`${salt}:${pinIn(body)}`) };
      await this.save(me);
      await store.put(`open:${await sha(caller.token!)}`, 1, now() + KEEP_OPEN);
    }
    await store.put(`lock:${me.id}:${other}`, 1);
  },
  async lockOpen(body, me, caller) {
    const pin = await this.pinOf(me);
    if (!pin) return;
    const typed = pinIn(body);
    await this.slow('pin', me.id, 8, 15 * MINUTE);
    if ((await sha(`${pin.salt}:${typed}`)) !== pin.hash) no('pin');
    // Only wrong tries count, so opening a chat often never shuts anyone out.
    await this.deps.store.del(`hit:pin:${me.id}`);
    // Whoever remembers it again keeps it.
    if (pin.off) {
      delete pin.off;
      await this.save(me);
    }
    await this.deps.store.put(`open:${await sha(caller.token!)}`, 1, this.deps.now() + KEEP_OPEN);
  },
  async lockShut(_, _me, caller) {
    await this.deps.store.del(`open:${await sha(caller.token!)}`);
  },
  /** Nothing is erased and nothing opens now. In a week the code ends, and every message from today is gone by then. */
  async lockForgot(_, me) {
    const pin = await this.pinOf(me);
    if (!pin || pin.off) return;
    pin.off = this.deps.now() + KEEP_MESSAGES;
    await this.save(me);
  },
  /** Asks one adult for help. It says who and how soon, and nothing else. */
  async askHelp(body, me) {
    const { store, now } = this.deps;
    if (typeof body.now !== 'boolean') no('bad');
    const to = body.who === undefined ? (await this.alertsTo(me))?.user : (await this.helpers(me)).find((h) => h.id === id(body, 'who'))?.user;
    if (!to) return no('missing');
    await this.slow('ask', me.id, 6, 60 * MINUTE);
    const alert: Alert = { id: random(16), at: now(), about: me.id, name: me.name, risk: body.now ? 'urgent' : 'strong', seen: [], ask: body.now ? 'now' : 'talk' };
    await store.put(`sent:${me.id}:${alert.at}:${alert.id}`, { ...alert, to: to.name }, now() + KEEP_ALERTS);
    await this.tell(to, alert);
    return { body: { name: to.name } };
  },
  /** Adds the made-up contact, or finds the one this person has. */
  async demoAdd(_, me) {
    const { store, now } = this.deps;
    const uid = await store.get<string>(`demo:${me.id}`);
    if (uid && (await this.contact(me, uid))) return { body: { id: uid } };
    const r: User = { id: random(16), name: 'Rohan', username: 'rohan_demo', born: '2000-01', epoch: 0, demo: me.id };
    await this.save(r);
    await store.put(`demo:${me.id}`, r.id);
    await this.savePair({ a: me.id, b: r.id, yes: { [me.id]: true, [r.id]: true }, parent: { [me.id]: true }, since: now() });
    return { body: { id: r.id } };
  },
  /** Makes Rohan write: the next line of a set, or words of your own. Or starts the chat again. */
  async demoSay(body, me, caller) {
    const r = await this.user(id(body));
    if (r?.demo !== me.id) return no('forbidden');
    await this.pass(me, r.id, caller);
    if (body.again === true) {
      const p = await this.pair(me.id, r.id);
      await this.wipePair(me.id, r.id);
      await this.deps.store.del(`rohan:${r.id}`);
      if (p) await this.savePair(p);
      return;
    }
    if ((await this.contact(me, r.id))?.view.state !== 'ok') return no('forbidden');
    await this.slow('send', me.id, 40, MINUTE);
    if (body.as === 'friend' || body.as === 'stranger') await this.demoLine(me, r, body.as);
    else if (typeof body.answer === 'string') await this.deliver(r, me, chatBack(body.answer.slice(0, MAX_MESSAGE), (await this.messages(me.id, r.id, 50)).length), false);
    else await this.deliver(r, me, text(body, 'text', MAX_MESSAGE), false);
  },

  // ---------- alerts and the account ----------
  async alertRead(body, me) {
    const { store, now } = this.deps;
    const wanted = id(body);
    const row = (await store.list<Alert>(`alert:${me.id}:`)).find((a) => a.value.id === wanted);
    if (!row) return no('missing');
    if (row.value.read) return;
    const read = { ...row.value, read: now() };
    await store.put(row.key, read, read.at + KEEP_ALERTS);
    const sent = `sent:${read.about}:${read.at}:${read.id}`;
    const mine = await store.get<Alert>(sent);
    await store.put(sent, { ...mine, ...read }, read.at + KEEP_ALERTS);
  },
  async password(body, me) {
    // Someone who has turned 18 takes over their own account.
    if (me.hash || this.minor(me)) no('forbidden');
    const recovery = await this.lock(me, proof(body));
    delete me.approve;
    delete me.quiet;
    delete me.words;
    for (const h of Object.keys(me.helpers ?? {})) await this.dropHelper(me, h);
    await this.save(me);
    return { body: { recovery } };
  },
  async remove(body, me) {
    if (this.managed(me)) no('forbidden');
    if (me.hash) {
      await this.slow('remove', me.id, 6, 15 * MINUTE);
      if ((await sha(`${me.salt}:${proof(body)}`)) !== me.hash) no('wrong');
    }
    for (const { key } of await this.deps.store.list(`child:${me.id}:`)) {
      const c = await this.user(key.split(':')[2]);
      if (c && !c.gone && this.minor(c)) await this.wipe(c);
      else if (c) {
        delete c.guardian;
        await this.save(c);
      }
    }
    await this.wipe(me);
    return { body: { ok: true }, token: '' };
  },
};
