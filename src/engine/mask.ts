import { parseChat, type Speaker } from './parse';

export type MaskKind = 'phone' | 'email' | 'link' | 'account' | 'number' | 'name' | 'hidden';
export interface Token {
  text: string;
  /** Set when the token is replaced by a label before it is checked. */
  mask: MaskKind | null;
  /** Found by the app rather than chosen by the student. */
  auto: boolean;
}
export interface ReviewLine {
  speaker: Speaker;
  /** The name as pasted. Used on this screen only and never sent. */
  name: string | null;
  /** The neutral label that replaces the name. */
  label: string;
  tokens: Token[];
}

// Order matters: an email also looks like an @username, and a phone number like a code.
const PATTERNS: [MaskKind, RegExp][] = [
  ['email', /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/giu],
  ['link', /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|np|me|io|gg|ly|app|xyz|info|co)\b(?:\/\S*)?/giu],
  ['account', /@[\p{L}\p{N}_.]{2,}/giu],
  ['phone', /(?:\+|\b00)?(?:[0-9०-९][ -]?){8,14}[0-9०-९]/gu],
  ['number', /[0-9०-९]{5,}|\b(?=[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z])[A-Z0-9-]{6,}\b/gu],
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function words(text: string): Token[] {
  return text.split(/\s+/).filter(Boolean).map((t) => ({ text: t, mask: null, auto: false }));
}

function tokenise(text: string, names: string[]): Token[] {
  const patterns = [...PATTERNS];
  if (names.length) {
    const any = names.map(escape).join('|');
    patterns.push(['name', new RegExp(`(?<![\\p{L}\\p{M}])(?:${any})(?![\\p{L}\\p{M}])`, 'giu')]);
  }
  let parts: Token[] = [{ text, mask: null, auto: false }];
  for (const [kind, re] of patterns) {
    parts = parts.flatMap((p) => {
      if (p.mask) return [p];
      const out: Token[] = [];
      let last = 0;
      for (const m of p.text.matchAll(re)) {
        const at = m.index;
        if (at > last) out.push({ text: p.text.slice(last, at), mask: null, auto: false });
        out.push({ text: m[0], mask: kind, auto: true });
        last = at + m[0].length;
      }
      if (last < p.text.length) out.push({ text: p.text.slice(last), mask: null, auto: false });
      return out;
    });
  }
  return parts.flatMap((p) => (p.mask ? [p] : words(p.text)));
}

/** Turns a pasted chat into lines the student can review, with personal details already hidden. */
export function prepare(raw: string): ReviewLine[] {
  const messages = parseChat(raw);
  const others: string[] = [];
  for (const m of messages) {
    if (m.name && m.speaker === 'them' && !others.includes(m.name)) others.push(m.name);
  }
  // Also hide a first name used inside a message, unless it is an everyday word such as "Dai" or "Sir".
  const everyday = /^(dai|didi|bhai|bahini|sir|miss|madam|coach|him|her|friend|boyfriend|girlfriend|stranger|unknown|group|promo|them|person|other|sender|दाइ|दिदी|भाइ|बहिनी|सर|ऊ|साथी)$/iu;
  const inText = [...new Set(others.flatMap((n) => [n, ...n.split(/\s+/)]))].filter(
    (n) => n.length >= 3 && !everyday.test(n),
  );
  return messages.map((m) => ({
    speaker: m.speaker,
    name: m.name,
    label: m.speaker === 'me' ? 'Me' : m.name ? `Person ${String.fromCharCode(65 + (others.indexOf(m.name) % 26))}` : '',
    tokens: tokenise(m.text, inText),
  }));
}

/** Changes who wrote a line. Lines with the same name change together. */
export function assign(lines: ReviewLine[], index: number, speaker: 'me' | 'them'): ReviewLine[] {
  const { name } = lines[index];
  return lines.map((l, i) => {
    if (i !== index && (name === null || l.name !== name)) return l;
    if (speaker === 'me') return { ...l, speaker, label: 'Me' };
    const used = lines.find((x) => x.name === name && x.speaker === 'them')?.label;
    return { ...l, speaker, label: used || 'Person A' };
  });
}

/** The exact text that is checked. The review screen shows this same output. */
export function finalText(lines: ReviewLine[]): string {
  // If only some lines have a label, name the rest, so none is mistaken for the student's own.
  const mixed = lines.some((l) => l.label);
  return lines
    .map((l) => {
      const body = l.tokens
        .map((t) => (t.mask ? `[${t.mask}]` : t.text))
        .join(' ')
        .replace(/\] (?=[,.!?;:)।])/g, ']');
      const label = l.label || (mixed ? 'Unknown' : '');
      return label ? `${label}: ${body}` : body;
    })
    .join('\n');
}
