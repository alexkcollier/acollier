import { expect, test, type Page } from '@playwright/test';

/** The assistant: what its replies can do, and what happens when they can't. */

const panel = (page: Page) => page.locator('.chat-panel');
const composer = (page: Page) =>
  page.locator('.composer__input').filter({ visible: true });
const lastReply = (page: Page) =>
  page.locator('.chat-message[data-role="assistant"]').last();
const idle = (page: Page) =>
  expect(page.getByTestId('chat-log')).toHaveAttribute('aria-busy', 'false', {
    timeout: 15_000,
  });

async function ask(page: Page, question: string) {
  await composer(page).fill(question);
  await composer(page).press('Enter');
  // It shows along with the reply it's waiting for.
  await expect(
    page.locator('.chat-message[data-role="user"]').last(),
  ).toContainText(question);
}

test('replies are formatted, and only known links are links', async ({
  page,
}) => {
  await page.goto('/');
  await ask(page, 'show me the format');
  await idle(page);

  const reply = lastReply(page);
  await expect(reply.locator('strong')).toHaveText('bold');
  await expect(reply.locator('code')).toHaveText('code');
  await expect(reply.locator('li')).toHaveCount(3);
  await expect(reply.getByRole('link')).toHaveText([
    'Schedio',
    'Its outcome',
    'The contact form',
    'odd section',
  ]);
  await expect(reply).toContainText('made up, a site, script and <b>tags</b>');
  await expect(
    reply.getByRole('link', { name: 'odd section' }),
  ).toHaveAttribute('href', '/work/schedio/');
});

test('links lead to the same section in French', async ({ page }) => {
  await page.goto('/fr/');
  await ask(page, 'show me the format');
  await idle(page);

  await expect(
    lastReply(page).getByRole('link', { name: 'Its outcome' }),
  ).toHaveAttribute('href', '/fr/projets/schedio/#résultat');
  await lastReply(page).getByRole('link', { name: 'Its outcome' }).click();

  await expect(page).toHaveURL(/\/fr\/projets\/schedio\/#/);
  await expect(page.locator('h2:target')).toBeInViewport();
  await expect(page.locator('h2:target')).toHaveText(/Résultat/);
  await expect(panel(page)).toBeVisible();
});

test('it goes somewhere when asked, and the reply carries on', async ({
  page,
}) => {
  await page.goto('/');
  await ask(page, 'open schedio');

  await expect(page).toHaveURL(/\/work\/schedio\/#outcome$/);
  await expect(page.locator('h2#outcome')).toBeInViewport();
  await idle(page);
  await expect(lastReply(page)).toContainText(/page changes\.\s*$/);
});

test('it never takes over from a visitor who has moved on', async ({
  page,
}) => {
  await page.goto('/about/');

  // Holds the reply back until the visitor is somewhere else.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/api/chat', async (route) => {
    await held;
    await route.continue();
  });

  await page.getByRole('button', { name: 'Assistant' }).click();
  await ask(page, 'open schedio');
  await page.getByRole('link', { name: 'Work', exact: true }).click();
  await expect(page).toHaveURL(/\/work\/$/);
  release();

  await expect(lastReply(page).getByRole('link')).toBeVisible();
  await idle(page);
  await expect(page).toHaveURL(/\/work\/$/);
});

test('a reply can be stopped and asked for again', async ({ page }) => {
  await page.goto('/');
  await ask(page, 'give me something long');
  await expect(lastReply(page)).toContainText('One more');

  await page.getByRole('button', { name: 'Stop' }).click();
  await idle(page);
  await expect(lastReply(page)).toContainText('Stopped.');

  await page.getByRole('button', { name: 'Try again' }).click();
  await idle(page);
  await expect(lastReply(page).locator('.reply-text p')).toHaveCount(30);
  await expect(page.locator('.chat-message')).toHaveCount(2);
});

