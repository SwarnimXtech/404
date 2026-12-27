import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { codeAt, stepOf } from '../src/family/totp';

// The three plans and the security add-on, against the real Worker and the real SQL.
const tag = () => Math.random().toString(36).slice(2, 9);
const errors: string[] = [];
test.beforeEach(() => void (errors.length = 0));
test.afterEach(() => expect(errors).toEqual([]));

async function phone(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext({ extraHTTPHeaders: { 'x-test-address': tag() } })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  return page;
}
async function signUp(page: Page, name: string, username: string) {
  await page.goto('/#account');
  await page.getByRole('button', { name: /Parent, or anyone/ }).click();
  await page.getByLabel('Your name').fill(name);
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password', { exact: true }).fill('three quiet yaks');
  await page.getByLabel('Month', { exact: true }).selectOption('04');
  await page.getByLabel('Year', { exact: true }).selectOption('1985');
  await page.getByRole('main').getByRole('button', { name: 'Open an account' }).last().click();
  await page.getByRole('button', { name: 'I have written it down' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Hello/ })).toBeVisible();
}
const tab = (page: Page, name: RegExp) => page.getByRole('navigation').getByRole('button', { name }).filter({ visible: true }).click();
const clean = async (page: Page) => {
  await page.waitForTimeout(350); // Colours are measured once panels and buttons have stopped fading.
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0].html.slice(0, 140)}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
};

test('plans: locked at first, then quiet hours, words, guardians, an alert looked after together, and the report', async ({ browser }) => {
  test.setTimeout(120_000);
  const id = tag();
  const [mum, asha, uncle] = [await phone(browser), await phone(browser), await phone(browser)];
  await signUp(mum, 'Mina', `mina_${id}`);
  await tab(mum, /Children/);
  await mum.getByRole('button', { name: 'Add a child' }).click();
  await mum.getByLabel('Child’s first name').fill('Asha');
  await mum.getByLabel('Username').fill(`asha_${id}`);
  await mum.getByLabel('Month', { exact: true }).selectOption('01');
  await mum.getByLabel('Year', { exact: true }).selectOption(String(new Date().getFullYear() - 15));
  await mum.getByRole('button', { name: 'Add and get a code' }).click();
  const code = await mum.getByTestId('code').innerText();
  await asha.goto('/#account');
  await asha.getByRole('button', { name: /Child under 18/ }).click();
  await expect(asha.getByText('weekly page of numbers')).toBeVisible();
  await asha.getByRole('textbox', { name: 'Code from your parent' }).fill(code);
  await asha.getByRole('button', { name: 'Connect this phone' }).click();
  await expect(asha.getByRole('heading', { level: 1, name: 'Chats' })).toBeVisible();

  // Free: the tile names the plan it needs, and one tap opens the real thing.
  await mum.goto('/#home');
  await mum.goto('/#plans');
  await expect(mum.locator('[data-plan=free]')).toContainText('Your plan');
  await expect(mum.locator('[data-plan=family] [data-testid=price]')).toContainText('699');
  await mum.getByRole('button', { name: 'Yearly' }).click();
  await expect(mum.locator('[data-plan=premium] [data-testid=price]')).toContainText('2,990');
  await clean(mum);
  await mum.goto('/#account');
  await tab(mum, /Children/);
  await clean(mum);
  const tile = (name: string) => mum.locator(`[data-tile=${name}]`);
  const sheet = mum.getByRole('dialog');
  await tile('quiet').click();
  await sheet.getByRole('button', { name: 'Try Premium now' }).click();
  const quiet = mum.getByTestId('quiet');
  await quiet.getByRole('checkbox').click();
  await expect(quiet.getByRole('checkbox')).toBeChecked();
  // Around the present moment, whatever time the test runs.
  const hour = new Date().getHours();
  await quiet.getByLabel('From').selectOption(String((hour + 23) % 24));
  await expect(quiet.getByLabel('From')).toBeEnabled();
  await quiet.getByLabel('Until').selectOption(String((hour + 3) % 24));
  await expect(quiet.getByLabel('Until')).toBeEnabled();
  await clean(mum);
  await asha.reload();
  await expect(asha.getByTestId('quiet-now')).toBeVisible();
  await clean(asha);
  await quiet.getByRole('checkbox').click();
  await expect(quiet.getByRole('checkbox')).not.toBeChecked();
  await mum.keyboard.press('Escape');

  await tile('words').click();
  await mum.getByLabel('Add a word').fill('Baneshwor');
  await sheet.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(mum.getByTestId('words').getByText('Baneshwor')).toBeVisible();
  await mum.keyboard.press('Escape');

  await tile('guardians').click();
  await sheet.getByRole('button', { name: 'Try Family now' }).click();
  await sheet.getByRole('button', { name: 'Make a code' }).click();
  const join = await mum.getByTestId('guardians').getByTestId('code').innerText();
  await clean(mum);
  await signUp(uncle, 'Hari', `hari_${id}`);
  await tab(uncle, /Settings/);
  await uncle.getByText('Other adults').click();
  await uncle.locator('#help-code').fill(join);
  await uncle.getByRole('button', { name: 'Join' }).click();
  await expect(uncle.getByText(/Asha/).first()).toBeVisible();
  await clean(uncle);

  // The child practises with Rohan. Both guardians hear, one takes it, everyone sees that.
  await asha.getByRole('button', { name: /Try it with Rohan/ }).click();
  const push = asha.getByRole('button', { name: 'Push like a stranger' });
  for (let i = 0; i < 6; i++) { await push.click(); await expect(push).toBeEnabled(); await asha.waitForTimeout(150); }
  await expect(asha.getByTestId('path').first()).toBeAttached();
  await uncle.reload();
  await uncle.getByRole('button', { name: 'I will handle it' }).first().click();
  await expect(uncle.getByTestId('care').first()).toContainText('Hari');
  await uncle.getByTestId('care').first().getByRole('textbox').fill('Calling her tonight');
  await uncle.getByTestId('care').first().getByRole('button', { name: 'Add' }).click();
  await clean(uncle);
  await mum.reload();
  await tab(mum, /Home/);
  await expect(mum.getByTestId('care').first()).toContainText('Calling her tonight');
  await expect(mum.getByTestId('today')).toContainText('Any suspicious chats today?');
  await mum.getByTestId('bell').click();
  await expect(mum.locator('[data-kind=case]')).toBeVisible();
  await clean(mum);
  await mum.keyboard.press('Escape');
  await tab(mum, /Children/);
  await tile('week').click();
  await expect(mum.getByRole('heading', { level: 1, name: /Asha.s week/ })).toBeVisible();
  await expect(mum.getByTestId('month')).toBeVisible();
  await clean(mum);

  await asha.reload();
  await tab(asha, /My safety/);
  await expect(asha.getByText(/Hari/).first()).toBeVisible();
  await expect(asha.getByText('Calling her tonight')).toHaveCount(0);
  await expect(asha.getByText(/Baneshwor/)).toBeVisible();
  await clean(asha);
  await asha.getByRole('button', { name: 'What your parent sees each week' }).click();
  await expect(asha.getByTestId('week')).toBeVisible();
});

