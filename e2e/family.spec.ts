import AxeBuilder from '@axe-core/playwright';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Browser, type Page } from '@playwright/test';

// These run against the real Worker, the real SQL and real cookies, one browser context per phone.
const tag = () => Math.random().toString(36).slice(2, 9);
const PASS = 'three quiet yaks';
const errors: string[] = [];
test.beforeEach(() => void (errors.length = 0));
test.afterEach(() => expect(errors).toEqual([]));

async function phone(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext({ extraHTTPHeaders: { 'x-test-address': tag() } })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  return page;
}
async function signUp(page: Page, name: string, username: string, year = '1985') {
  await page.goto('/#account');
  await page.getByRole('button', { name: /Parent, or anyone/ }).click();
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill(PASS);
  await page.getByLabel('Month', { exact: true }).selectOption('04');
  await page.getByLabel('Year', { exact: true }).selectOption(year);
  await page.getByRole('main').getByRole('button', { name: 'Open an account' }).last().click();
}
async function opened(page: Page) {
  const code = await page.getByTestId('recovery').innerText();
  await page.getByRole('button', { name: 'I have written it down' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Hello/ })).toBeVisible();
  return code;
}
const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name: new RegExp(name) }).filter({ visible: true }).click();
const write = async (page: Page, text: string) => {
  await page.getByRole('textbox', { name: 'Message' }).fill(text);
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  if (await page.getByRole('button', { name: 'Send anyway' }).isVisible()) await page.getByRole('button', { name: 'Send anyway' }).click();
  await expect(page.getByRole('log')).toContainText(text);
};

test('a family: parent signs up, connects a phone, approves a contact and gets the alert', async ({ browser }) => {
  test.setTimeout(120_000);
  const id = tag();
  const [mum, asha, rohan] = [await phone(browser), await phone(browser), await phone(browser)];
  await signUp(mum, 'Mina', `mina_${id}`);
  const recovery = await opened(mum);

  await mum.getByRole('button', { name: 'Add a child' }).click();
  await mum.getByRole('button', { name: 'Add a child' }).click();
  await mum.getByLabel('Child’s first name').fill('Asha');
  await mum.getByLabel('Username').fill(`asha_${id}`);
  await mum.getByLabel('Month', { exact: true }).selectOption('01');
  await mum.getByLabel('Year', { exact: true }).selectOption(String(new Date().getFullYear() - 15));
  await mum.getByRole('button', { name: 'Add and get a code' }).click();
  const code = await mum.getByTestId('code').innerText();

  await asha.goto('/#account');
  await asha.getByRole('button', { name: /Child under 18/ }).click();
  await expect(asha.getByText('Your parent gets an alert if a chat in this app turns worrying.')).toBeVisible();
  await asha.getByRole('textbox', { name: 'Code from your parent' }).fill(code.toLowerCase());
  await asha.getByRole('button', { name: 'Connect this phone' }).click();
  await expect(asha.getByRole('heading', { level: 1, name: 'Chats' })).toBeVisible();
  await tab(asha, 'My safety');
  await expect(asha.getByRole('heading', { name: 'What Mina can see' })).toBeVisible();

  await signUp(rohan, 'Rohan', `rohan_${id}`, '1999');
  await opened(rohan);
  await tab(rohan, 'Messages');
  await rohan.getByLabel('Add by username').fill(`asha_${id}`);
  await rohan.getByRole('button', { name: 'Send request' }).click();
  await expect(rohan.getByText('Waiting for an answer')).toBeVisible();

  await tab(asha, 'Chats');
  await asha.getByRole('button', { name: 'Accept' }).click();
  await expect(asha.getByText('Waiting for your parent')).toBeVisible();
  await tab(mum, 'Children');
  await expect(mum.getByTestId('ask')).toContainText('says it belongs to someone 18 or over');
  await mum.getByRole('button', { name: 'Allow', exact: true }).click();

  await rohan.getByRole('button', { name: /Asha/ }).click({ timeout: 15_000 });
  await write(rohan, 'timi aru vanda dherai mature chau');
  await write(rohan, 'hamro kura kasailai nabhana hai');
  await write(rohan, 'euta private photo pathau na');

  await asha.getByRole('button', { name: /^(?!Try).*Rohan/ }).click();
  await expect(asha.getByTestId('guard').filter({ visible: true })).toHaveAttribute('data-risk', 'strong');
  await expect(asha.getByText('Mina has been sent an alert.').filter({ visible: true })).toBeVisible();
  await tab(mum, 'Home');
  const alert = mum.getByTestId('alert');
  await expect(alert).toContainText('A chat on Asha’s phone shows a strong pattern');
  await alert.locator('summary').click();
  await expect(alert.getByText('Asks for private photos')).toBeVisible();
  await expect(mum.getByRole('main')).not.toContainText('euta private photo');
  await alert.getByRole('button', { name: 'I have read this' }).click();
  await asha.goto('/#account');
  await asha.reload();
  await tab(asha, 'My safety');
  await expect(asha.getByTestId('sent')).toContainText('Mina has read it');
  // Signed-in pages pass the accessibility check too.
  for (const p of [mum, asha]) expect((await new AxeBuilder({ page: p }).analyze()).violations.map((v) => v.id)).toEqual([]);

  // The session survives a reload, and nothing readable is kept in the page.
  await mum.reload();
  await expect(mum.getByRole('heading', { level: 1, name: 'Hello, Mina' })).toBeVisible();
  expect(await mum.evaluate(() => document.cookie + JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))).not.toMatch(/__Host|Mina|yaks/);

  // Forgotten password: the code works, and the old device is signed out.
  const other = await phone(browser);
  await other.goto('/#account');
  await other.getByRole('button', { name: /Parent, or anyone/ }).click();
  await other.getByRole('button', { name: 'Forgot password' }).click();
  await other.getByLabel('Username').fill(`mina_${id}`);
  await other.getByLabel('Recovery code').fill(recovery);
  await other.getByLabel('New password', { exact: true }).fill('seven slow buses');
  await other.getByRole('button', { name: 'Set new password' }).click();
  await opened(other);
  await expect(mum.getByRole('heading', { name: 'Which portal?' })).toBeVisible({ timeout: 10_000 });
});

