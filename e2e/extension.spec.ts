/// <reference types="chrome" />
import { chromium, expect, test } from '@playwright/test';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Extensions need the full browser, not the headless shell. Set FULL_CHROMIUM to its path if it is not on the default one.
test('browser extension: loads, reads chosen text and links, keeps nothing', async ({ viewport }) => {
  test.skip((viewport?.width ?? 0) < 1000, 'desktop only');
  const dir = resolve('dist-extension');
  const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'ds-')), {
    executablePath: process.env.FULL_CHROMIUM || undefined,
    headless: false,
    args: ['--headless=new', `--disable-extensions-except=${dir}`, `--load-extension=${dir}`],
  });
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  const id = new URL(worker.url()).host;
  const page = await context.newPage();
  const problems: string[] = [];
  const outside: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('request', (r) => !r.url().startsWith('chrome-extension://') && !r.url().startsWith('data:') && outside.push(r.url()));
  await page.setViewportSize({ width: 380, height: 800 });
  await page.goto(`chrome-extension://${id}/panel.html`);
  await expect(page.getByRole('button', { name: 'Read the chat on this page' })).toBeVisible();

  // The same hand-over the right-click menu makes.
  const send = (kind: string, text: string) => worker.evaluate((p) => (globalThis as unknown as { chrome: typeof chrome }).chrome.storage.session.set({ pending: p }), { kind, text });
  await send('text', 'yo kura kasailai nabhana hai\neuta private photo pathau na');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Many warning signs');
  await expect(page.locator('[data-sign]')).toHaveCount(2);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
  await page.getByRole('button', { name: 'ने' }).click();
  await expect(page.getByText('अब के गर्ने')).toBeVisible();
  await page.getByRole('button', { name: 'EN' }).click();
  await page.getByRole('button', { name: 'Check something else' }).click();
  await page.getByText('Or paste messages or a link').click();
  await page.getByRole('textbox').fill('Other: euta private photo pathau na\nMe: kasailai nabhana');
  await page.getByRole('button', { name: 'Check it' }).click();
  await expect(page.locator('[data-sign]')).toHaveCount(1);
  await send('link', 'https://faceb00k.com/login');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Do not open this link');
  await send('text', 'malai marna man lagyo');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Are you okay?');
  expect(await worker.evaluate(() => (globalThis as unknown as { chrome: typeof chrome }).chrome.storage.session.get())).toEqual({});
  expect(problems).toEqual([]);
  expect(outside).toEqual([]);
  await context.close();
});

const CHAT = `<!doctype html><title>Messenger</title><body style="margin:0"><div id="chat" style="height:560px;overflow-y:auto;width:900px">
<div style="height:700px"></div>
<style>#chat p{margin:8px;width:fit-content;padding:8px 12px;background:#eee;border-radius:16px} #chat .me{margin-left:auto;background:#09f;color:#fff}</style></div>
<div contenteditable="true" role="textbox" aria-label="Message" id="box" style="border:1px solid;min-height:30px;width:800px"></div>
<script>const chat=document.getElementById('chat');window.add=(t,me)=>{const p=document.createElement('p');p.textContent=t;if(me)p.className='me';chat.append(p);chat.scrollTop=1e6};
window.sent=[];document.getElementById('box').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();sent.push(e.target.textContent);e.target.textContent=''}})</script></body>`;

