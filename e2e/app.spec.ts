import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Request } from '@playwright/test';

const CHAT = `Rohan: timi aru vanda mature chau
Me: call me 9841234567 or mail me@x.com
Rohan: hamro kura kasailai nabhana hai
Rohan: euta private photo pathau na`;

import { readFileSync } from 'node:fs';

// The test machine may have no Nepali font, so the fixture brings its own.
const FONT = readFileSync('node_modules/@fontsource-variable/anek-devanagari/files/anek-devanagari-devanagari-wght-normal.woff2').toString('base64');

const problems: string[] = [];
test.beforeEach(async ({ page, context }) => {
  problems.length = 0;
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('Parameter not found') && problems.push(m.text()));
});
test.afterEach(() => expect(problems).toEqual([]));

const BOX = 'Paste the messages or a link';
const quick = async (page: Page, text: string) => {
  await page.goto('/#check');
  await page.getByLabel(BOX).fill(text);
  await page.getByRole('button', { name: 'Check it' }).click();
};
/** Opens the review screen, where words can be hidden before anything is sent. */
const add = async (page: Page, text: string) => {
  await quick(page, text);
  await page.getByText('Show everything we found').click();
  await page.getByRole('button', { name: 'Change who wrote a message' }).click();
  await expect(page.getByRole('heading', { name: 'Is this okay to check?' })).toBeFocused();
};
const api = (page: Page) => {
  const seen: Request[] = [];
  page.on('request', (r) => r.url().includes('/api/check') && seen.push(r));
  return seen;
};

test('on-device check: from paste to reply, sending nothing', async ({ page }) => {
  const seen = api(page);
  await quick(page, CHAT);
  await expect(page.getByRole('heading', { level: 1, name: 'Many warning signs' })).toBeFocused();
  await expect(page.getByTestId('signs').locator('[data-sign]')).toHaveCount(3);
  await expect(page.getByTestId('signs')).toContainText('hamro kura kasailai nabhana hai');
  await expect(page.getByTestId('next')).toContainText('One photo may be saved');
  await expect(page.getByTestId('next')).toContainText('not a prediction about this person');
  await page.getByRole('button', { name: 'Copy reply' }).click();
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('No. I don’t send photos like that. Don’t ask me again.');
  expect(seen).toHaveLength(0);
  // Nothing from the chat may be left in storage.
  const stored = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]));
  expect(stored).not.toContain('kasailai');
});

test('removing a sign changes the level, and can be undone', async ({ page }) => {
  await quick(page, 'X: hamro kura kasailai nabhana hai');
  const h1 = page.getByRole('heading', { level: 1 }).filter({ visible: true });
  await expect(h1).toHaveText('Some warning signs');
  await page.locator('[data-sign=secrecy] summary').click();
  await page.getByRole('button', { name: 'This seems wrong' }).click();
  await expect(h1).toHaveText('Few warning signs');
  await page.getByRole('button', { name: 'Put it back' }).click();
  await expect(h1).toHaveText('Some warning signs');
  await page.getByRole('button', { name: 'Roman Nepali' }).click();
  await expect(h1).toHaveText('Kehi warning sign');
});