test('someone under 18 is told to ask a parent, and weak passwords are refused', async ({ browser }) => {
  const page = await phone(browser);
  await signUp(page, 'Kid', `kid_${tag()}`, String(new Date().getFullYear() - 14));
  await expect(page.getByRole('alert')).toContainText('a parent or guardian opens the account');
  await page.getByLabel('Password', { exact: true }).fill('1111111111');
  await page.getByRole('main').getByRole('button', { name: 'Open an account' }).last().click();
  await expect(page.getByRole('alert')).toContainText('Choose a longer password');
});

test('attack: script in names and messages stays text', async ({ browser }) => {
  const id = tag();
  const [a, b] = [await phone(browser), await phone(browser)];
  const evil = '<img src=x onerror=window.owned=1>';
  await signUp(a, evil, `eve_${id}`);
  await opened(a);
  await signUp(b, 'Bina', `bina_${id}`);
  await opened(b);
  await a.goto('/#chat');
  await a.getByLabel('Add by username').fill(`bina_${id}`);
  await a.getByRole('button', { name: 'Send request' }).click();
  await expect(a.getByText('Waiting for an answer')).toBeVisible();
  await b.goto('/#chat');
  await expect(b.getByText(evil)).toBeVisible({ timeout: 10_000 });
  await b.getByRole('button', { name: 'Accept' }).click();
  await a.getByRole('button', { name: /Bina/ }).click({ timeout: 15_000 });
  await write(a, `<script>window.owned=1</script>${evil} javascript:alert(1)`);
  await b.getByRole('button', { name: /onerror/ }).first().click();
  await expect(b.getByRole('log')).toContainText('<script>');
  expect(await b.evaluate(() => [(window as { owned?: number }).owned, document.querySelectorAll('main img:not([src*="/logo-"]), main script').length])).toEqual([undefined, 0]);
});

test('attack: another website cannot use a signed-in session', async ({ browser }) => {
  const page = await phone(browser);
  await signUp(page, 'Mina', `csrf_${tag()}`);
  await opened(page);
  const seen = await page.context().cookies();
  expect(seen).toMatchObject([{ name: '__Host-ds', httpOnly: true, secure: true, sameSite: 'Strict' }]);
  const evil = createServer((_, r) => r.setHeader('content-type', 'text/html').end('<h1>evil</h1>')).listen(0, '127.0.0.1');
  await new Promise((r) => evil.on('listening', r));
  await page.goto(`http://127.0.0.1:${(evil.address() as AddressInfo).port}/`);
  const results = await page.evaluate(async () => {
    const url = 'http://localhost:8788/api/family/childAdd';
    const go = (type: string, mode: RequestMode) => fetch(url, { method: 'POST', mode, credentials: 'include', headers: { 'content-type': type }, body: '{}' }).then((r) => `${r.type} ${r.status}`, () => 'refused');
    return [await go('application/json', 'cors'), await go('text/plain', 'cors')];
  });
  expect(results).toEqual(['refused', 'refused']);
  await page.setContent('<iframe src="http://localhost:8788/#account"></iframe>');
  await page.waitForTimeout(800);
  expect(await page.frames()[1]?.locator('h1').count().catch(() => 0) ?? 0).toBe(0);
  evil.close();
});

