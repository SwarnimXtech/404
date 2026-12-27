export type Speaker = 'me' | 'them' | 'unknown';
export interface Message {
  speaker: Speaker;
  /** The name exactly as written, if the line had one. */
  name: string | null;
  text: string;
}

// WhatsApp and similar exports put a date and time before the name.
const STAMP = /^\s*\[?\d{1,4}[./-]\d{1,2}[./-]\d{1,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:[ap]\.?m\.?)?\]?\s*[-–]?\s*/iu;
const NAMED = /^\s*([\p{L}@+][\p{L}\p{M}\p{N}@+_.'’()\- ]{0,30}?)\s*[:：]\s+(\S.*)$/u;
const NOT_NAMES = /^(https?|note|system|otp|code|ps|p\.s|re|fwd|time|date|link|warning)$/iu;
const ME = /^(me|i|you|ma|mero|myself|म|मैले|you \(me\))$/iu;

export function isMe(name: string) {
  return ME.test(name.trim());
}

export function parseChat(raw: string): Message[] {
  const out: Message[] = [];
  for (const line of raw.normalize('NFC').split(/\r?\n/)) {
    const clean = line.replace(STAMP, '').trim();
    if (!clean) continue;
    const m = clean.match(NAMED);
    if (m && m[1].split(/\s+/).length <= 4 && !NOT_NAMES.test(m[1].trim())) {
      const name = m[1].trim();
      out.push({ speaker: isMe(name) ? 'me' : 'them', name, text: m[2].trim() });
    } else {
      // A line with no name continues the message above it.
      const prev = out[out.length - 1];
      out.push({ speaker: prev?.speaker ?? 'unknown', name: prev?.name ?? null, text: clean });
    }
  }
  return out;
}
