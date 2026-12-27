/**
 * The few storage steps the family service needs. The website keeps them in Cloudflare D1
 * (worker/d1.ts); a copy without a server keeps them in
 * the page, saves them on the device and shares them with the person's other tabs.
 */
export interface Store {
  get<T>(key: string): Promise<T | null>;
  put(key: string, value: unknown, expires?: number): Promise<void>;
  /** Writes only if the key is free. Returns whether it was. */
  add(key: string, value: unknown, expires?: number): Promise<boolean>;
  /** Reads and removes in one step, so a code can never be used twice. */
  take<T>(key: string): Promise<T | null>;
  del(key: string): Promise<void>;
  delPrefix(prefix: string): Promise<void>;
  /** Sorted by key. With a limit, the last ones. */
  list<T>(prefix: string, limit?: number): Promise<{ key: string; value: T }[]>;
  /** Counts up inside a time window and returns the count. */
  hit(key: string, windowMs: number): Promise<number>;
}

/** One saved key with the moment it changed. Without a value it was deleted then. */
export type Row = [string, { v?: string; exp?: number | null; at: number }];
const KEEP_GONE = 2 * 24 * 3600_000;

export class MemoryStore implements Store {
  private data = new Map<string, { v: string; exp: number; at: number }>();
  /** Deleted keys, so that another tab or phone does not bring them back. */
  private gone = new Map<string, number>();
  constructor(private now: () => number = Date.now, saved?: Row[]) {
    if (saved) this.merge(saved);
  }
  /** Everything that has not expired, for a copy of the site that keeps accounts on the device. */
  dump(): Row[] {
    for (const [k, at] of this.gone) if (at < this.now() - KEEP_GONE) this.gone.delete(k);
    return [
      ...[...this.data].filter(([k]) => this.live(k)).map(([k, x]): Row => [k, { v: x.v, exp: Number.isFinite(x.exp) ? x.exp : null, at: x.at }]),
      ...[...this.gone].map(([k, at]): Row => [k, { at }]),
    ];
  }
  /** Takes over what changed elsewhere. For each key the newest change wins. Returns whether anything did. */
  merge(rows: Row[]): boolean {
    let changed = false;
    for (const [k, x] of rows) {
      const mine = this.data.get(k);
      const at = Math.max(mine?.at ?? 0, this.gone.get(k) ?? 0);
      // Two changes in the same moment: every copy must pick the same one.
      if (x.at < at || (x.at === at && (x.v ?? '') <= (mine?.v ?? ''))) continue;
      if (x.v === undefined) {
        this.data.delete(k);
        this.gone.set(k, x.at);
      } else {
        if (x.exp !== null && x.exp !== undefined && x.exp <= this.now()) continue;
        this.data.set(k, { v: x.v, exp: x.exp ?? Infinity, at: x.at });
        this.gone.delete(k);
      }
      changed = true;
    }
    return changed;
  }
  clear() {
    for (const k of [...this.data.keys()]) this.drop(k);
  }
  private set(key: string, v: string, exp: number) {
    const at = Math.max(this.now(), (this.data.get(key)?.at ?? 0) + 1, (this.gone.get(key) ?? 0) + 1);
    this.data.set(key, { v, exp, at });
    this.gone.delete(key);
  }
  private drop(key: string) {
    const x = this.data.get(key);
    if (!x) return;
    this.data.delete(key);
    this.gone.set(key, Math.max(this.now(), x.at + 1));
  }
  private live(key: string) {
    const x = this.data.get(key);
    if (x && x.exp <= this.now()) {
      this.data.delete(key);
      return undefined;
    }
    return x;
  }
  async get<T>(key: string) {
    const x = this.live(key);
    return x ? (JSON.parse(x.v) as T) : null;
  }
  async put(key: string, value: unknown, expires = Infinity) {
    this.set(key, JSON.stringify(value), expires);
  }
  async add(key: string, value: unknown, expires = Infinity) {
    if (this.live(key)) return false;
    this.set(key, JSON.stringify(value), expires);
    return true;
  }
  async take<T>(key: string) {
    const x = this.live(key);
    this.drop(key);
    return x ? (JSON.parse(x.v) as T) : null;
  }
  async del(key: string) {
    this.drop(key);
  }
  async delPrefix(prefix: string) {
    for (const k of [...this.data.keys()]) if (k.startsWith(prefix)) this.drop(k);
  }
  async list<T>(prefix: string, limit = 500) {
    return [...this.data.keys()]
      .filter((k) => k.startsWith(prefix) && this.live(k))
      .sort()
      .slice(-limit)
      .map((key) => ({ key, value: JSON.parse(this.data.get(key)!.v) as T }));
  }
  async hit(key: string, windowMs: number) {
    const x = this.live(key);
    const n = x ? Number(x.v) + 1 : 1;
    this.set(key, String(n), x?.exp ?? this.now() + windowMs);
    return n;
  }
}
