import { installWords, type Words } from '../src/engine/about';
import { install, ready, type Packed } from '../src/engine/lm';
import words from '../src/engine/ask.json';
import weights from '../src/engine/lm.json';
import type { D1Database, ExecutionContext } from '@cloudflare/workers-types';
import { fence, SCHEMA, SYSTEM } from '../src/engine/prompt';
import { responseText, validate, type Answer } from '../src/engine/validate';
import { clean, MAX_LINES, SYSTEMS, VOICES } from '../src/engine/talk';
import { Family, Refused, type Fault } from '../src/family/service';
import { D1Store } from './d1';
import { SealedStore } from './seal';
import { pusher, type PushKeys } from './push';

const MODEL = '@cf/google/gemma-4-26b-a4b-it';

export interface Env extends PushKeys {
  ASSETS: { fetch(request: Request): Promise<Response> };
  AI?: { run(model: string, input: unknown): Promise<unknown> };
  /** Accounts, demo chat and alerts are off until a database is attached. */
  DB?: D1Database;
  /** Locks the values in the database. Without it they are stored readable, and /api/status says so. */
  DATA_KEY?: string;
  LIMITER?: { limit(options: { key: string }): Promise<{ success: boolean }> };
}

const MAX_CHARS = 4000;
const MAX_BYTES = 20_000;
const MODEL_TIMEOUT_MS = 25_000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
    },
  });

function timeout<T>(p: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([
    p,
    new Promise<never>((_, no) => {
      timer = setTimeout(() => no(new Error('timeout')), MODEL_TIMEOUT_MS);
    }),
  ]).finally(() => clearTimeout(timer));
}

/** Stops reading as soon as the limit is passed, because the length a sender claims cannot be trusted. */
async function textUpTo(request: Request, max: number): Promise<string | null> {
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let [out, size] = ['', 0];
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    out += decoder.decode(value, { stream: true });
  }
  return out + decoder.decode();
}

/** The same site. Behind a tunnel to a laptop the server itself speaks http, while the visitor sees https. */
const own = (origin: string, url: URL) => origin === url.origin || (url.protocol === 'http:' && origin === `https://${url.host}`);

/** Reads a small JSON body from this site only, or says why not. */
async function read(request: Request): Promise<Record<string, unknown> | Response> {
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ error: 'type' }, 415);
  const origin = request.headers.get('origin');
  if (origin && !own(origin, new URL(request.url))) return json({ error: 'origin' }, 403);
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES) return json({ error: 'too_long' }, 413);
  const raw = await textUpTo(request, MAX_BYTES);
  if (raw === null) return json({ error: 'too_long' }, 413);
  try {
    const body: unknown = JSON.parse(raw);
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    /* Answered below. */
  }
  return json({ error: 'json' }, 400);
}

/** One reading by the model, retried once. Null when there is no usable answer. */
async function ask(env: Env, text: string): Promise<Answer | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await timeout(
        env.AI!.run(MODEL, {
          messages: [
            { role: 'system', content: SYSTEM },
            { role: 'user', content: fence(text) },
          ],
          response_format: { type: 'json_schema', json_schema: { name: 'findings', schema: SCHEMA } },
          chat_template_kwargs: { enable_thinking: false },
          temperature: 0,
          max_completion_tokens: 3000,
        }),
      );
      const answer = validate(responseText(raw), text);
      if (answer) return answer;
    } catch {
      // Deliberately silent: an error message could contain part of the chat.
    }
  }
  return null;
}

async function check(request: Request, env: Env): Promise<Response> {
  const body = await read(request);
  if (body instanceof Response) return body;
  if (env.LIMITER) {
    const { success } = await env.LIMITER.limit({ key: request.headers.get('cf-connecting-ip') ?? 'local' });
    if (!success) return json({ status: 'basic', reason: 'busy' }, 429);
  }
  const { text } = body;
  if (typeof text !== 'string' || !text.trim()) return json({ error: 'empty' }, 400);
  if (text.length > MAX_CHARS) return json({ error: 'too_long' }, 413);
  if (!env.AI) return json({ status: 'basic', reason: 'not_configured' });
  const answer = await ask(env, text);
  return json(answer ? { status: 'ok', ...answer } : { status: 'basic', reason: 'unavailable' });
}

