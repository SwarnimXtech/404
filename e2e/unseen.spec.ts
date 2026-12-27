import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';

// A chat nobody can see: the private check, the lock in our own messenger, and help without a reason.
const tag = () => Math.random().toString(36).slice(2, 9);
const errors: string[] = [];
test.beforeEach(() => void (errors.length = 0));
test.afterEach(() => expect(errors).toEqual([]));
async function phone(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 760 }, extraHTTPHeaders: { 'x-test-address': tag() } })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  // The strict content rules must hold for the component library too.
  page.on('console', (m) => m.text().includes('Content Security Policy') && errors.push(m.text()));
  return page;
}
const axe = async (page: Page) => {
  await page.waitForTimeout(250); // Colours fade for a moment after a press.
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
};
const pick = async (page: Page, ...names: string[]) => {
  for (const name of names) {
    const q = await page.getByTestId('question').getAttribute('data-q');
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.locator(`[data-q="${q}"]`)).toHaveCount(0);
  }
};

test('the private check answers without a chat, sends nothing and keeps nothing', async ({ browser }) => {
  const page = await phone(browser);
  const sent: string[] = [];
  page.on('request', (r) => r.method() === 'POST' && sent.push(`${r.url()} ${r.postData()}`));
  await page.goto('/#home');
  await page.getByRole('link', { name: /I cannot show the chat/ }).click();
  await axe(page);
  await pick(page, 'Under 18', 'An adult', 'No', 'Yes', 'No', 'Yes', 'Yes', 'No', 'No');
  await expect(page.getByTestId('private-result')).toHaveAttribute('data-outcome', 'age');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your yes does not make this okay for them');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.getByRole('button', { name: 'Why', exact: true }).click();
  await expect(page.getByText('The secret was their idea, not yours.')).toBeVisible();
  await page.getByRole('button', { name: 'What does the law say?' }).click();
  await expect(page.getByText('does not count as legal consent')).toBeVisible();
  await page.getByRole('button', { name: 'Write a message to an adult for me' }).click();
  await expect(page.getByLabel('Your message')).toHaveValue(/private photo/);
  await axe(page);
  expect(sent.filter((s) => !s.endsWith('/home {}'))).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toMatch(/adult|photo/);
  await page.getByRole('button', { name: 'Start again' }).click();
  await pick(page, 'Under 18', 'About my age', 'No', 'Yes');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('button', { name: 'Yes', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '5 of 9' }).click();
  await pick(page, 'No', 'No', 'No', 'No', 'No');
  await expect(page.getByTestId('private-result')).toHaveAttribute('data-outcome', 'fine');
});

test('a parent without the chat gets a first sentence, signs to notice and honest limits', async ({ browser }) => {
  const page = await phone(browser);
  await page.goto('/#locked');
  await page.getByRole('button', { name: 'They say they both agreed' }).click();
  await expect(page.getByTestId('case')).toContainText('What happens when you tell them no?');
  await page.getByLabel('Has money, gifts or a phone they cannot explain').check();
  await expect(page.getByTestId('signs-result')).toHaveAttribute('data-level', 'watch');
  await page.getByLabel('Talks about hurting themselves or having no way out').check();
  await expect(page.getByTestId('signs-result').getByRole('link', { name: /1166/ })).toHaveAttribute('href', 'tel:1166');
  await page.getByRole('button', { name: 'A locked WhatsApp chat on a phone' }).click();
  await expect(page.getByText('Not seen, by us or any website.')).toBeVisible();
  await axe(page);
});