test('attack: codes and usernames cannot be used twice at the same moment, and guessing is slowed', async ({ request }) => {
  const id = tag();
  const post = (op: string, data: unknown, cookie = '') => request.post(`/api/family/${op}`, { data, headers: { cookie, 'x-test-address': id } });
  const make = (n: string) => ({ name: 'M', username: n, born: '1985-04', proof: 'a'.repeat(64) });
  const same = await Promise.all(Array.from({ length: 5 }, () => post('signup', make(`race_${id}`))));
  expect(same.filter((r) => r.ok())).toHaveLength(1);
  const cookie = same.find((r) => r.ok())!.headers()['set-cookie'].split(';')[0];
  const { code } = (await (await post('childAdd', { name: 'A', username: `kid_${id}`, born: `${new Date().getFullYear() - 12}-01` }, cookie)).json()) as { code: string };
  const pairs = await Promise.all(Array.from({ length: 5 }, () => post('pair', { code })));
  expect(pairs.filter((r) => r.ok())).toHaveLength(1);
  const tries = [];
  for (let i = 0; i < 8; i++) tries.push((await post('login', { username: `race_${id}`, proof: 'b'.repeat(64) })).status());
  expect(tries).toEqual([401, 401, 401, 401, 401, 401, 429, 429]);
});

test('switching portals: a parent can hand over the phone, and a child cannot switch back alone', async ({ browser }) => {
  const id = tag();
  const page = await phone(browser);
  await signUp(page, 'Mina', `mina_${id}`);
  await opened(page);
  const to = (name: string) => page.getByRole('group', { name: 'Switch portal' }).getByRole('button', { name }).click();
  await tab(page, 'Children');
  await page.getByRole('button', { name: 'Add a child' }).click();
  await page.getByLabel('Child’s first name').fill('Asha');
  await page.getByLabel('Username').fill(`asha_${id}`);
  await page.getByLabel('Month', { exact: true }).selectOption('01');
  await page.getByLabel('Year', { exact: true }).selectOption(String(new Date().getFullYear() - 15));
  await page.getByRole('button', { name: 'Add and get a code' }).click();
  await expect(page.getByTestId('code')).toBeVisible();
  await to('Child');
  const enter = page.getByRole('button', { name: 'Open Asha’s portal' });
  await expect(enter).toBeDisabled();
  await page.getByTestId('gate').fill('4821');
  // Nothing of the signed-out site may show in between.
  await page.evaluate(() => {
    const w = window as unknown as { gaps: number };
    w.gaps = 0;
    new MutationObserver(() => { if (!document.querySelector('.app')) w.gaps++; }).observe(document.body, { childList: true, subtree: true });
  });
  const portal = page.getByTestId('portal');
  await enter.click();
  await expect(portal).toHaveAttribute('data-side', 'child');
  await expect(page.getByRole('heading', { level: 1, name: 'Chats' })).toBeVisible();
  await expect(page.locator('.sheet')).toHaveCount(0);
  await to('Parent');
  await page.getByTestId('gate').fill('1111');
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(portal).toHaveAttribute('data-side', 'child');
  await page.getByTestId('gate').fill('4821');
  await expect(portal).toHaveAttribute('data-side', 'parent');
  await expect(page.getByRole('heading', { level: 1, name: 'Hello, Mina' })).toBeVisible();
  // The second time there is nothing to choose. The password works too.
  await to('Child');
  await enter.click();
  await expect(portal).toHaveAttribute('data-side', 'child');
  await to('Parent');
  await page.getByRole('button', { name: 'Use the password instead' }).click();
  await expect(page.getByLabel('Username')).toHaveValue(`mina_${id}`);
  await page.getByLabel('Password', { exact: true }).fill('not the password');
  await page.getByRole('button', { name: 'Open the parent portal' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Password', { exact: true }).fill(PASS);
  await page.getByRole('button', { name: 'Open the parent portal' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Hello, Mina' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { gaps: number }).gaps)).toBe(0);
  // A visit to a tool page keeps the place in the portal, and nothing inside stretches the page.
  await tab(page, 'Settings');
  await expect(page.getByTestId('gate-settings')).toBeVisible();
  await page.evaluate(() => { location.hash = 'plans'; });
  await expect(page.getByRole('heading', { level: 1 }).filter({ visible: true })).not.toHaveText('Settings');
  await page.evaluate(() => { location.hash = 'account'; });
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await to('Child');
  await enter.click();
  for (const t of ['My safety', 'Tools', 'Help', 'Chats']) {
    await tab(page, t);
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), t).toBeLessThanOrEqual(0);
  }
});

const beat = async (page: Page) => {
  const tour = page.getByTestId('tour');
  await tour.getByRole('button', { name: /Start|Next|सुरु|अर्को/ }).click();
  await expect(tour).toHaveAttribute('data-busy', 'false', { timeout: 15_000 });
};

test('guided demo: warning, alert, next step, then own words', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/#demo');
  const guard = page.getByTestId('guard').filter({ visible: true });
  const side = (name: string) => page.getByRole('group', { name: 'Switch portal' }).getByRole('button', { name }).click();
  await beat(page);
  await beat(page);
  await side('Parent');
  await expect(page.getByTestId('alert')).toHaveCount(0);
  await beat(page);
  await expect(page.getByRole('heading', { name: 'This chat is locked' })).toBeVisible();
  await expect(page.getByRole('main')).not.toContainText('nabhana');
  await beat(page);
  await expect(guard).toHaveAttribute('data-risk', 'strong');
  await page.getByRole('button', { name: 'Say no for me' }).filter({ visible: true }).click();
  await expect(page.getByRole('textbox', { name: 'Message' })).toHaveValue(/photo/);
  await beat(page);
  await expect(page.getByTestId('alert')).toHaveCount(1);
  await beat(page);
  await expect(guard).toHaveAttribute('data-risk', 'urgent');
  await expect(page.getByRole('button', { name: 'Say no for me' })).toHaveCount(0);
  await beat(page);
  await expect(page.getByTestId('alert').first()).toContainText('Asha may need help now');
  await beat(page);
  await expect(page.getByRole('heading', { level: 1, name: /Asha.s week/ })).toBeVisible();
  await expect(page.getByTestId('week')).not.toContainText('Rohan');
  await beat(page);
  await page.getByLabel('Write as Rohan').fill('hello from me');
  await page.getByRole('button', { name: 'Send: Rohan' }).click();
  await expect(page.getByRole('log')).toContainText('hello from me');
  // A second thought before contact details go to someone new.
  await page.getByRole('textbox', { name: 'Message' }).fill('mero number 9841234567');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByText('Do you know this person in real life?')).toBeVisible();
  await page.getByRole('button', { name: 'Change it' }).click();
  await expect(page.getByRole('log')).not.toContainText('9841234567');
  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(page.getByText('This is Asha, 15.')).toBeVisible();
});