test('security add-on: six digits at the next sign-in, a list of devices, and one signed out from afar', async ({ browser }) => {
  test.setTimeout(120_000);
  const id = tag();
  const [mum, other] = [await phone(browser), await phone(browser)];
  await signUp(mum, 'Mina', `mina_${id}`);
  await tab(mum, /Settings/);
  await mum.getByRole('button', { name: /^Add security/ }).click();
  await mum.getByRole('button', { name: 'Set it up' }).click();
  const secret = (await mum.getByTestId('secret').innerText()).replace(/\s/g, '');
  await mum.getByTestId('digits').fill(await codeAt(secret, stepOf(Date.now()) - 1));
  await clean(mum);
  await mum.getByRole('button', { name: 'Turn on' }).click();
  await expect(mum.getByText('Two-step sign-in is on.')).toBeVisible();

  await other.goto('/#account');
  await other.getByRole('button', { name: /Parent, or anyone/ }).click();
  await other.getByRole('button', { name: 'Sign in' }).last().click();
  await other.getByLabel('Username').fill(`mina_${id}`);
  await other.getByLabel('Password', { exact: true }).fill('three quiet yaks');
  const enter = other.locator('form').getByRole('button', { name: 'Sign in' });
  await enter.last().click();
  await expect(other.getByTestId('digits')).toBeVisible({ timeout: 15_000 });
  await clean(other);
  await other.getByTestId('digits').fill('000000');
  await enter.last().click();
  await expect(other.getByRole('alert')).toBeVisible({ timeout: 15_000 });
  await other.getByTestId('digits').fill(await codeAt(secret, stepOf(Date.now())));
  await enter.last().click();
  await expect(other.getByRole('heading', { level: 1, name: /^Hello/ })).toBeVisible({ timeout: 15_000 });

  await mum.reload();
  await tab(mum, /Settings/);
  await expect(mum.getByTestId('devices').locator('li')).toHaveCount(2);
  await mum.getByTestId('devices').getByRole('button', { name: /^Sign out/ }).click();
  await expect(mum.getByTestId('devices').locator('li')).toHaveCount(1);
  await clean(mum);
  await other.reload();
  await expect(other.getByRole('heading', { level: 1, name: /^Hello/ })).toHaveCount(0);
});

test('a copy without a server: two tabs stay in step, and erasing starts again from nothing', async ({ browser }) => {
  const one = await phone(browser);
  await one.context().route('**/api/**', (r) => r.abort());
  await one.addInitScript(() => localStorage.setItem('sajag-family', '{"data":[],"token":null}'));
  await signUp(one, 'Mina', 'mina');
  const two = await one.context().newPage();
  await two.goto('/#account');
  await expect(two.getByRole('heading', { level: 1, name: 'Hello, Mina' })).toBeVisible();
  await tab(two, /Children/);
  await tab(one, /Children/);
  await one.getByRole('button', { name: 'Add a child' }).click();
  await one.getByLabel('Child’s first name').fill('Asha');
  await one.getByLabel('Username').fill('asha');
  await one.getByLabel('Month', { exact: true }).selectOption('01');
  await one.getByLabel('Year', { exact: true }).selectOption(String(new Date().getFullYear() - 15));
  await one.getByRole('button', { name: 'Add and get a code' }).click();
  await expect(two.getByTestId('child')).toContainText('Asha', { timeout: 3000 });

  await tab(one, /Settings/);
  await clean(one);
  await one.getByRole('button', { name: 'Erase everything and start again' }).click();
  await one.getByRole('button', { name: 'Erase everything', exact: true }).click();
  await expect(one.getByRole('heading', { name: 'Which portal?' })).toBeVisible();
  await expect(two.getByRole('heading', { name: 'Which portal?' })).toBeVisible({ timeout: 15_000 });
  await one.reload();
  await expect(one.getByRole('heading', { name: 'Which portal?' })).toBeVisible();
  expect(await one.evaluate(() => localStorage.getItem('sajag-v2'))).not.toContain('Mina');
});
