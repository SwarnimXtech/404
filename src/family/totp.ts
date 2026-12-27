/** Six-digit codes from an authenticator app (RFC 6238: SHA-1, 30 seconds). */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function newSecret(): string {
  return [...crypto.getRandomValues(new Uint8Array(32))].map((b) => ABC[b & 31]).join('');
}
function bytes(secret: string): Uint8Array<ArrayBuffer> {
  const out: number[] = [];
  let [bits, held] = [0, 0];
  for (const c of secret) {
    bits = (bits << 5) | ABC.indexOf(c);
    held += 5;
    if (held >= 8) {
      held -= 8;
      out.push((bits >> held) & 255);
      bits &= (1 << held) - 1;
    }
  }
  return new Uint8Array(out);
}
export async function codeAt(secret: string, step: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', bytes(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const counter = new DataView(new ArrayBuffer(8));
  counter.setUint32(4, step);
  const mac = new DataView(await crypto.subtle.sign('HMAC', key, counter));
  const at = mac.getUint8(19) & 15;
  return String((mac.getUint32(at) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
export const stepOf = (now: number) => Math.floor(now / 30_000);
/** The step a code belongs to, one step early or late allowed. A step that was used before is refused. */
export async function checkCode(secret: string, typed: string, now: number, used = 0): Promise<number | null> {
  if (!/^\d{6}$/.test(typed)) return null;
  for (const s of [0, -1, 1].map((d) => stepOf(now) + d)) if (s > used && (await codeAt(secret, s)) === typed) return s;
  return null;
}
