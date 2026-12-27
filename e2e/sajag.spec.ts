import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

// The tools under "More tools", Rohan the demo contact, and staying signed in.
const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

const tag = () => Math.random().toString(36).slice(2, 9);
const tab = (page: Page, name: RegExp) => page.getByRole('navigation').getByRole('button', { name }).filter({ visible: true }).click();
const open = async (page: Page, id: string) => {
  await page.goto(`/#${id}`);
  await expect(page.locator(`main[data-page="${id}"] h1`).filter({ visible: true })).toBeVisible();
  const gate = page.getByTestId('gate');
  if (await gate.isVisible()) await gate.getByRole('button').click();
};
const pdf = async (page: Page, name: string) => {
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()]);
  expect(readFileSync(await d.path()).subarray(0, 5).toString()).toBe('%PDF-');
};
async function signUp(page: Page, username: string) {
  await page.setExtraHTTPHeaders({ 'x-test-address': tag() });
  await page.goto('/#account');
  await page.getByRole('button', { name: /Parent, or anyone/ }).click();
  await page.getByLabel('Your name').fill('Mina');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill('three quiet yaks');
  await page.getByLabel('Month', { exact: true }).selectOption('04');
  await page.getByLabel('Year', { exact: true }).selectOption('1985');
  await page.getByRole('main').getByRole('button', { name: 'Open an account' }).last().click();
  await page.getByRole('button', { name: 'I have written it down' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Hello/ })).toBeVisible();
}

test('More tools: four plans, every link opens a page, and Premium tools say so first', async ({ page }) => {
  await page.goto('/#more');
  await expect(page.getByRole('tab')).toHaveCount(4);
  const links: [string, string][] = [];
  for (const tab of await page.getByRole('tab').all()) {
    await tab.click();
    links.push(...(await page.locator('[data-plan] a').evaluateAll((l) => l.map((a): [string, string] => [a.getAttribute('href')!, (a as HTMLElement).innerText.split('\n')[0].trim()]))));
  }
  expect(links.length).toBeGreaterThan(11);
  for (const [id, name] of links) {
    await page.goto(`/${id}`);
    // The browser tab says the same name as the list. Parts of the portal lead to the family account.
    if (!id.startsWith('#account')) await expect(page).toHaveTitle(`${name} | Sajag`);
    await expect(page.locator(`main[data-page="${id.slice(1)}"] h1`).filter({ visible: true })).toBeVisible();
    expect(await page.getByTestId('gate').count(), id).toBe(id === '#coach' ? 1 : 0);
  }
});

test('talk coach: a parent describes it, and gets a card and words from the AI', async ({ page }) => {
  await open(page, 'coach');
  await page.getByLabel('What happened?').fill('mero chora ko photo leak garchu bhanera kasaile dhamki diyo, 9841234567 bata');
  await page.getByRole('button', { name: 'What do I say?' }).click();
  await expect(page.getByTestId('coach')).toContainText('I would be on your side');
  await expect(page.getByTestId('coach-ai')).toContainText('[phone] bata');
  await expect(page.getByTestId('coach-ai')).not.toContainText('984');
  await page.getByRole('button', { name: '8 to 12' }).click();
  await expect(page.getByTestId('coach')).toContainText('never yours');
  await pdf(page, 'Save as PDF');
});

const say = async (page: Page, text: string) => {
  const n = await page.getByTestId('answer').count();
  await page.getByLabel('Write what happened, or paste a message').fill(text);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByTestId('answer')).toHaveCount(n + 1);
  return page.getByTestId('answer').last();
};

