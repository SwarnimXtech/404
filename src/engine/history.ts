import { signsIn } from './detect';
import { PRIORITY } from '../content/signs';
import type { SignId } from './types';

/** Reads a chat that was exported from WhatsApp, Instagram, Messenger or Telegram. Everything stays in the browser. */
export interface Entry {
  at: number;
  who: string;
  text: string;
}
export type Source = 'whatsapp' | 'meta' | 'telegram';
export interface History {
  source: Source;
  entries: Entry[];
  people: string[];
  /** The file never shows whether 03/04 is 3 April or 4 March. */
  unsureDates: boolean;
}
export class HistoryError extends Error {
  constructor(public kind: 'size' | 'format' | 'html' | 'empty') {
    super(kind);
  }
}

export const MAX_FILE = 60 * 1024 * 1024;
const LINE =
  /^\[?(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*([ap]\.?\s?m\.?)?\]?\s*(?:[-–]\s*)?(.*)$/iu;
const INVISIBLE = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const NOISE =
  /^(<.*(omitted|हटाइएको).*>|(image|video|audio|sticker|gif|document|contact card) omitted|<attached: .*>|.*\(file attached\)|null|missed (voice|video) call.*|(waiting for this message.*))$/iu;

const digits = (s: string) => s.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));

export function readWhatsApp(text: string): History {
  const rows: { a: number; b: number; c: number; h: number; m: number; s: number; pm?: string; rest: string }[] = [];
  for (const raw of text.replace(INVISIBLE, '').split(/\r?\n/)) {
    const m = digits(raw.slice(0, 40)).concat(raw.slice(40)).match(LINE);
    if (m) rows.push({ a: +m[1], b: +m[2], c: +m[3], h: +m[4], m: +m[5], s: +(m[6] ?? 0), pm: m[7]?.toLowerCase(), rest: m[8] });
    else if (rows.length && raw.trim()) rows[rows.length - 1].rest += `\n${raw.trim()}`;
  }
  const yearFirst = rows.some((r) => r.a > 31);
  const monthFirst = !yearFirst && rows.some((r) => r.b > 12) && !rows.some((r) => r.a > 12);
  const dayFirst = !yearFirst && rows.some((r) => r.a > 12);
  const entries: Entry[] = [];
  for (const r of rows) {
    const split = r.rest.indexOf(': ');
    if (split < 1 || split > 60) continue; // A notice from WhatsApp, not a message.
    const body = r.rest.slice(split + 2).trim();
    if (!body || NOISE.test(body)) continue;
    let [y, mo, d] = yearFirst ? [r.a, r.b, r.c] : monthFirst ? [r.c, r.a, r.b] : [r.c, r.b, r.a];
    if (y < 100) y += 2000;
    const h = r.pm ? (r.h % 12) + (r.pm.startsWith('p') ? 12 : 0) : r.h;
    entries.push({ at: new Date(y, mo - 1, d, h, r.m, r.s).getTime(), who: r.rest.slice(0, split).trim(), text: body });
  }
  return finish('whatsapp', entries, !yearFirst && !monthFirst && !dayFirst);
}

/** Meta writes UTF-8 bytes as if each were a character, so Nepali and emoji need decoding again. */
function repair(s: string): string {
  if (!/[\u0080-\u00ff]/.test(s) || /[^\u0000-\u00ff]/.test(s)) return s;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0)));
  } catch {
    return s;
  }
}

function readJson(text: string): History {
  let d: Record<string, unknown>;
  try {
    d = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new HistoryError('format');
  }
  if (!d || !Array.isArray(d.messages)) throw new HistoryError('format');
  const list = d.messages as Record<string, unknown>[];
  const str = (x: unknown) => (typeof x === 'string' ? x : '');
  if (list.some((m) => m && 'from' in m && 'date' in m)) {
    const flat = (x: unknown): string => (Array.isArray(x) ? x.map(flat).join('') : typeof x === 'object' && x ? str((x as { text?: unknown }).text) : str(x));
    return finish('telegram', list.filter((m) => m.type === 'message').map((m) => ({ at: Date.parse(str(m.date)), who: str(m.from), text: flat(m.text) })), false);
  }
  return finish(
    'meta',
    list.map((m) => ({
      at: Number(m.timestamp_ms ?? m.timestamp),
      who: repair(str(m.sender_name ?? m.senderName)),
      text: repair(str(m.content ?? m.text)),
    })),
    false,
  );
}