test('the demo fits every width and passes the accessibility check at each step, in both languages', async ({ page }) => {
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const lang of ['en', 'ne']) {
    await page.goto('/#home');
    await page.getByRole('button', { name: lang === 'en' ? /English/ : /नेपाली/ }).first().click();
    await page.goto('/#demo');
    for (let i = 0; i < 10; i++) {
      if (i) await beat(page);
      await expect(page.getByTestId('tour')).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${i} ${lang} ${v.id} ${v.nodes[0].html}`)).toEqual([]);
      const before = page.viewportSize()!;
      for (const [width, height] of [[320, 640], [390, 800], [768, 1024], [1024, 700], [1366, 768], [1920, 1080]]) {
        await page.setViewportSize({ width, height });
        await expect.poll(() => page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]), { message: `${i} ${lang} ${width}` }).toEqual([0, 0]);
        await expect(page.getByTestId('tour').getByRole(i < 9 ? 'button' : 'textbox').first()).toBeInViewport({ ratio: 1 });
      }
      await page.setViewportSize(before);
    }
  }
});

test('new pages fit every width and pass the accessibility check, in both languages', async ({ page }) => {
  test.setTimeout(120_000);
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  for (const lang of ['en', 'ne']) {
    await page.goto('/#how');
    await page.getByRole('button', { name: lang === 'en' ? /English/ : /नेपाली/ }).first().click();
    for (const id of ['how', 'account', 'connect', 'accuracy', 'plans', 'api']) {
      await page.goto(`/#${id}`);
      await expect(page.locator(`main[data-page="${id}"] h1`).filter({ visible: true })).toBeVisible();
      await page.waitForTimeout(600);
      if (id === 'account') await page.locator('main button.card').first().click();
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${id} ${lang} ${v.id} ${v.nodes[0].html}`)).toEqual([]);
      for (const width of [320, 390, 768, 1024, 1366, 1920]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${id} ${lang} ${width}`).toBeLessThanOrEqual(0);
      }
    }
  }
});

test('the checker shows the pattern and advice for the age', async ({ page }) => {
  await page.goto('/#check');
  await page.getByLabel('Paste the messages or a link').fill('Rohan: timi aru vanda mature chau\nRohan: hamro kura kasailai nabhana hai\nRohan: euta private photo pathau na\nMe: hudaina\nRohan: maya garthyau bhane pathauthyau');
  await page.getByRole('button', { name: 'Check it' }).click();
  await page.getByText('Show everything we found').click();
  const panel = page.getByTestId('pattern');
  await expect(panel).toHaveAttribute('data-risk', 'strong');
  for (const b of ['after_no', 'steps', 'photos', 'pressure']) await expect(panel.locator(`[data-behaviour=${b}]`)).toBeVisible();
  await page.getByText('Under 13', { exact: true }).click();
  await expect(page.getByText('You will not be in trouble.')).toBeVisible();
});
