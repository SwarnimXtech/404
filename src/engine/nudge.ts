import { signsIn } from './detect';
import { prepare } from './mask';

export type Nudge = 'details' | 'hurt';
/** A second thought before sending: contact details to someone new, or words that hurt. Runs on the phone only. */
export function nudge(text: string): Nudge | null {
  if (signsIn(text).some((s) => s.sign === 'threat' || s.sign === 'humiliation')) return 'hurt';
  const masks = prepare(`Me: ${text}`)[0]?.tokens.map((t) => t.mask) ?? [];
  return masks.some((m) => m === 'phone' || m === 'email' || m === 'account') ? 'details' : null;
}
