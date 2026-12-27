import type { Store } from '../src/family/store';

/**
 * Locks every value before it reaches the database, so that a stolen copy shows no names, messages
 * or alerts. The key is a secret of the server (DATA_KEY) and is never in the database. Usernames
 * stay readable, because they are part of the row's own name, and so do times and counts of tries.
 */
const MARK = 's1:';
const text = new TextEncoder();
const to64 = (b: Uint8Array) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join(''));
const from64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

const keys = new Map<string, Promise<CryptoKey>>();
function keyFrom(secret: string) {
  let key = keys.get(secret);
  if (!key) {
    const raw = from64(secret.trim());
    if (raw.length !== 32) throw new Error('DATA_KEY must be 32 bytes. Make one with "npm run key".');
    keys.set(secret, (key = crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])));
  }
  return key;
}

export class SealedStore implements Store {
  constructor(private inner: Store, private secret?: string) {}

  private async seal(key: string, value: unknown) {
    if (!this.secret) return value;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    // The row's name is part of the seal, so a value moved to another row no longer opens.
    const out = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: text.encode(key) }, await keyFrom(this.secret), text.encode(JSON.stringify(value)));
    return `${MARK}${to64(iv)}.${to64(new Uint8Array(out))}`;
  }
  /** Rows written before there was a key are still read. A sealed row without the right key is an error, never a guess. */
  private async open<T>(key: string, value: unknown): Promise<T> {
    if (typeof value !== 'string' || !value.startsWith(MARK)) return value as T;
    if (!this.secret) throw new Error('This database is sealed and DATA_KEY is missing.');
    const [iv, data] = value.slice(MARK.length).split('.').map(from64);
    const out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: text.encode(key) }, await keyFrom(this.secret), data);
    return JSON.parse(new TextDecoder().decode(out)) as T;
  }

  async get<T>(key: string) {
    const v = await this.inner.get(key);
    return v === null ? null : this.open<T>(key, v);
  }
  async put(key: string, value: unknown, expires?: number) {
    await this.inner.put(key, await this.seal(key, value), expires);
  }
  async add(key: string, value: unknown, expires?: number) {
    return this.inner.add(key, await this.seal(key, value), expires);
  }
  async take<T>(key: string) {
    const v = await this.inner.take(key);
    return v === null ? null : this.open<T>(key, v);
  }
  del = (key: string) => this.inner.del(key);
  delPrefix = (prefix: string) => this.inner.delPrefix(prefix);
  async list<T>(prefix: string, limit?: number) {
    const rows = await this.inner.list(prefix, limit);
    return Promise.all(rows.map(async ({ key, value }) => ({ key, value: await this.open<T>(key, value) })));
  }
  hit = (key: string, windowMs: number) => this.inner.hit(key, windowMs);
}
