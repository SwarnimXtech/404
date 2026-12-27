import type { D1Database } from '@cloudflare/workers-types';
import type { Store } from '../src/family/store';

/** Keeps the family service in one D1 table. Every value is a bound parameter, never part of the SQL. */
export class D1Store implements Store {
  constructor(private db: D1Database, private now: () => number = Date.now) {}
  private static NEVER = 9e15;

  async get<T>(key: string) {
    const v = await this.db.prepare('SELECT v FROM kv WHERE k = ? AND exp > ?').bind(key, this.now()).first<string>('v');
    return v === null ? null : (JSON.parse(v) as T);
  }
  async put(key: string, value: unknown, expires = D1Store.NEVER) {
    await this.db
      .prepare('INSERT INTO kv (k, v, exp) VALUES (?, ?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v, exp = excluded.exp')
      .bind(key, JSON.stringify(value), expires)
      .run();
  }
  async add(key: string, value: unknown, expires = D1Store.NEVER) {
    const row = await this.db
      .prepare('INSERT INTO kv (k, v, exp) VALUES (?1, ?2, ?3) ON CONFLICT (k) DO UPDATE SET v = excluded.v, exp = excluded.exp WHERE kv.exp <= ?4 RETURNING k')
      .bind(key, JSON.stringify(value), expires, this.now())
      .first();
    return row !== null;
  }
  async take<T>(key: string) {
    const row = await this.db.prepare('DELETE FROM kv WHERE k = ? RETURNING v, exp').bind(key).first<{ v: string; exp: number }>();
    return row && row.exp > this.now() ? (JSON.parse(row.v) as T) : null;
  }
  async del(key: string) {
    await this.db.prepare('DELETE FROM kv WHERE k = ?').bind(key).run();
  }
  async delPrefix(prefix: string) {
    await this.db.prepare('DELETE FROM kv WHERE k >= ? AND k < ?').bind(prefix, after(prefix)).run();
  }
  async list<T>(prefix: string, limit = 500) {
    const { results } = await this.db
      .prepare('SELECT k, v FROM kv WHERE k >= ? AND k < ? AND exp > ? ORDER BY k DESC LIMIT ?')
      .bind(prefix, after(prefix), this.now(), limit)
      .all<{ k: string; v: string }>();
    return results.reverse().map((r) => ({ key: r.k, value: JSON.parse(r.v) as T }));
  }
  async hit(key: string, windowMs: number) {
    const now = this.now();
    const n = await this.db
      .prepare(
        `INSERT INTO kv (k, v, exp) VALUES (?1, '1', ?3)
         ON CONFLICT (k) DO UPDATE SET
           v = CASE WHEN kv.exp <= ?2 THEN '1' ELSE CAST(CAST(kv.v AS INTEGER) + 1 AS TEXT) END,
           exp = CASE WHEN kv.exp <= ?2 THEN ?3 ELSE kv.exp END
         RETURNING v`,
      )
      .bind(key, now, now + windowMs)
      .first<string>('v');
    return Number(n);
  }
  /** Removes what has expired. Runs once an hour. */
  async clean() {
    await this.db.prepare('DELETE FROM kv WHERE exp <= ?').bind(this.now()).run();
  }
}

/** The first key after every key that starts with the prefix. All our prefixes end in ":". */
const after = (prefix: string) => prefix.slice(0, -1) + String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1);
