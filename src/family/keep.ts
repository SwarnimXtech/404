import { claude } from '../engine/host';
import type { Row } from './store';

/**
 * Where a copy of the site without a server keeps its accounts, so that nobody has to sign in
 * again. Inside Claude it is the viewer's own private storage, shared by all their devices. Anywhere
 * else it is this browser, shared by its tabs. Changes made elsewhere arrive through `watch`.
 */
export interface Saved { data: Row[]; token: string | null }
export interface Keeper {
  read(): Promise<Saved | null>;
  write(s: Saved): Promise<void>;
  watch(on: (rows: Row[]) => void): void;
}

/** A new name starts clean. What was kept under an old one is deleted. */
const NAME = 'sajag-v2';
const OLD = ['sajag-family'];
const within = <T>(p: Promise<T>, ms: number): Promise<T | null> => Promise.race([p.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
const parse = (s: string | null | undefined): Saved | null => {
  try {
    const x = JSON.parse(s ?? 'null') as Saved | null;
    return Array.isArray(x?.data) ? x : null;
  } catch {
    return null;
  }
};

/** Who is signed in belongs to the tab first, so that a parent and a child can be open side by side. */
const who = {
  get(): string | null | undefined {
    for (const place of ['sessionStorage', 'localStorage'] as const) {
      try {
        const t = globalThis[place].getItem(`${NAME}-in`);
        if (t !== null) return t || null;
      } catch {
        /* Storage is off here. */
      }
    }
    return undefined;
  },
  set(token: string | null) {
    for (const place of ['sessionStorage', 'localStorage'] as const) {
      try {
        globalThis[place].setItem(`${NAME}-in`, token ?? '');
      } catch {
        /* Storage is off or full. */
      }
    }
  },
};
let mine: string | null | undefined;
const signed = (token: string | null) => {
  if (token !== mine) who.set((mine = token));
};
const mySession = (s: Saved | null): Saved | null => {
  const t = who.get();
  mine = t === undefined ? (s?.token ?? null) : t;
  return s && { data: s.data, token: mine };
};

const browser: Keeper = {
  async read() {
    try {
      OLD.forEach((k) => localStorage.removeItem(k));
      return mySession(parse(localStorage.getItem(NAME)));
    } catch {
      return null;
    }
  },
  async write(s) {
    signed(s.token);
    try {
      localStorage.setItem(NAME, JSON.stringify({ data: s.data, token: null }));
    } catch {
      /* Storage is off or full. The accounts then live until the tab closes. */
    }
  },
  watch(on) {
    globalThis.addEventListener?.('storage', (e) => {
      const next = e.key === NAME ? parse(e.newValue) : null;
      if (next) on(next.data);
    });
  },
};

export async function findKeeper(): Promise<Keeper> {
  if (!claude) return browser;
  const [db, user] = await Promise.all([within(claude.use('db'), 8000), within(claude.use('user'), 8000)]);
  const id = user && (await within(user.id(), 8000));
  if (!db || !id) return browser;
  // These paths are readable by the viewer only, not even by the owner of the page.
  const doc = db.doc(`data/users/${id}/${NAME}`);
  for (const k of OLD) void db.doc(`data/users/${id}/${k}`).delete().catch(() => {});
  // If the saved copy could not be read, nothing is written over it. This browser keeps the accounts
  // then, and also when the viewer may look at the page but not save to it.
  let known = false;
  return {
    async read() {
      const snap = await within(doc.get(), 10_000);
      known = snap !== null;
      const saved = snap?.exists ? parse((snap.data() as { saved?: string }).saved) : null;
      return saved ? mySession(saved) : browser.read();
    },
    async write(s) {
      signed(s.token);
      try {
        if (!known) throw new Error('unread');
        await doc.set({ saved: JSON.stringify(s) });
      } catch {
        await browser.write(s);
      }
    },
    watch(on) {
      browser.watch(on);
      try {
        doc.onSnapshot((snap) => {
          const saved = snap.exists ? parse((snap.data() as { saved?: string }).saved) : null;
          if (saved) on(saved.data);
        }, () => {});
      } catch {
        /* Without live changes, the next visit reads them. */
      }
    },
  };
}
