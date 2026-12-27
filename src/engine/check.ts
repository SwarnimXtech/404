import { soon } from './lm';
import { detect, mentionsSelfHarm, merge } from './detect';
import { claude } from './host';
import { fence, SYSTEM } from './prompt';
import type { Finding, Other, Text3 } from './types';
import { validate, type Answer } from './validate';

export type Mode = 'ai' | 'basic';
/** Who runs the full check: Claude on the viewer's own account, or this site's server. */
export type Service = 'claude' | 'server';
export interface CheckResult {
  text: string;
  /** What is going on, in the AI's words. Only from a full check. */
  about: Text3 | null;
  findings: Finding[];
  other: Other[];
  mode: Mode;
  /** The full check was asked for but could not be used. */
  fellBack: boolean;
  selfHarm: boolean;
}

export const MAX_CHARS = 4000;

let service: Promise<Service | null> | undefined;
/** Which AI service this copy of the site can use, if any. */
export function findService(): Promise<Service | null> {
  service ??= (async () => {
    if (await claude?.use('sample').catch(() => null)) return 'claude';
    try {
      const r = await fetch('./api/status', { cache: 'no-store', signal: AbortSignal.timeout(5000) });
      if (r.ok && ((await r.json()) as { ai?: boolean }).ai === true) return 'server';
    } catch {
      service = undefined; // Offline now. Ask again next time.
    }
    return null;
  })();
  return service;
}

/** Sends the approved text to the AI service. Throws when no usable answer came back. */
export async function askAi(text: string): Promise<Answer> {
  if ((await findService()) === 'claude') {
    const sample = await claude!.use('sample');
    const answer = validate(await sample!.json(`${SYSTEM}\n\n${fence(text)}`), text);
    if (!answer) throw new Error('unusable');
    return answer;
  }
  const r = await fetch('./api/check', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text }),
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(55_000),
  });
  const data = (await r.json()) as { status?: string } & Partial<Answer>;
  if (!r.ok || data.status !== 'ok' || !Array.isArray(data.findings)) throw new Error('unavailable');
  return { about: data.about ?? null, selfHarm: data.selfHarm === true, findings: data.findings, other: data.other ?? [] };
}

export async function runCheck(text: string, mode: Mode): Promise<CheckResult> {
  await soon();
  const local = detect(text);
  const base: CheckResult = { text, about: null, findings: local, other: [], mode: 'basic', fellBack: false, selfHarm: mentionsSelfHarm(text) };
  // If someone may be in danger, the chat is not sent anywhere. The student is shown help instead.
  if (mode === 'basic' || base.selfHarm) return base;
  try {
    const answer = await askAi(text);
    // Both readings are joined, so a threat found by either one is never lost.
    return { ...base, ...answer, mode: 'ai', findings: merge(answer.findings, local) };
  } catch {
    return { ...base, fellBack: true };
  }
}