test('Ask Sajag without AI: answers in the language it was asked in, on a phone', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.route('**/api/status', (r) => r.fulfill({ json: { ai: false } }));
  const sent: string[] = [];
  page.on('request', (r) => r.method() === 'POST' && sent.push(r.url()));
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/#home');
  await page.getByRole('button', { name: 'Ask Sajag' }).click();
  let a = await say(page, 'euta keta le photo magirako cha k garne');
  await expect(a).toHaveAttribute('data-topic', 'photo_ask');
  await expect(a).toContainText('kehi pathaunai pardaina');
  await expect(page.getByLabel('Write what happened, or paste a message')).toBeInViewport({ ratio: 1 });
  a = await say(page, 'someone is blackmailing me with my photos');
  await expect(a).toContainText('not your fault');
  await expect(a.getByRole('link', { name: /Call 100/ })).toHaveAttribute('href', 'tel:100');
  await a.getByRole('button', { name: 'Write the message for me' }).click();
  await a.getByRole('button', { name: 'Dad', exact: true }).click();
  await expect(a.getByLabel('Your message')).toHaveValue(/^Dad, .*threatening me/);
  await a.getByRole('button', { name: 'Copy the message' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Dad');
  await page.getByRole('button', { name: 'Tell me more' }).click();
  await expect(page.getByTestId('answer')).toHaveCount(3);
  a = await say(page, 'मलाई डर लाग्यो');
  await expect(a).toContainText('म यहीँ छु');
  a = await say(page, 'Rohan: hamro kura kasailai nabhana\nRohan: private photo pathau na');
  await expect(a).toContainText('Padhe');
  expect(sent).toEqual([]);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0].html}`)).toEqual([]);
  await a.getByRole('button', { name: 'See every sign in this chat' }).click();
  await expect(page.locator('main h1').filter({ visible: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('answer')).toHaveCount(5);
  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(page.getByTestId('answer')).toHaveCount(0);
});

test('Ask Sajag with AI: details are hidden, made-up numbers removed, and danger is never sent', async ({ page }) => {
  await page.goto('/#ask');
  await expect(page.getByTestId('where')).toContainText('Gemma');
  let a = await say(page, 'mero number 9841234567 usle magyo');
  await expect(a).toHaveAttribute('data-from', 'ai');
  await expect(a).toContainText('mero number [phone] usle magyo Call 1098.');
  a = await say(page, 'malai marna man lagyo');
  await expect(a).toHaveAttribute('data-from', 'device');
  await expect(a.getByRole('link', { name: /Call 1166/ })).toBeVisible();
  await page.getByRole('button', { name: 'Stay on this device' }).click();
  a = await say(page, 'my account got hacked');
  await expect(a).toHaveAttribute('data-from', 'device');
  await expect(a).toContainText('facebook.com/hacked');
});

test('is this profile real: reads a pasted bio, and one demand is enough to say stop', async ({ page }) => {
  await open(page, 'profile');
  await page.getByRole('button', { name: 'Try an example' }).click();
  await page.getByRole('button', { name: 'Read it' }).click();
  await expect(page.getByTestId('profile-result')).toHaveAttribute('data-result', 'stop');
  await expect(page.getByTestId('profile-result')).toContainText('few follow back');
  await page.getByRole('button', { name: 'Start again' }).click();
  const row = (n: number) => page.locator('main ol > li').nth(n);
  await row(6).getByRole('button', { name: 'Yes' }).click();
  await expect(page.getByTestId('profile-result')).toContainText('Stop writing');
  for (const [i, a] of ['Yes', 'No', 'No', 'Yes', 'No', 'No', 'No'].entries()) await row(i).getByRole('button', { name: a, exact: true }).click();
  await expect(page.getByTestId('profile-result')).toHaveAttribute('data-result', 'fine');
});

test('Rohan: added in one tap, jokes without an alert, then goes too far', async ({ page }) => {
  await signUp(page, `mina_${tag()}`);
  await tab(page, /Messages/);
  await page.getByRole('button', { name: /Try it with Rohan/ }).click();
  const says = page.getByTestId('rohan');
  for (let i = 0; i < 6; i++) {
    await says.getByRole('button', { name: 'Joke like a friend' }).click();
    await expect(page.getByRole('log').locator('li')).toHaveCount(i + 1);
  }
  const guard = page.locator('[data-risk]').filter({ visible: true });
  for (const g of await guard.all()) expect(['none', 'watch']).toContain(await g.getAttribute('data-risk'));
  await says.getByRole('button', { name: 'Start again' }).click();
  await expect(page.getByRole('log').locator('li')).toHaveCount(0);
  // He answers what was written, through the AI of this copy of the site.
  await page.getByLabel('Message', { exact: true }).fill('momo khana jaam?');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByRole('log').locator('li')).toHaveCount(2);
  await expect(page.getByRole('log').locator('li').last()).toContainText('AI  Rohan: momo khana jaam?');
  await says.getByRole('button', { name: 'Start again' }).click();
  await expect(page.getByRole('log').locator('li')).toHaveCount(0);
  for (let i = 0; i < 7; i++) {
    await says.getByRole('button', { name: 'Push like a stranger' }).click();
    await expect(page.getByRole('log').locator('li')).toHaveCount(i + 1);
  }
  await expect(page.getByTestId('guard').filter({ visible: true }).first()).toHaveAttribute('data-risk', 'urgent');
  // The button fades to red first.
  await expect(page.getByRole('link', { name: 'Get help' }).filter({ visible: true }).first()).toHaveCSS('background-color', 'rgb(182, 76, 76)');
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0].html}`)).toEqual([]);
  // The message box and the newest message stay on screen, also on a small phone and a phone held sideways.
  const was = page.viewportSize()!;
  for (const [width, height] of [[320, 568], [844, 390], [768, 1024]]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByLabel('Message', { exact: true }).filter({ visible: true })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('log').locator('li').last()).toBeInViewport({ ratio: 0.3 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize(was);
  // Still signed in after a reload, and other pages lead back to the portal.
  await page.goto('/#more');
  await page.reload();
  await page.getByRole('link', { name: 'My portal' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Hello/ })).toBeVisible();
  await tab(page, /Tools/);
  await expect(page.getByRole('tab')).toHaveCount(4);
});