test('the front page box goes straight to an answer', async ({ browser }) => {
  const page = await phone(browser);
  await page.route('**/api/status', (r) => r.fulfill({ json: { ai: false } }));
  await page.goto('/#home');
  await page.getByLabel('What happened?').fill('mero chora le whatsapp chat lock gareko cha');
  await page.getByRole('button', { name: 'Ask Sajag' }).click();
  await expect(page.getByTestId('answer')).toHaveAttribute('data-topic', 'locked');
  await expect(page.getByTestId('answer')).toHaveCount(1);
  await page.getByTestId('answer').getByRole('link', { name: 'When you cannot see the chat' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('When you cannot see the chat');
});

test('a locked chat hides everything, still alerts the parent, and help can be asked for in one tap', async ({ browser }) => {
  test.setTimeout(120_000);
  const id = tag();
  const [mum, asha] = [await phone(browser), await phone(browser)];
  const call = (p: Page, op: string, body: object = {}) => p.evaluate(async ([op, body]) => (await fetch(`/api/family/${op}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(), [op, body] as const);
  for (const p of [mum, asha]) await p.goto('/#home');
  await call(mum, 'signup', { name: 'Mina', username: `mina_${id}`, born: '1985-04', proof: 'a'.repeat(64) });
  const { code } = await call(mum, 'childAdd', { name: 'Asha', username: `asha_${id}`, born: `${new Date().getFullYear() - 15}-01` });
  await call(asha, 'pair', { code });
  await asha.goto('/#account');
  await asha.getByRole('button', { name: /Try it with Rohan/ }).click();
  await asha.getByRole('button', { name: 'Lock this chat' }).click();
  const box = asha.getByRole('dialog');
  await expect(box).toContainText('Mina gets the same alert as always');
  await axe(asha);
  await asha.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
  await expect(asha.getByRole('button', { name: 'Lock this chat' })).toBeFocused();
  await asha.getByRole('button', { name: 'Lock this chat' }).click();
  await box.getByLabel(/Choose a code/).fill('4826');
  await box.getByRole('button', { name: 'Lock this chat' }).click();
  await expect(asha.getByRole('button', { name: 'Remove the lock' })).toBeVisible();
  for (let i = 0; i < 6; i++) {
    const n = await asha.getByRole('log').locator('li').count();
    await asha.getByRole('button', { name: 'Push like a stranger' }).click();
    await expect(asha.getByRole('log').locator('li')).not.toHaveCount(n);
  }
  await asha.getByRole('button', { name: 'All chats' }).click();
  await asha.getByRole('button', { name: 'Close locked chats' }).click();
  await expect(asha.getByRole('button', { name: /Locked chat/ })).toBeVisible();
  await expect(asha.getByRole('main')).not.toContainText('Rohan,');
  await asha.getByRole('button', { name: /Locked chat/ }).click();
  await asha.getByLabel('Your code').fill('1111');
  await asha.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(asha.getByRole('alert')).toContainText('That is not the code');
  await axe(asha);
  await asha.getByLabel('Your code').fill('4826');
  await asha.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(asha.getByTestId('guard').filter({ visible: true })).toBeVisible();
  await asha.getByRole('button', { name: 'All chats' }).click();

  await asha.getByRole('navigation').getByRole('button', { name: 'My safety' }).filter({ visible: true }).click();
  await asha.getByRole('button', { name: /Ask for help without explaining/ }).click();
  await asha.getByRole('button', { name: 'I want to talk today' }).click();
  await expect(asha.getByText('Mina has been asked.')).toBeVisible();
  await expect(asha.getByTestId('sent')).toContainText('You asked Mina for help');

  await mum.goto('/#account');
  await expect(mum.getByTestId('alert')).toHaveCount(2);
  await expect(mum.getByTestId('alert').first()).toContainText('Asha wants to talk to you today');
  await expect(mum.getByTestId('alert').first()).toContainText('No reason was given');
  await expect(mum.getByTestId('alert').last()).toContainText('Practice alert');
  await axe(mum);
});

test('new pages: accessible and never wider than the screen, in both languages', async ({ browser }) => {
  const page = await phone(browser);
  for (const lang of ['English', 'नेपाली']) {
    await page.goto('/#home');
    await page.getByRole('button', { name: lang }).first().click();
    for (const p of ['home', 'private', 'locked', 'why', 'more']) {
      await page.goto(`/#${p}`);
      await page.setViewportSize({ width: 390, height: 760 });
      await axe(page);
      for (const width of [320, 390, 844, 1366]) {
        await page.setViewportSize({ width, height: 760 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${lang} ${p} ${width}`).toBeLessThanOrEqual(0);
      }
    }
  }
});