function finish(source: Source, all: Entry[], unsureDates: boolean): History {
  const entries = all.filter((e) => e.who && e.text.trim() && Number.isFinite(e.at)).sort((a, b) => a.at - b.at);
  if (!entries.length) throw new HistoryError('empty');
  const count = new Map<string, number>();
  for (const e of entries) count.set(e.who, (count.get(e.who) ?? 0) + 1);
  return { source, entries, people: [...count].sort((a, b) => b[1] - a[1]).map(([n]) => n), unsureDates };
}

/** WhatsApp can hand over a zip. Finds the chat inside without a library. */
async function unzipChat(buffer: ArrayBuffer): Promise<string> {
  const v = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new HistoryError('format');
  let at = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i > 0 && v.getUint32(at, true) === 0x02014b50; i--) {
    const method = v.getUint16(at + 10, true);
    const size = v.getUint32(at + 20, true);
    const full = v.getUint32(at + 24, true);
    const nameLength = v.getUint16(at + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength));
    const local = v.getUint32(at + 42, true);
    if (/(\.txt|message_1\.json)$/i.test(name)) {
      if (full > MAX_FILE) throw new HistoryError('size');
      const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const data = new Blob([buffer.slice(start, start + size)]);
      if (method === 0) return data.text();
      if (method === 8) return new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    at += 46 + nameLength + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  throw new HistoryError('format');
}

export async function readHistory(file: Blob): Promise<History> {
  if (file.size > MAX_FILE) throw new HistoryError('size');
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  let text: string;
  try {
    text = head[0] === 0x50 && head[1] === 0x4b ? await unzipChat(await file.arrayBuffer()) : await file.text();
  } catch (e) {
    throw e instanceof HistoryError ? e : new HistoryError('format');
  }
  const start = text.trimStart().slice(0, 200);
  if (/^<(!doctype|html)/i.test(start)) throw new HistoryError('html');
  return start.startsWith('{') ? readJson(text) : readWhatsApp(text);
}

export interface Moment {
  sign: SignId;
  at: number;
  quote: string;
  who: string;
}
export interface Story {
  from: number;
  to: number;
  total: number;
  theirs: number;
  /** Their messages sent from 10 PM to 5 AM. */
  night: number;
  /** Every line with a sign, in order. */
  moments: Moment[];
  /** The first time each sign appeared, in order. */
  firsts: (Moment & { times: number })[];
}

export function tell(history: History, me: string): Story {
  const theirs = history.entries.filter((e) => e.who !== me);
  const moments = theirs.flatMap((e) => signsIn(e.text).map((s) => ({ ...s, at: e.at, who: e.who })));
  const firsts: Story['firsts'] = [];
  for (const m of moments) {
    const seen = firsts.find((f) => f.sign === m.sign);
    if (seen) seen.times++;
    else firsts.push({ ...m, times: 1 });
  }
  return {
    from: history.entries[0].at,
    to: history.entries[history.entries.length - 1].at,
    total: history.entries.length,
    theirs: theirs.length,
    night: theirs.filter((e) => new Date(e.at).getHours() >= 22 || new Date(e.at).getHours() < 5).length,
    moments,
    firsts,
  };
}

/** The most telling lines, each with the message before and after, short enough for one check. */
export function excerpt(history: History, me: string, max: number): string {
  const { entries } = history;
  const line = (e: Entry) => `${e.who === me ? 'Me' : e.who}: ${e.text.replace(/\s*\n\s*/g, ' ').slice(0, 400)}`;
  const hits = entries
    .flatMap((e, i) => (e.who === me ? [] : signsIn(e.text).map((s) => ({ i, rank: PRIORITY.indexOf(s.sign), sign: s.sign }))))
    .sort((a, b) => a.rank - b.rank || a.i - b.i);
  const used = new Map<SignId, number>();
  const pick = new Set<number>();
  let size = 0;
  const add = (i: number) => {
    if (i < 0 || i >= entries.length || pick.has(i)) return;
    const n = line(entries[i]).length + 1;
    if (size + n > max) return;
    pick.add(i);
    size += n;
  };
  // Take a few of every sign before taking many of one.
  for (const round of [2, 6, 1000]) {
    for (const h of hits) {
      const n = used.get(h.sign) ?? 0;
      if (n >= round || pick.has(h.i)) continue;
      add(h.i);
      if (pick.has(h.i)) used.set(h.sign, n + 1);
      if (round === 2) [h.i - 1, h.i + 1].forEach(add);
    }
  }
  // With no known phrase in it, the latest part of the chat is still worth a full check.
  if (!hits.length) for (let i = entries.length - 1; i >= 0 && size < max * 0.9; i--) add(i);
  return [...pick].sort((a, b) => a - b).map((i) => line(entries[i])).join('\n');
}