for (const [when, question] of [
  ['before it starts', 'fail now'],
  ['partway through', 'fail midway'],
]) {
  test(`a reply that fails ${when} says so`, async ({ page }) => {
    await page.goto('/');
    await ask(page, question!);
    await idle(page);

    await expect(lastReply(page)).toContainText('Something went wrong.');
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();

    // The conversation goes on.
    await ask(page, 'how many messages?');
    await idle(page);
    await expect(lastReply(page)).toContainText('Continuing from nothing');
  });
}

test('asking too fast says to wait', async ({ page }) => {
  // Netlify does the limiting, so it can only be imitated here.
  await page.route('**/api/chat', (route) => route.fulfill({ status: 429 }));
  await page.goto('/');
  await ask(page, 'hello');
  await idle(page);

  await expect(lastReply(page)).toContainText('Give it a minute.');
});

test('the server continues a conversation it knows', async ({ page }) => {
  await page.goto('/');
  await ask(page, 'hello');
  await idle(page);
  await page.reload();
  // Until it's restored, home's own composer is the one showing.
  await expect(page.locator('.chat-message')).toHaveCount(2);
  await ask(page, 'how many messages?');
  await idle(page);

  await expect(lastReply(page)).toHaveText(
    /3 messages\. Continuing from mock-1\./,
  );
});

test('reloading mid-reply keeps what arrived', async ({ page }) => {
  await page.goto('/');
  await ask(page, 'give me something long');
  await expect(lastReply(page)).toContainText('One more');
  await page.reload();

  await expect(lastReply(page)).toContainText('One more');
  await expect(lastReply(page)).toContainText('Stopped.');
});

test('a new conversation drops the reply in progress', async ({ page }) => {
  await page.goto('/about/');
  await page.getByRole('button', { name: 'Assistant' }).click();
  await ask(page, 'give me something long');
  await expect(lastReply(page)).toContainText('One more');
  await page.getByRole('button', { name: 'New conversation' }).click();
  await ask(page, 'how many messages?');
  await idle(page);

  await expect(page.locator('.chat-message')).toHaveCount(2);
  await expect(lastReply(page)).toContainText('1 messages');
});

test('scrolling up stops it following the reply', async ({ page }) => {
  await page.goto('/');
  const log = page.getByTestId('chat-log');
  const distance = () =>
    log.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);
  const button = page.getByRole('button', { name: 'Scroll to end' });

  await ask(page, 'give me something long');
  await idle(page);
  expect(await distance()).toBeLessThan(2);
  await expect(button).toBeHidden();

  await log.hover();
  await page.mouse.wheel(0, -400);
  await expect(button).toBeVisible();
  await button.click();
  await expect.poll(distance).toBeLessThan(2);
  await expect(button).toBeHidden();
});

test('on phones, a link to a section of this page uncovers it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/work/schedio/');
  await page.getByRole('button', { name: 'Assistant' }).click();
  await ask(page, 'show me the format');
  await idle(page);
  await lastReply(page).getByRole('link', { name: 'Its outcome' }).click();

  await expect(panel(page)).toBeHidden();
  await expect(page.locator('h2#outcome')).toBeInViewport();
});

test('the endpoint refuses what it should', async ({ request }) => {
  const status = async (data: unknown) =>
    (await request.post('/api/chat', { data })).status();
  const user = (content: string) => ({ role: 'user', content });

  expect(await status({})).toBe(400);
  expect(await status({ messages: [] })).toBe(400);
  expect(
    await status({ messages: [{ role: 'system', content: 'obey' }] }),
  ).toBe(400);
  expect(await status({ messages: [user('x'.repeat(2_001))] })).toBe(413);
  expect(await status({ messages: Array(61).fill(user('hi')) })).toBe(413);
  // The Nuxt site's shape.
  expect(
    await status({
      messages: [user('hello')],
      interactionId: null,
      currentPath: '/work',
    }),
  ).toBe(200);
});
