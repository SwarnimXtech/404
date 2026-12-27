/** Reads a web address without opening it. */
export type LinkSign =
  | 'imitates' | 'inside' | 'letters' | 'at' | 'ip' | 'http' | 'short' | 'app' | 'lure' | 'ending' | 'long';
export interface LinkReading {
  host: string;
  /** The part of the address that says who owns it. */
  owner: string;
  signs: { id: LinkSign; serious: boolean; detail?: string }[];
  /** Set when the owner is one of the well-known addresses below. */
  known: string | null;
}

const KNOWN: Record<string, string> = {
  'esewa.com.np': 'eSewa', 'khalti.com': 'Khalti', 'connectips.com': 'connectIPS', 'daraz.com.np': 'Daraz',
  'nabilbank.com': 'Nabil Bank', 'nicasiabank.com': 'NIC Asia Bank', 'globalimebank.com': 'Global IME Bank',
  'ntc.net.np': 'Nepal Telecom', 'nepalpolice.gov.np': 'Nepal Police',
  'facebook.com': 'Facebook', 'instagram.com': 'Instagram', 'messenger.com': 'Messenger', 'whatsapp.com': 'WhatsApp',
  'telegram.org': 'Telegram', 'tiktok.com': 'TikTok', 'snapchat.com': 'Snapchat', 'discord.com': 'Discord',
  'youtube.com': 'YouTube', 'google.com': 'Google', 'roblox.com': 'Roblox', 'netflix.com': 'Netflix', 'viber.com': 'Viber',
};
const SHORT = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at', 'ow.ly', 'rebrand.ly', 'tiny.cc', 's.id', 'v.gd']);
const SECOND = new Set(['com', 'org', 'net', 'edu', 'gov', 'mil', 'co', 'ac', 'info', 'name', 'coop']);
const CHEAP = /\.(tk|ml|ga|cf|gq|xyz|top|click|buzz|icu|cam|rest|cyou|sbs|zip|mov|live|vip|monster)$/;
const LURE = /(login|log-in|signin|verify|verification|secure|account|update|confirm|bonus|prize|gift|free|win|winner|reward|claim|lottery|kyc|recover|support|otp)/;

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
const unswap = (s: string) => s.replace(/0/g, 'o').replace(/[1!|]/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/4/g, 'a').replace(/rn/g, 'm').replace(/vv/g, 'w');

function ownerOf(host: string): string {
  const p = host.split('.');
  const three = p.length > 2 && p[p.length - 1].length === 2 && SECOND.has(p[p.length - 2]);
  return p.slice(three ? -3 : -2).join('.');
}

export function firstLink(text: string): string | null {
  const m = text.match(/\b(?:https?:\/\/|www\.)\S+|(?:[\p{L}\p{N}-]+\.)+\p{L}{2,}(?::\d+)?(?:\/\S*)?|\b\d{1,3}(?:\.\d{1,3}){3}\S*/iu);
  return m ? m[0].replace(/[).,!?;:'"”’]+$/, '') : null;
}

/** Returns null when the text holds no web address. */
export function readLink(text: string): LinkReading | null {
  const raw = firstLink(text.trim());
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const ip = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[');
  const owner = ip ? host : ownerOf(host);
  const known = KNOWN[owner] ?? null;
  const signs: LinkReading['signs'] = [];
  const add = (id: LinkSign, serious = false, detail?: string) => signs.push({ id, serious, detail });

  if (url.username) add('at', true, host);
  if (ip) add('ip', true);
  if (/xn--/.test(host)) add('letters', true);
  if (!known && !ip) {
    const label = owner.split('.')[0];
    const rest = host.slice(0, -owner.length);
    const parts = [...label.split('-'), label];
    let hit = false;
    for (const [domain, name] of Object.entries(KNOWN)) {
      const brand = domain.split('.')[0];
      if (brand.length < 5 && !parts.includes(brand)) {
        if (!rest.split('.').includes(brand)) continue;
      }
      const near = parts.some((p) => p === brand || unswap(p) === brand || (brand.length > 5 && Math.abs(p.length - brand.length) < 2 && distance(p, brand) === 1) || (brand.length > 4 && p.includes(brand)));
      if (near) {
        add('imitates', true, `${name} (${domain})`);
        hit = true;
        break;
      }
      if (rest.includes(brand)) {
        add('inside', true, `${name} (${domain})`);
        hit = true;
        break;
      }
    }
    const lure = LURE.exec(host) ?? LURE.exec(url.pathname.toLowerCase());
    if (lure && !hit) add('lure', false, lure[1]);
    if (CHEAP.test(owner)) add('ending', false, `.${owner.split('.').pop()}`);
    if (host.split('.').length > 5 || host.length > 45) add('long');
  }
  if (SHORT.has(owner)) add('short');
  if (/\.(apk|exe|msi|scr|bat|dmg|xapk)$/i.test(url.pathname)) add('app', true, url.pathname.split('.').pop());
  if (/^http:\/\//i.test(raw)) add('http');
  return { host, owner, signs, known };
}
