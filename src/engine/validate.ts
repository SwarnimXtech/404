import { parseChat } from './parse';
import { SIGN_IDS, type Finding, type Other, type SignId, type Text3 } from './types';

const flat = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();

/** Pulls the text out of either response shape Workers AI uses for chat models. */
export function responseText(raw: unknown): unknown {
  const r = raw as { response?: unknown; choices?: { message?: { content?: unknown } }[] } | null;
  return r?.response ?? r?.choices?.[0]?.message?.content ?? null;
}

export interface Answer {
  about: Text3 | null;
  selfHarm: boolean;
  findings: Finding[];
  other: Other[];
}

/** Returns the quote as it appears in the text, or null if the model made it up. */
function exactQuote(quote: unknown, lines: string[]): string | null {
  if (typeof quote !== 'string') return null;
  const q = flat(quote.replace(/^\s*(?:Person [A-Z]|Me|Unknown)\s*:\s*/i, ''));
  if (q.length < 2) return null;
  const source = lines.find((t) => flat(t).includes(q));
  if (!source) return null;
  const at = flat(source).indexOf(q);
  const clean = source.replace(/\s+/g, ' ').trim();
  return flat(clean).length === clean.length ? clean.slice(at, at + q.length) : source;
}

// The site never says a text is safe, and never labels a person, whatever the model writes.
const FORBIDDEN = /\b(?:is|are|looks?|seems?|completely|totally|perfectly) safe\b|\b(?:predator|paedophile|pedophile|criminal)\b|सुरक्षित (?:छ|देखिन्छ)|अपराधी/iu;

function three(x: unknown, max: number): Text3 | null {
  const v = (x ?? {}) as Partial<Record<keyof Text3, unknown>>;
  const en = typeof v.en === 'string' ? v.en.trim().slice(0, max) : '';
  if (!en) return null;
  const get = (k: 'ne' | 'rn') => (typeof v[k] === 'string' && v[k].trim() ? v[k].trim().slice(0, max) : en);
  const out = { en, ne: get('ne'), rn: get('rn') };
  return Object.values(out).some((s) => FORBIDDEN.test(s)) ? null : out;
}

/**
 * Accepts only known signs, and only quotes that really are in the text.
 * Returns null when the answer is not usable at all, so the caller can retry.
 */
export function validate(answer: unknown, chat: string): Answer | null {
  let data = answer;
  if (typeof data === 'string') {
    const start = data.indexOf('{');
    const end = data.lastIndexOf('}');
    if (start < 0 || end < start) return null;
    try {
      data = JSON.parse(data.slice(start, end + 1));
    } catch {
      return null;
    }
  }
  const d = (data ?? {}) as { about?: unknown; self_harm?: unknown; findings?: unknown; other?: unknown };
  if (!Array.isArray(d.findings)) return null;

  const messages = parseChat(chat);
  const theirs = messages.filter((m) => m.speaker !== 'me').map((m) => m.text);
  const found = new Map<SignId, string[]>();
  for (const item of d.findings.slice(0, 40)) {
    const { behaviour, quote } = (item ?? {}) as { behaviour?: unknown; quote?: unknown };
    if (typeof behaviour !== 'string' || !(SIGN_IDS as readonly string[]).includes(behaviour)) continue;
    const exact = exactQuote(quote, theirs);
    if (!exact) continue;
    const quotes = found.get(behaviour as SignId) ?? [];
    if (!quotes.includes(exact)) quotes.push(exact);
    found.set(behaviour as SignId, quotes);
  }

  const other: Other[] = [];
  for (const item of Array.isArray(d.other) ? d.other.slice(0, 6) : []) {
    const o = (item ?? {}) as Record<string, unknown>;
    // A draft post is the student's own writing, so any line may be quoted here.
    const quote = exactQuote(o.quote, messages.map((m) => m.text));
    const name = three(o.name, 80);
    const why = three(o.why, 420);
    if (quote && name && why) other.push({ quote, name, why, serious: o.serious === true });
  }
  return {
    about: three(d.about, 500),
    selfHarm: d.self_harm === true,
    findings: [...found].map(([sign, quotes]) => ({ sign, quotes })),
    other,
  };
}