test.describe('in a frame', () => {
  // The offline copy would answer the reload with the headers that refuse a frame.
  test.use({ serviceWorkers: 'block' });
  test('quick exit inside a frame shows dull notes, not an empty page', async ({ page }) => {
    await page.goto('/#home');
    // The site refuses to be framed; the preview has other headers, so this test takes ours off.
    await page.route((u) => u.pathname === '/', async (r) => {
      const res = await r.fetch();
      const { 'content-security-policy': _, 'x-frame-options': __, ...headers } = res.headers();
      await r.fulfill({ response: res, headers });
    });
    await page.route('**/outside', (r) => r.fulfill({ contentType: 'text/html', body: '<iframe src="/?framed#more" style="width:100%;height:600px"></iframe>' }));
    await page.goto('/outside');
    const inside = page.frameLocator('iframe');
    await inside.getByRole('button', { name: /Quick exit/i }).click();
    await expect(inside.getByRole('heading', { name: 'Science notes' })).toBeVisible();
    await inside.getByRole('button', { name: 'Reload' }).click();
    await expect(inside.getByRole('link', { name: /Check a chat/ })).toBeVisible();
  });
});

test('the tools fit every width and pass the accessibility check, in both languages', async ({ page }) => {
  test.setTimeout(120_000);
  for (const lang of ['en', 'ne']) {
    await page.goto('/#how');
    await page.getByRole('button', { name: lang === 'en' ? /English/ : /नेपाली/ }).first().click();
    for (const id of ['home', 'ask', 'more', 'profile', 'coach', 'plans', 'connect']) {
      await open(page, id);
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${id} ${lang} ${v.id} ${v.nodes[0].html}`)).toEqual([]);
      for (const width of [320, 390, 768, 1024, 1366, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${id} ${lang} ${width}`).toBeLessThanOrEqual(0);
      }
    }
  }
});
