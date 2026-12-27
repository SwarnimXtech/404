import { Family, Refused, type Deps, type Fault } from './service';
import { soon } from '../engine/lm';
import { findKeeper, type Keeper, type Saved } from './keep';
import { MemoryStore, type Row } from './store';

export interface Client {
  /** The public key for notices while the app is closed, when the server can send them. */
  push?: string | null;
  /** 'page' means there is no server: the family lives on this device only. */
  where: 'server' | 'page';
  call<T = { ok: true }>(op: string, body?: Record<string, unknown>): Promise<T>;
  /** Clears every account that this copy keeps, for a clean start. Only without a server. */
  erase?(): Promise<void>;
}
/** Sent to the page when another tab or phone changed something, so that open screens ask at once. */
export const CHANGED = 'sajag-changed';
export class Trouble extends Error {
  constructor(public fault: Fault | 'offline') {
    super(fault);
  }
}

export const serverClient: Client = {
  where: 'server',
  async call<T>(op: string, body = {}) {
    let r: Response;
    try {
      r = await fetch(`./api/family/${op}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(20_000),
      });
    } catch {
      throw new Trouble('offline');
    }
    const data = (await r.json().catch(() => ({}))) as { error?: Fault };
    if (!r.ok || data.error) throw new Trouble(data.error ?? 'offline');
    return data as T;
  },
};

export type PageService = (address?: string) => Client;
/** Runs the real service inside the page. Each client is one device with its own session. */
export function pageService(deps: Omit<Deps, 'store' | 'now'> & { now?: () => number; saved?: Saved | null; keeper?: Keeper } = {}): PageService {
  const now = deps.now ?? Date.now;
  const store = new MemoryStore(now, deps.saved?.data);
  const family = new Family({ ...deps, now, store });
  const { keeper } = deps;
  return (address = 'page') => {
    let token: string | null = deps.saved?.token ?? null;
    // Saved a moment after the last change, one write at a time.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let before = '';
    let writing: Promise<unknown> = Promise.resolve();
    const rows = (): Row[] => store.dump().filter(([k]) => !k.startsWith('hit:')).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const save = () => {
      clearTimeout(timer);
      const next: Saved = { data: rows(), token };
      const text = JSON.stringify(next);
      if (text === before) return;
      before = text;
      writing = writing.then(() => keeper!.write(next)).catch(() => { before = ''; });
    };
    if (keeper) {
      globalThis.addEventListener?.('pagehide', save);
      // Another tab or phone of the same person wrote something.
      keeper.watch((theirs) => {
        const changed = store.merge(theirs);
        // If theirs lacks something of ours, it is written once more. Then all copies agree.
        const known = new Map(theirs.map(([k, x]) => [k, x.at]));
        if (rows().some(([k, x]) => (known.get(k) ?? 0) < x.at)) timer = (clearTimeout(timer), setTimeout(save, 300));
        if (changed) globalThis.dispatchEvent?.(new Event(CHANGED));
      });
    }
    return {
      where: 'page',
      async erase() {
        store.clear();
        token = null;
        if (keeper) save();
        await writing;
      },
      async call<T>(op: string, body = {}) {
        await soon();
        try {
          const r = await family.handle(op, structuredClone(body), { token, address });
          if (r.token !== undefined) token = r.token || null;
          if (keeper) {
            clearTimeout(timer);
            // Signing in or out is kept at once, so that a quick reload does not undo it.
            if (r.token !== undefined) save();
            else timer = setTimeout(save, 250);
          }
          return structuredClone(r.body) as T;
        } catch (e) {
          throw e instanceof Refused ? new Trouble(e.fault) : e;
        }
      },
    };
  };
}

/** A short name for this device, for the list of sign-ins. */
export function deviceName(ua = globalThis.navigator?.userAgent ?? ''): string {
  const app = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const on = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'device';
  return `${app} on ${on}`;
}

let chosen: Promise<Client> | undefined;
/** The server when this copy of the site has one with accounts switched on, otherwise the page itself. */
export function findClient(): Promise<Client> {
  chosen ??= (async () => {
    try {
      const r = await fetch('./api/status', { cache: 'no-store', signal: AbortSignal.timeout(5000) });
      const status = r.ok ? ((await r.json()) as { accounts?: boolean; push?: string | null }) : {};
      if (status.accounts === true) return { ...serverClient, push: status.push };
    } catch {
      /* A static copy of the site. */
    }
    const [keeper] = await Promise.all([findKeeper(), soon()]);
    return pageService({ keeper, saved: await keeper.read().catch(() => null) })();
  })();
  return chosen;
}

const ROUNDS = 600_000;
/**
 * Stretches the password on this device, so the real one is never sent. The server keeps only a
 * salted hash of the result.
 */
export async function stretch(username: string, password: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(`sajag:${username.trim().toLowerCase()}`), iterations: ROUNDS },
    key,
    256,
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const COMMON = /^(.)\1+$|^(password|passw0rd|qwerty|nepal|kathmandu|iloveyou|12345678|123456789|1234567890|abcdefgh)/i;
/** Length matters most. A few passwords everyone tries first are refused. */
export const weak = (password: string, username: string) =>
  password.length < 10 || COMMON.test(password) || (username.length > 2 && password.toLowerCase().includes(username.toLowerCase()));