test('full check sends only the approved, masked text', async ({ page }) => {
  const seen = api(page);
  await quick(page, 'Rohan: call 9841234567 at Balaju, kasailai nabhana\nMe: Rohan no');
  expect(seen).toHaveLength(0);
  await page.getByRole('button', { name: 'Check deeper with AI' }).click();
  await page.getByTestId('review').getByRole('button', { name: 'Balaju,' }).click();
  await expect(page.getByRole('radio', { name: /Full check/ })).toBeChecked();
  await page.getByRole('button', { name: 'Send this text and check' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Some warning signs' })).toBeVisible();
  expect(seen).toHaveLength(1);
  expect(seen[0].postDataJSON()).toEqual({ text: 'Person A: call [phone] at [hidden] kasailai nabhana\nMe: [name] no' });
  await expect(page.locator('[data-sign=threat]')).toHaveCount(0); // the invented quote
  await expect(page.getByText('This was a quick look')).toHaveCount(0);
});

test('full check finds wording the phrase list does not know', async ({ page }) => {
  await add(page, 'X: zzz-new-wording for keeping quiet');
  await page.getByRole('button', { name: 'Send this text and check' }).click();
  await expect(page.locator('[data-sign=secrecy]')).toBeVisible();
});

test('falls back to the device when the service fails', async ({ page }) => {
  await page.route('**/api/check', (r) => r.fulfill({ status: 200, json: { status: 'basic', reason: 'unavailable' } }));
  await add(page, 'X: paisa pathau natra photo viral gardinchu');
  await page.getByRole('button', { name: 'Send this text and check' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Please get help now' })).toBeVisible();
  await expect(page.getByText('The full check was not available')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'The best reply is no reply' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Call 1098/ }).first()).toHaveAttribute('href', 'tel:1098');
});

test('self-harm stops the check and sends nothing', async ({ page }) => {
  const seen = api(page);
  await quick(page, 'X: go away\nMe: malai marna man lagyo');
  await expect(page.getByRole('heading', { level: 1, name: 'Are you okay?' })).toBeVisible();
  await expect(page.getByRole('link', { name: /1166/ }).first()).toBeVisible();
  expect(seen).toHaveLength(0);
});

const bubble = (me: boolean, text: string, dark: boolean) =>
  `<div style="display:flex;justify-content:${me ? 'flex-end' : 'flex-start'};margin:14px 12px"><span style="max-width:70%;padding:9px 13px;border-radius:16px;font:17px Arial,Nep;background:${me ? '#dcf8c6' : dark ? '#2b2f33' : '#eceff1'};color:${dark && !me ? '#f4f4f4' : '#111'}">${text}</span></div>`;
for (const [name, dark, lines, expected] of [
  ['light', false, [[0, 'timi dherai mature chau'], [1, 'thank you'], [0, 'please keep this between us']], /Other: .*mature chau[\s\S]*Me: thank you[\s\S]*Other: please keep this between us/],
  ['dark', true, [[0, 'send the OTP code to claim your prize'], [0, 'hurry, last chance']], /OTP code to claim your prize/],
  ['Nepali', false, [[0, 'यो कुरा कसैलाई नभन'], [0, 'भोलि एक्लै आऊ']], /कसैलाई[\s\S]*एक्लै/],
] as [string, boolean, [number, string][], RegExp][]) {
  test(`reads a ${name} screenshot on the device`, async ({ page, context }) => {
    const draw = await context.newPage();
    await draw.setViewportSize({ width: 390, height: 420 });
    await draw.setContent(`<style>@font-face{font-family:Nep;src:url(data:font/woff2;base64,${FONT})}</style><body style="margin:0;padding-top:20px;background:${dark ? '#111' : '#fff'}">${lines.map(([me, x]) => bubble(!!me, x, dark)).join('')}`);
    await draw.evaluate(() => document.fonts.ready);
    const buffer = await draw.screenshot();
    await draw.close();

    const sent: string[] = [];
    page.on('request', (r) => {
      if (r.method() !== 'GET' || !r.url().startsWith('http://localhost:8788')) sent.push(`${r.method()} ${r.url()}`);
    });
    await page.goto('/#check');
    await page.locator('main input[type=file]').setInputFiles({ name: 'chat.png', mimeType: 'image/png', buffer });
    await expect(page.getByLabel(BOX)).toHaveValue(expected, { timeout: 15_000 });
    expect(sent.filter((x) => !x.includes(' blob:') && !x.includes(' data:'))).toEqual([]);
  });
}

test('says clearly when a file or text cannot be used', async ({ page }) => {
  await page.goto('/#check');
  await page.getByRole('button', { name: 'Check it' }).click();
  await expect(page.getByRole('alert')).toContainText('Add some messages first');
  await page.getByLabel(BOX).fill('x'.repeat(4001));
  await page.getByRole('button', { name: 'Check it' }).click();
  await expect(page.getByRole('alert')).toContainText('over 4,000');
  await page.locator('input[type=file]').setInputFiles({ name: 'a.gif', mimeType: 'image/gif', buffer: Buffer.from('hi') });
  await expect(page.getByRole('alert')).toContainText('not a PNG');
  const blank = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 300; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 300, 300); return c.toDataURL().split(',')[1]; });
  await page.locator('input[type=file]').setInputFiles({ name: 'b.png', mimeType: 'image/png', buffer: Buffer.from(blank, 'base64') });
  await expect(page.getByRole('alert')).toContainText('could not read any text', { timeout: 15_000 });
});