/** One free answer for Ask Sajag, the talk coach or Rohan. The rules for the voice are ours and never come from the page. */
async function chat(request: Request, env: Env): Promise<Response> {
  const body = await read(request);
  if (body instanceof Response) return body;
  if (env.LIMITER) {
    const { success } = await env.LIMITER.limit({ key: request.headers.get('cf-connecting-ip') ?? 'local' });
    if (!success) return json({ error: 'busy' }, 429);
  }
  const voice = VOICES.find((v) => v === body.voice);
  const list = Array.isArray(body.lines) ? (body.lines as { role?: unknown; content?: unknown }[]) : [];
  const fine = list.length > 0 && list.length <= MAX_LINES && list.every((l, i) => l && l.role === (i % 2 ? 'assistant' : 'user') && typeof l.content === 'string' && l.content.trim() && l.content.length <= MAX_CHARS);
  if (!voice || !fine || list.length % 2 === 0) return json({ error: 'bad_request' }, 400);
  if (!env.AI) return json({ error: 'not_configured' }, 503);
  try {
    const raw = await timeout(
      env.AI.run(MODEL, {
        messages: [{ role: 'system', content: SYSTEMS[voice] }, ...list.map(({ role, content }) => ({ role, content }))],
        chat_template_kwargs: { enable_thinking: false },
        temperature: 0.6,
        max_completion_tokens: 700,
      }),
    );
    const text = clean(String(responseText(raw) ?? ''));
    if (text) return json({ text });
  } catch {
    // Deliberately silent: an error message could contain part of the conversation.
  }
  return json({ error: 'unavailable' }, 502);
}

const STATUS: Partial<Record<Fault, number>> = { auth: 401, wrong: 401, code: 401, busy: 429, totp: 401, digits: 401, plan: 402, forbidden: 403, missing: 404, long: 413 };
// The __Host- prefix makes the browser refuse the cookie unless it is secure and for this host only.
const COOKIE = '__Host-ds';

/** Our own language model, unpacked on first use and kept while this copy of the server lives. */
const wake = () => { if (!ready()) { install(weights as unknown as Packed); installWords(words as unknown as Words); } };

async function family(request: Request, env: Env, op: string, context?: Pick<ExecutionContext, 'waitUntil'>): Promise<Response> {
  const body = await read(request);
  if (body instanceof Response) return body;
  if (!env.DB) return json({ error: 'missing' }, 404);
  wake();
  const service = new Family({
    store: new SealedStore(new D1Store(env.DB), env.DATA_KEY),
    now: Date.now,
    review: env.AI ? (chat) => ask(env, chat) : undefined,
    push: pusher(env),
    later: context && ((work) => context.waitUntil(work.catch(() => {}))),
  });
  const token = request.headers.get('cookie')?.match(/(?:^|;\s*)__Host-ds=([0-9a-f]{64})(?:;|$)/)?.[1] ?? null;
  try {
    const r = await service.handle(op, body, { token, address: request.headers.get('cf-connecting-ip') ?? 'local' });
    const response = json(r.body);
    if (r.token !== undefined) {
      response.headers.set('set-cookie', `${COOKIE}=${r.token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${r.token ? r.maxAge : 0}`);
    }
    return response;
  } catch (e) {
    // Asking who is signed in is an ordinary question, so "nobody" is not a failed request.
    if (op === 'home' && e instanceof Refused && e.fault === 'auth') return json({ error: 'auth' });
    // Faults are fixed words. Anything else stays unspecific, so nothing private can leak out.
    return e instanceof Refused ? json({ error: e.fault }, STATUS[e.fault] ?? 400) : json({ error: 'busy' }, 500);
  }
}

export default {
  async fetch(request: Request, env: Env, context?: Pick<ExecutionContext, 'waitUntil'>): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/check') return check(request, env);
    if (pathname === '/api/ask') return chat(request, env);
    if (pathname === '/api/status') return json({ ai: Boolean(env.AI), accounts: Boolean(env.DB), sealed: Boolean(env.DB && env.DATA_KEY), push: (env.DB && pusher(env) && env.VAPID_PUBLIC) || null });
    if (pathname.startsWith('/api/family/')) return family(request, env, pathname.slice(12), context);
    if (pathname.startsWith('/api/')) return json({ error: 'not_found' }, 404);
    return env.ASSETS.fetch(request);
  },
  async scheduled(_: unknown, env: Env): Promise<void> {
    if (!env.DB) return;
    const rows = new D1Store(env.DB);
    await rows.clean();
    const store = new SealedStore(rows, env.DATA_KEY);
    // Urgent alerts that nobody opened, and the daily notice for people whose app is closed.
    await new Family({ store, now: Date.now, push: pusher(env) }).tick();
  },
};
