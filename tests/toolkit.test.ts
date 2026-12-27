import { describe, expect, it } from 'vitest';
import { deflateRawSync } from 'node:zlib';
import { excerpt, HistoryError, readHistory, readWhatsApp, tell } from '../src/engine/history';
import { readLink } from '../src/engine/link';
import { pdf, plain } from '../src/engine/paper';
import { score } from '../src/engine/score';
import { validate } from '../src/engine/validate';

const file = (s: string | Uint8Array<ArrayBuffer>) => new Blob([s]);
const day = (n: number) => new Date(n).toDateString();

describe('reading a whole exported chat', () => {
  const ANDROID = `05/12/2026, 9:14 pm - Messages and calls are end-to-end encrypted. No one outside of this chat can read them.
05/12/2026, 9:14\u202fpm - Rohan Dai: hello
05/12/2026, 9:15 pm - Sita: hi
13/12/2026, 11:40 pm - Rohan Dai: timi aru vanda dherai mature chau
14/12/2026, 11:59 pm - Rohan Dai: <Media omitted>
15/12/2026, 1:05 am - Rohan Dai: yo kura kasailai nabhana hai
second line: with a colon
16/12/2026, 4:00 pm - Sita: ok`;

  it('reads WhatsApp on Android, day first', () => {
    const h = readWhatsApp(ANDROID);
    expect(h.people).toEqual(['Rohan Dai', 'Sita']);
    expect(h.entries).toHaveLength(5);
    expect(h.unsureDates).toBe(false);
    expect(day(h.entries[0].at)).toBe('Sat Dec 05 2026');
    expect(h.entries[3].text).toContain('second line: with a colon');
    expect(new Date(h.entries[3].at).getHours()).toBe(1);
  });
  it('reads WhatsApp on iPhone and month-first dates', () => {
    const h = readWhatsApp('\u200e[12/25/26, 9:14:05 PM] Rohan: hello there\n[12/26/26, 12:01:00 AM] Me: hi');
    expect(day(h.entries[0].at)).toBe('Fri Dec 25 2026');
    expect(new Date(h.entries[1].at).getHours()).toBe(0);
  });
  it('reads Nepali digits and says when dates are ambiguous', () => {
    const h = readWhatsApp('०५/०४/२०२६, २१:१४ - रोहन: यो कुरा कसैलाई नभन');
    expect(h.unsureDates).toBe(true);
    expect(h.entries[0]).toMatchObject({ who: 'रोहन', text: 'यो कुरा कसैलाई नभन' });
  });
  it('tells the story: first signs, night share, counts', () => {
    const s = tell(readWhatsApp(ANDROID), 'Sita');
    expect(s.theirs).toBe(3);
    expect(s.night).toBe(2);
    expect(s.firsts.map((f) => f.sign)).toEqual(['flattery', 'secrecy']);
  });
  it('never counts the student\'s own lines', () => {
    expect(tell(readWhatsApp(ANDROID), 'Rohan Dai').moments).toEqual([]);
  });
  it('reads Instagram JSON, repairs its broken Nepali and sorts by time', async () => {
    const broken = Buffer.from('एक्लै आऊ', 'utf8').toString('latin1');
    const h = await readHistory(file(JSON.stringify({ participants: [], messages: [
      { sender_name: 'B', timestamp_ms: 2_000_000_000_000, content: broken },
      { sender_name: 'A', timestamp_ms: 1_900_000_000_000, content: 'hi' },
      { sender_name: 'A', timestamp_ms: 1_900_000_000_001 },
    ] })));
    expect(h.source).toBe('meta');
    expect(h.entries.map((e) => e.text)).toEqual(['hi', 'एक्लै आऊ']);
  });
  it('reads Telegram JSON with styled text', async () => {
    const h = await readHistory(file(JSON.stringify({ name: 'x', messages: [
      { type: 'service', date: '2026-12-01T10:00:00', from: 'A', text: 'joined' },
      { type: 'message', date: '2026-12-01T10:00:00', from: 'A', text: ['see ', { type: 'link', text: 'x.com' }] },
    ] })));
    expect(h.entries).toHaveLength(1);
    expect(h.entries[0].text).toBe('see x.com');
  });
  it('opens the zip that phones export', async () => {
    const name = Buffer.from('WhatsApp Chat with Rohan.txt');
    const data = deflateRawSync(Buffer.from(ANDROID));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10); central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(ANDROID.length, 24); central.writeUInt16LE(name.length, 28);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 10); end.writeUInt32LE(30 + name.length + data.length, 16);
    const h = await readHistory(file(new Uint8Array(Buffer.concat([local, name, data, central, name, end]))));
    expect(h.entries).toHaveLength(5);
  });
  it('says why a file cannot be used', async () => {
    const kind = (s: string) => readHistory(file(s)).then(() => 'ok', (e: HistoryError) => e.kind);
    expect(await kind('<!DOCTYPE html><html>')).toBe('html');
    expect(await kind('{"a":1}')).toBe('format');
    expect(await kind('just a note')).toBe('empty');
  });
  it('makes an excerpt within the limit, with context and in order', () => {
    const lines = Array.from({ length: 3000 }, (_, i) => `${String((i % 28) + 1).padStart(2, '0')}/${String(Math.floor(i / 280) + 1).padStart(2, '0')}/2026, 9:${String(i % 60).padStart(2, '0')} pm - ${i % 2 ? 'Rohan' : 'Sita'}: ${i % 100 === 1 ? 'kasailai nabhana hai' : i === 1777 ? 'natra photo viral gardinchu' : 'k cha khabar'}`);
    const h = readWhatsApp(lines.join('\n'));
    const x = excerpt(h, 'Sita', 4000);
    expect(x.length).toBeLessThanOrEqual(4000);
    expect(x).toContain('viral gardinchu');
    expect(x).toContain('Me: ');
  });
});