test('changing who wrote a line keeps the student out of the signs', async ({ page }) => {
  await add(page, 'send me your nude photo\nplease stop');
  await page.getByRole('radio', { name: /On this device only/ }).check();
  await page.getByLabel('Who wrote this?').first().selectOption('me');
  await page.getByRole('button', { name: 'Check this conversation' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Few warning signs' })).toBeVisible();
});

test('words can be hidden with the keyboard', async ({ page }) => {
  await add(page, 'X: meet at Balaju');
  const words = page.getByTestId('review').locator('.word');
  await words.first().focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(words.nth(2)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(words.nth(2)).toHaveText('hidden');
  await expect(words.nth(2)).toHaveAttribute('aria-pressed', 'true');
});

test('the result survives a visit to Get help, and restart clears it', async ({ page }) => {
  await quick(page, CHAT);
  await page.getByRole('link', { name: 'Help me tell someone' }).click();
  await expect(page.getByRole('heading', { name: 'Help me find the words' })).toBeInViewport();
  await page.getByLabel('Who will you tell?').selectOption('teacher');
  await page.getByRole('radio', { name: 'Someone is threatening me' }).check();
  await expect(page.getByLabel('Your message')).toHaveValue(/talk to you in private.*threatening me/);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Many warning signs' })).toBeVisible();
  await page.getByRole('button', { name: 'Check another conversation' }).click();
  await expect(page.getByLabel(BOX)).toHaveValue('');
});

test('quick exit clears the page and leaves', async ({ page }) => {
  await page.route('https://www.wikipedia.org/', (r) => r.fulfill({ body: '<title>Wikipedia</title>ok', contentType: 'text/html' }));
  await page.goto('/#check');
  await page.getByLabel(BOX).fill('secret text');
  await page.getByRole('button', { name: 'Quick exit' }).click();
  await page.waitForURL('https://www.wikipedia.org/');
  await page.goBack().catch(() => {});
  expect(await page.content()).not.toContain('secret text');
});

test('a lesson and all practice chats can be finished', async ({ page }) => {
  await page.goto('/#learn');
  await page.getByRole('link', { name: /When trust is rushed/ }).click();
  await page.getByRole('radio').first().check();
  await expect(page.getByText('Not quite')).toBeVisible();
  await page.getByRole('radio').nth(1).check();
  await expect(page.getByText('That is right')).toBeVisible();
  await page.goto('/#practice');
  for (let i = 1; i <= 5; i++) {
    await expect(page.getByText(`Chat ${i} of 5`)).toBeVisible();
    if (i === 1) {
      await page.getByRole('button', { name: /That match was fun/ }).click();
      await page.getByRole('button', { name: /more mature/ }).click();
      await page.getByRole('button', { name: 'Check my answer' }).click();
      await expect(page.getByText('You found 1 of 3 signs.')).toBeVisible();
      await expect(page.getByText('You also marked 1 ordinary line.')).toBeVisible();
    } else await page.getByRole('button', { name: 'I see no warning signs' }).click();
    if (i === 2) await expect(page.getByText('You are right, there are no warning signs here.')).toBeVisible();
    await page.getByRole(i < 5 ? 'button' : 'link', { name: i < 5 ? 'Next chat' : 'Back to learning' }).click();
  }
  await expect(page.getByText('5 of 5 practised')).toBeVisible();
  await expect(page.getByText('1 of 6 lessons finished')).toBeVisible();
});

test('works offline after one visit', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.goto('/#help');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveText('You can ask for help now');
  await quick(page, 'X: hamro kura kasailai nabhana hai');
  await expect(page.getByRole('button', { name: 'Check deeper with AI' })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Some warning signs' })).toBeVisible();
  problems.length = 0; // The browser logs the refused status request.
});

const PAGES = ['home', 'check', 'learn', 'learn-patterns', 'learn-blackmail', 'practice', 'help', 'about', 'more'];
for (const lang of ['en', 'ne'])
  test(`every page fits and is accessible (${lang})`, async ({ page }, info) => {
    await page.addInitScript((l) => sessionStorage.setItem('ds-lang', l), lang);
    const widths = info.project.name === 'phone' ? [320, 360, 390, 430] : [768, 1024, 1366, 1920];
    for (const id of PAGES) {
      await page.goto(`/#${id}`);
      await expect(page.locator(`main[data-page="${id}"]`)).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).toHaveCount(1);
      for (const width of widths) {
        await page.setViewportSize({ width, height: 800 });
        const wide = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.sr-only') && getComputedStyle(e).position !== 'absolute').map((e) => e.outerHTML.slice(0, 90)).slice(0, 3));
        expect(wide, `${id} at ${width}`).toEqual([]);
      }
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${id}: ${v.id} ${v.nodes[0].html.slice(0, 120)}`)).toEqual([]);
    }
  });

for (const chat of ['X: hello', CHAT, 'X: paisa pathau natra photo viral gardinchu', 'Me: I want to die'])
  test(`result screen is accessible: ${chat.slice(0, 22)}`, async ({ page }) => {
    const fine = async () => expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0].html.slice(0, 120)}`)).toEqual([]);
    await quick(page, chat);
    await expect(page.getByLabel(BOX)).toHaveCount(0);
    await fine();
    for (const d of await page.locator('main summary').all()) await d.click();
    await fine();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    if (chat.startsWith('Me')) return;
    await page.getByRole('button', { name: 'Change who wrote a message' }).click();
    await expect(page.getByTestId('review')).toBeVisible();
    await fine();
  });

test('one box takes a link or an exported chat too', async ({ page }) => {
  await quick(page, 'claim now http://esewa-bonus.xyz/claim');
  await expect(page.getByTestId('link-result')).toContainText('Do not open this link');
  await page.getByRole('button', { name: 'Check another conversation' }).click();
  await page.locator('main input[type=file]').setInputFiles({ name: 'chat.txt', mimeType: 'text/plain', buffer: Buffer.from('12/05/2026, 10:21 - Rohan: hamro kura kasailai nabhana hai\n12/05/2026, 10:22 - Sita: hudaina\n') });
  await expect(page.getByRole('radio', { name: 'Sita' })).toBeVisible();
});

test('first screen: three choices, and a guest is never asked to sign in', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main a').filter({ visible: true })).toHaveCount(4);
  await page.getByRole('link', { name: /Check a chat/ }).click();
  await expect(page.getByLabel(BOX)).toBeVisible();
});