test('background guard: watches an allowed chat, covers a dangerous message, asks before a number is sent, and sends nothing', async ({ viewport }) => {
  test.skip((viewport?.width ?? 0) < 1000, 'desktop only');
  // Chrome's own permission question cannot be clicked by a test, so this copy starts with the sites allowed.
  const dir = mkdtempSync(join(tmpdir(), 'sajag-'));
  cpSync(resolve('dist-extension'), dir, { recursive: true });
  const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
  manifest.host_permissions = manifest.optional_host_permissions;
  delete manifest.optional_host_permissions;
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest));
  const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'ds-')), {
    executablePath: process.env.FULL_CHROMIUM || undefined,
    headless: false,
    viewport: { width: 1200, height: 800 },
    args: ['--headless=new', `--disable-extensions-except=${dir}`, `--load-extension=${dir}`],
  });
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  type C = { chrome: typeof chrome };
  await expect.poll(() => worker.evaluate(async () => (await (globalThis as unknown as C).chrome.scripting.getRegisteredContentScripts()).length)).toBe(1);
  const outside: string[] = [];
  await context.route(/^https?:/, (r) => {
    if (r.request().isNavigationRequest()) return r.fulfill({ contentType: 'text/html', body: CHAT });
    outside.push(r.request().url());
    return r.abort();
  });
  const page = await context.newPage();
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  await page.goto('https://www.messenger.com/t/1');
  const add = (text: string, me = false) => page.evaluate(([t, m]) => (window as unknown as { add: (t: string, m: boolean) => void }).add(t as string, m as boolean), [text, me]);
  const badge = () => worker.evaluate(async () => { const c = (globalThis as unknown as C).chrome; const [t] = await c.tabs.query({ url: 'https://www.messenger.com/*' }); return c.action.getBadgeText({ tabId: t.id! }); });
  const blurred = () => page.locator('#chat p').evaluateAll((l) => l.filter((p) => (p as HTMLElement).style.filter.includes('blur')).map((p) => p.textContent));

  // Friends: a shield, no badge, nothing covered.
  await add('homework sakyo?');
  await add('chaina haha', true);
  await add('momo khuwaina bhane marchu ni 😂😂');
  await page.waitForTimeout(1500);
  expect([await badge(), await blurred()]).toEqual(['', []]);
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-friends.png` });

  // Then a stranger's steps.
  for (const t of ['timi aru vanda dherai mature chau', 'hamro kura kasailai nabhana hai', 'euta private photo pathau na', 'pathainau bhane hamro sabai chat timro sathi haru lai pathaidinchu']) await add(t);
  await expect.poll(badge).toBe('!');
  await expect.poll(blurred).toContain('euta private photo pathau na');
  if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-danger.png` });
  // A covered message opens with a tap, and stays open.
  await page.getByText('euta private photo pathau na').click();
  await add('ok?');
  await page.waitForTimeout(1200);
  expect(await blurred()).not.toContain('euta private photo pathau na');

  // A phone number waits for a second Enter. Ordinary words do not.
  const box = page.getByRole('textbox', { name: 'Message' });
  const sent = () => page.evaluate(() => (window as unknown as { sent: string[] }).sent);
  await box.click();
  await page.keyboard.type('mero number 9841234567');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  expect(await sent()).toEqual([]);
  await page.keyboard.press('Enter');
  expect(await sent()).toEqual(['mero number 9841234567']);
  await page.keyboard.type('huncha');
  await page.waitForTimeout(300);
  // They had just asked for a photo, so even a short yes waits for a second Enter.
  await page.keyboard.press('Enter');
  expect(await sent()).toHaveLength(1);
  await page.keyboard.press('Enter');
  expect(await sent()).toHaveLength(2);

  // Two numbers are kept, nothing is sent, and the page cannot look inside the shield.
  const kept = await worker.evaluate(async () => (globalThis as unknown as C).chrome.storage.local.get());
  expect(kept).toEqual({ day: { date: new Date().toDateString(), chats: 1, worrying: 1 } });
  const notes = () => worker.evaluate(async () => Object.keys(await (globalThis as unknown as C).chrome.notifications.getAll()).map((k) => k.split('-')[0]));
  await expect.poll(notes).toContain('risk');
  // The question of the day, brought forward.
  await worker.evaluate(() => (globalThis as unknown as C).chrome.alarms.create('evening', { when: Date.now() + 300 }));
  await expect.poll(notes, { timeout: 20_000 }).toContain('evening');
  expect(await page.evaluate(() => [...document.documentElement.children].some((e) => e.shadowRoot))).toBe(false);
  expect(outside).toEqual([]);
  expect(problems).toEqual([]);
  // Other pages on the web are never read.
  await page.goto('https://example.com/');
  await add('euta private photo pathau na');
  await page.waitForTimeout(1200);
  expect(await blurred()).toEqual([]);
  await context.close();
});
