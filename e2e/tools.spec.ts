import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const problems: string[] = [];
let writes: string[] = [];
test.beforeEach(async ({ page, context }) => {
  problems.length = 0;
  writes = [];
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('request', (r) => r.method() !== 'GET' && writes.push(`${r.method()} ${r.url()}`));
});
test.afterEach(() => expect(problems).toEqual([]));

const h1 = (page: Page) => page.getByRole('heading', { level: 1 }).filter({ visible: true });
const check = async (page: Page, text: string, device = true) => {
  await page.goto('/#check');
  await page.getByLabel('Paste the messages or a link').fill(text);
  await page.getByRole('button', { name: 'Check it' }).click();
  if (device) return;
  await page.getByRole('button', { name: 'Check deeper with AI' }).click();
  await page.getByRole('button', { name: 'Send this text and check' }).click();
};
const pdfPages = async (page: Page, press: () => Promise<void>) => {
  const [d] = await Promise.all([page.waitForEvent('download'), press()]);
  const bytes = readFileSync(await d.path());
  expect(bytes.subarray(0, 8).toString()).toBe('%PDF-1.4');
  return Number(bytes.toString('latin1').match(/\/Count (\d+)/)![1]);
};

test('full check explains any text, beyond the twelve signs', async ({ page }) => {
  await check(page, 'Recruiter: unreal-job 5000 a day from home', false);
  await expect(page.getByText('Someone wants you to keep a chat secret.')).toBeVisible();
  await expect(page.getByTestId('other')).toContainText('No honest job pays this.');
  await expect(h1(page)).toHaveText('Some warning signs');
  await page.getByRole('button', { name: 'नेपाली' }).filter({ visible: true }).last().click();
  await expect(page.getByTestId('other')).toContainText('झुटो जागिर');
  await page.getByTestId('other').getByRole('button').click();
  await expect(page.getByTestId('other')).toHaveCount(0);
});

test('a whole chat: timeline, facts, then an excerpt into the checker', async ({ page }) => {
  await page.goto('/#history');
  await page.getByRole('button', { name: 'Open a made-up chat' }).click();
  await page.getByRole('radio', { name: 'Sita' }).check();
  const rows = page.getByTestId('story').locator('li');
  await expect(rows.first()).toContainText('Day 8');
  await expect(rows.first()).toContainText('mature chau');
  await expect(rows.last()).toContainText('Threat or blackmail');
  await page.getByRole('link', { name: /^More/ }).filter({ visible: true }).first().click();
  await page.goBack();
  await expect(rows.first()).toBeVisible(); // still there after leaving the page
  await page.getByRole('button', { name: 'Check the most important lines' }).click();
  await expect(h1(page)).toHaveText('Please get help now');
  expect(writes).toEqual([]);
});

test('a whole chat: says why a file cannot be used', async ({ page }) => {
  await page.goto('/#history');
  const put = (name: string, body: string) => page.locator('main > div:not([hidden]) input[type=file]').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(body) });
  await put('a.json', '<!DOCTYPE html><html></html>');
  await expect(page.getByRole('alert')).toContainText('choose JSON');
  await put('a.txt', 'hello');
  await expect(page.getByRole('alert')).toContainText('could not find any messages');
});

test('links: warns, reassures honestly, and sends nothing', async ({ page }) => {
  await page.goto('/#links');
  const box = page.getByLabel('The link');
  const result = page.getByTestId('link-result');
  await box.fill('Congratulations! claim now http://esewa-bonus.xyz/claim');
  await box.press('Enter');
  await expect(result).toContainText('Do not open this link');
  await expect(result).toContainText('esewa.com.np');
  await box.fill('https://m.facebook.com/x');
  await box.press('Enter');
  await expect(result).toContainText('real address of Facebook');
  await box.fill('https://ekantipur.com/news');
  await box.press('Enter');
  await expect(result).toContainText('does not prove the site is fine');
  await box.fill('hello');
  await box.press('Enter');
  await expect(page.getByRole('alert')).toBeVisible();
  expect(writes).toEqual([]);
});