describe('reading a link without opening it', () => {
  const ids = (s: string) => readLink(s)?.signs.filter((x) => x.serious).map((x) => x.id);
  it.each([
    ['https://esewa.com.np/login', 'eSewa'], ['www.facebook.com/x', 'Facebook'], ['https://m.facebook.com', 'Facebook'], ['cyberbureau.nepalpolice.gov.np', 'Nepal Police'],
  ])('knows %s', (u, name) => {
    expect(readLink(u)).toMatchObject({ known: name });
    expect(ids(u)).toEqual([]);
  });
  it.each([
    ['http://esewa-bonus.xyz/claim', 'imitates'], ['faceb00k.com', 'imitates'], ['https://lnstagram.com/login', 'imitates'], ['khalti.com.verify-user.top', 'imitates'],
    ['https://facebook.com.login.ru/x', 'inside'], ['https://facebook.com@evil.ru/', 'at'], ['http://192.168.4.4/pay', 'ip'], ['https://gifts.example.com/app.apk', 'app'], ['https://fаcebook.com', 'letters'],
  ])('warns about %s', (u, id) => {
    const r = readLink(u)!;
    expect(r.known).toBeNull();
    expect(r.signs.some((x) => x.serious && (x.id === id || (['imitates', 'inside'].includes(id) && ['imitates', 'inside'].includes(x.id))))).toBe(true);
  });
  it.each(['https://www.bbc.com/nepali', 'ekantipur.com', 'https://en.wikipedia.org/wiki/Nepal', 'metalworks.com', 'https://myschool.edu.np/results', 'https://www.nayapatrikadaily.com'])('raises nothing serious for %s', (u) => {
    expect(ids(u)).toEqual([]);
    expect(readLink(u)!.signs).toEqual([]);
  });
  it('finds the link inside a message, and says so when there is none', () => {
    expect(readLink('click here https://bit.ly/3xYz now!')).toMatchObject({ host: 'bit.ly', signs: [{ id: 'short' }] });
    expect(readLink('hello there')).toBeNull();
  });
});

describe('AI answers', () => {
  const t = (s: string) => ({ en: s, ne: s, rn: s });
  const raw = { about: t('A stranger offers a job.'), self_harm: false, findings: [], other: [
    { quote: 'Earn 5000 a day from home', serious: true, name: t('Unreal job offer'), why: t('No real job pays this.') },
    { quote: 'words that are not there', serious: true, name: t('x'), why: t('y') },
  ] };
  it('keeps concerns outside the twelve signs only when the quote is real', () => {
    const a = validate(raw, 'Earn 5000 a day from home. Message now')!;
    expect(a.other).toHaveLength(1);
    expect(score([], false, a.other).level).toBe('some');
  });
  it('drops any claim that a text is safe or a person is a criminal', () => {
    expect(validate({ ...raw, about: t('This chat is safe.') }, 'x y')!.about).toBeNull();
    expect(validate({ ...raw, about: t('He is a predator.') }, 'x y')!.about).toBeNull();
  });
  it('works with an old-style answer that has only findings', () => {
    expect(validate({ findings: [] }, 'x')).toMatchObject({ about: null, other: [], selfHarm: false });
  });
});

describe('documents', () => {
  it('writes a PDF whose offsets are right', async () => {
    const bytes = Buffer.from(await pdf([new Uint8Array([255, 216, 255, 217]), new Uint8Array([255, 216])]).arrayBuffer()).toString('latin1');
    const start = Number(bytes.match(/startxref\n(\d+)/)![1]);
    expect(bytes.slice(start, start + 4)).toBe('xref');
    [...bytes.slice(start).matchAll(/^(\d{10}) 00000 n/gm)].forEach((m, i) => expect(bytes.slice(+m[1]).startsWith(`${i + 1} 0 obj`)).toBe(true));
  });
  it('makes plain text', () => {
    expect(plain([{ t: 'h1', text: 'Hi' }, { t: 'list', items: ['a', 'b'], ordered: true }, { t: 'pairs', rows: [['Name', '']] }])).toBe('HI\n1. a\n2. b\nName: ________');
  });
});
