import type { D1Database } from '@cloudflare/workers-types';

/**
 * Wakes a phone whose app is closed, through the browser's own push service. The push is empty on
 * purpose: Google, Mozilla, Apple or Microsoft learn that something happened, and nothing about what.
 */
export interface PushKeys { VAPID_PUBLIC?: string; VAPID_PRIVATE?: string; VAPID_CONTACT?: string; DB?: D1Database }

const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const raw = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const text = (o: unknown) => b64(new TextEncoder().encode(JSON.stringify(o)));

/** The signed note that proves the push comes from this site (RFC 8292). */
export async function signature(keys: { public: string; private: string; contact: string }, endpoint: string, now: number): Promise<string> {
  const point = raw(keys.public);
  const jwk = { kty: 'EC', crv: 'P-256', d: keys.private, x: b64(point.slice(1, 33)), y: b64(point.slice(33, 65)) };
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const body = `${text({ typ: 'JWT', alg: 'ES256' })}.${text({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: keys.contact })}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(body));
  return `vapid t=${body}.${b64(sig)}, k=${keys.public}`;
}

export function pusher(env: PushKeys): ((endpoint: string) => Promise<boolean>) | undefined {
  const { VAPID_PUBLIC, VAPID_PRIVATE, VAPID_CONTACT } = env;
  if (!VAPID_PUBLIC || !VAPID_PRIVATE || !VAPID_CONTACT) return undefined;
  return async (endpoint) => {
    const r = await fetch(endpoint, {
      method: 'POST',
      headers: { authorization: await signature({ public: VAPID_PUBLIC, private: VAPID_PRIVATE, contact: VAPID_CONTACT }, endpoint, Date.now()), ttl: '43200', urgency: 'high' },
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    });
    return r.status !== 404 && r.status !== 410;
  };
}