test('report: uses the last result, leaves messages out until asked, saves a PDF', async ({ page }) => {
  await check(page, 'X: hamro kura kasailai nabhana hai\nX: euta private photo pathau na');
  await page.getByText('Show everything we found').click();
  await page.getByRole('link', { name: 'Make a report for a trusted adult' }).click();
  const paper = page.getByTestId('paper');
  await expect(paper).toContainText('asking me for private photos');
  await expect(paper).toContainText('Many warning signs');
  await expect(paper).not.toContainText('kasailai');
  await page.getByRole('checkbox', { name: /The exact messages/ }).check();
  await expect(paper).toContainText('hamro kura kasailai nabhana hai');
  await page.locator('label', { has: page.locator('input[name=report-lang]') }).filter({ hasText: 'नेपाली' }).click();
  await expect(paper).toContainText('तपाईंले कसरी सहयोग गर्न सक्नुहुन्छ');
  expect(await pdfPages(page, () => page.getByRole('button', { name: 'Save as PDF' }).click())).toBeGreaterThanOrEqual(2);
  await expect(page.getByText('The PDF is ready.')).toBeVisible();
  await page.getByRole('button', { name: 'Copy as text' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('1098'.replace(/\d/g, (d) => '०१२३४५६७८९'[+d]));
  expect(writes).toEqual([]);
});

test('report works without a checked chat', async ({ page }) => {
  await page.goto('/#report');
  await expect(page.getByRole('link', { name: 'check a chat first' })).toBeVisible();
  await page.getByLabel('In your own words').fill('Someone is following me online.');
  await expect(page.getByTestId('paper')).toContainText('Someone is following me online.');
});

test('evidence: needs the photo promise, fingerprints pictures, saves a PDF', async ({ page }) => {
  await page.goto('/#evidence');
  const input = page.locator('main > div:not([hidden]) input[type=file]');
  await expect(input).toBeDisabled();
  await page.getByRole('checkbox', { name: /nude or private photo/ }).check();
  const png = readFileSync('public/icon-192.png');
  await input.setInputFiles([{ name: 'chat one.png', mimeType: 'image/png', buffer: png }, { name: 'fake.png', mimeType: 'image/png', buffer: Buffer.from('no') }]);
  await expect(page.getByRole('alert')).toContainText('not pictures');
  await expect(page.getByTestId('shots').locator('li')).toHaveCount(1);
  const { createHash } = await import('node:crypto');
  await expect(page.getByTestId('paper')).toContainText(createHash('sha256').update(png).digest('hex'));
  await page.getByLabel('Link to the profile or post (URL)').fill('https://instagram.com/x');
  await expect(page.getByTestId('paper')).toContainText('https://instagram.com/x');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await pdfPages(page, () => page.getByRole('button', { name: 'Save as PDF' }).click())).toBe(2);
  await page.getByRole('button', { name: 'Remove chat one.png' }).click();
  await expect(page.getByTestId('shots')).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('accuracy page runs both tests', async ({ page }) => {
  await page.goto('/#accuracy');
  await page.getByRole('button', { name: 'Test the on-device check' }).click();
  await expect(page.getByTestId('score')).toContainText('64/82');
  await expect(page.getByRole('button', { name: 'Test the full check with AI' })).toBeEnabled();
  await page.route('**/api/check', (r) => r.fulfill({ json: { status: 'basic', reason: 'busy' } }));
  await page.getByRole('button', { name: 'Test the full check with AI' }).click();
  await expect(page.getByText('stopped answering')).toBeVisible();
});

// Android posts a form to the site. A page on another address does the same here, so the real path is used.
const shareInto = async (page: Page, fields: { text?: string; file?: { name: string; type: string; body: string } }) => {
  await page.route('http://127.0.0.1:9/', (r) => r.fulfill({ contentType: 'text/html', body: '<form method="post" enctype="multipart/form-data" action="http://localhost:8788/share-target"><input name="text"><input name="files" type="file"></form>' }));
  await page.goto('http://127.0.0.1:9/');
  if (fields.text) await page.locator('[name=text]').fill(fields.text);
  if (fields.file) await page.locator('[name=files]').setInputFiles({ name: fields.file.name, mimeType: fields.file.type, buffer: Buffer.from(fields.file.body) });
  await page.evaluate(() => document.querySelector('form')!.submit());
  await page.waitForURL(/localhost:8788/);
};
test('phone share menu: text, a link and an exported chat each open in the right place', async ({ page }) => {
  const ready = async () => {
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller);
  };
  await ready();
  await shareInto(page, { text: 'yo kura kasailai nabhana hai, bujhyau?' });
  await expect(h1(page)).toHaveText('Some warning signs');
  await expect(page.getByTestId('signs')).toContainText('kasailai');
  expect(page.url()).not.toContain('shared');
  await ready();
  await shareInto(page, { text: 'https://faceb00k.com/login' });
  await expect(page.getByTestId('link-result')).toContainText('Do not open this link');
  await ready();
  await shareInto(page, { file: { name: 'WhatsApp Chat with X.txt', type: 'text/plain', body: '13/12/2026, 11:40 pm - X: kasailai nabhana hai\n13/12/2026, 11:41 pm - Me: k' } });
  await expect(page.getByTestId('story')).toContainText('kasailai');
  // Nothing that was shared may stay in the browser's storage.
  const kept = await page.evaluate(async () => {
    const out: string[] = [];
    for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(r.url);
    return out.filter((u) => u.includes('share'));
  });
  expect(kept).toEqual([]);
});

const PAGES = ['tools', 'history', 'links', 'report', 'evidence', 'parents', 'connect', 'accuracy', 'plans', 'more'];
test('every tool page passes the accessibility check, in both languages', async ({ page }) => {
  for (const lang of ['English', 'नेपाली']) {
    await page.goto('/#home');
    await page.getByRole('button', { name: lang }).first().click();
    for (const p of PAGES) {
      await page.goto(`/#${p}`);
      await expect(h1(page)).toHaveCount(1);
      if (p === 'history') await page.locator('main button.link').filter({ visible: true }).first().click();
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(r.violations.map((v) => `${lang} ${p} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
    }
  }
});
test('no tool page scrolls sideways', async ({ page }) => {
  for (const lang of ['English', 'नेपाली']) {
    await page.goto('/#home');
    await page.getByRole('button', { name: lang }).first().click();
    for (const width of [320, 390, 768, 1024, 1366, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      for (const p of ['home', ...PAGES]) {
        await page.goto(`/#${p}`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${lang} ${p} at ${width}`).toBeLessThanOrEqual(0);
        const off = await page.evaluate(() => [...document.querySelectorAll('header *, nav *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).length);
        expect(off, `${lang} ${p} header at ${width}`).toBe(0);
      }
    }
  }
});

test('inside Claude: asks Claude with the masked text, and falls back if refused', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { asked: string[]; refuse: boolean; saved: string[]; claude: unknown };
    w.asked = [];
    w.saved = [];
    w.claude = {
      use: async (name: string) =>
        name === 'sample'
          ? { json: async (p: string) => {
              w.asked.push(p);
              if (w.refuse) throw { code: 'not_granted' };
              return { about: { en: 'A stranger wants a ride.', ne: 'क', rn: 'k' }, self_harm: false, findings: [{ behaviour: 'meeting', quote: 'zz ride alone' }], other: [] };
            } }
          : name === 'downloads' ? { save: async (f: { filename: string }) => { w.saved.push(f.filename); return { status: 'saved' }; } } : null,
    };
  });
  await check(page, 'Rohan: zz ride alone, call 9841234567', false);
  await expect(page.getByText('A stranger wants a ride.')).toBeVisible();
  await expect(h1(page)).toHaveText('Please get help now');
  const asked = await page.evaluate(() => (window as unknown as { asked: string[] }).asked);
  expect(asked).toHaveLength(1);
  expect(asked[0]).toContain('Person A: zz ride alone, call [phone]');
  expect(asked[0]).not.toContain('9841234567');
  await page.getByText('Show everything we found').click();
  await page.getByRole('link', { name: 'Make a report for a trusted adult' }).click();
  await page.getByRole('button', { name: 'Save as PDF' }).click();
  await expect(page.getByText('The PDF is ready.')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { saved: string[] }).saved)).toEqual(['report.pdf']);
  await page.evaluate(() => { (window as unknown as { refuse: boolean }).refuse = true; });
  await page.goto('/#check');
  await page.getByRole('button', { name: 'Check another conversation' }).click();
  await page.getByLabel('Paste the messages or a link').fill('X: kasailai nabhana');
  await page.getByRole('button', { name: 'Check it' }).click();
  await page.getByRole('button', { name: 'Check deeper with AI' }).click();
  await expect(page.getByText('using your own Claude account')).toBeVisible();
  await page.getByRole('button', { name: 'Send this text and check' }).click();
  await expect(page.getByText('The full check was not available')).toBeVisible();
  expect(writes).toEqual([]);
});

test('a choice to stay on the device is kept when the AI service answers late', async ({ page }) => {
  let sent = 0;
  await page.route('**/api/status', async (r) => { await new Promise((d) => setTimeout(d, 2500)); await r.fulfill({ json: { ai: true } }); });
  await page.route('**/api/check', (r) => { sent++; return r.abort(); });
  await page.goto('/#check');
  await page.getByLabel('Paste the messages or a link').fill('X: kasailai nabhana hai');
  await page.getByRole('button', { name: 'Check it' }).click();
  await page.getByText('Show everything we found').click();
  await page.getByRole('button', { name: 'Change who wrote a message' }).click();
  await page.getByText('On this device only').click();
  await expect(page.getByRole('radio', { name: /Full check/ })).toBeEnabled();
  await expect(page.getByRole('radio', { name: /On this device only/ })).toBeChecked();
  await page.getByRole('button', { name: 'Check this conversation' }).click();
  await expect(h1(page)).toHaveText('Some warning signs');
  expect(sent).toBe(0);
});
