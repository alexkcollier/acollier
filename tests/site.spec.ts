import { expect, test, type Page } from '@playwright/test';

/**
 * The site in a browser. Runs against the build, with canned chat replies from
 * `functions/utils/llm/mock.mts`: `pnpm build && pnpm test`.
 */

const log = (page: Page) => page.getByTestId('chat-log');
const messages = (page: Page) => page.locator('.chat-message');
const lastReply = (page: Page) =>
  log(page).locator('[data-role="assistant"]').last();

async function ask(page: Page, question: string) {
  const input = page.getByRole('textbox', { name: 'Ask about my work' });

  await input.fill(question);
  // Scoped to the composer: the contact form has a Send button too.
  await page
    .locator('.composer')
    .filter({ has: input })
    .getByRole('button', { name: 'Send' })
    .click();
}

/** Tags the chat's DOM node so we can tell whether it survived a navigation. */
async function markChat(page: Page) {
  await page
    .locator('.chat-panel')
    .evaluate(
      (el) => ((el as HTMLElement & { marked?: boolean }).marked = true),
    );
}

async function chatIsSameNode(page: Page) {
  return page
    .locator('.chat-panel')
    .evaluate(
      (el) => (el as HTMLElement & { marked?: boolean }).marked === true,
    );
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('a reply keeps streaming through navigation, back and forward', async ({
  page,
}) => {
  await page.goto('/');
  await markChat(page);
  await ask(page, 'give me something long');

  // Navigate away as soon as the reply starts, mid-stream.
  await expect(lastReply(page)).toContainText('One more paragraph');
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/\/about\/$/);

  await expect(lastReply(page).locator('p')).toHaveCount(30, {
    timeout: 10_000,
  });
  expect(await chatIsSameNode(page)).toBe(true);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(messages(page)).toHaveCount(2);
  expect(await chatIsSameNode(page)).toBe(true);

  await page.goForward();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(messages(page)).toHaveCount(2);
  expect(await chatIsSameNode(page)).toBe(true);
});

test('page and agent share context', async ({ page }) => {
  await page.goto('/work/schedio/');
  await page.getByRole('button', { name: 'Assistant' }).click();
  // Sections count as "in view" in the top 20% of the viewport, like the TOC.
  await page
    .locator('h2#documentation')
    .evaluate((el) => el.scrollIntoView({ block: 'start' }));

  await ask(page, 'where am I?');
  await expect(lastReply(page)).toHaveText(
    /Schedio.*work:schedio.*section "Documentation"/,
  );
});

test('the conversation survives a reload', async ({ page }) => {
  await page.goto('/');
  await ask(page, 'where am I?');
  await expect(lastReply(page)).toHaveText(/page:home/);

  await page.reload();
  await expect(messages(page)).toHaveCount(2);
});

test('the navbar button opens and closes the chat', async ({ page }) => {
  await page.goto('/about/');
  const input = page.getByRole('textbox', { name: 'Ask about my work' });
  const toggle = page.getByRole('button', { name: 'Assistant' });
  await expect(input).toBeHidden();

  await toggle.click();
  await expect(input).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await ask(page, 'where am I?');
  await expect(lastReply(page)).toHaveText(/About/i);

  await toggle.click();
  await expect(input).toBeHidden();
  await toggle.click();
  await expect(messages(page)).toHaveCount(2);
});

test('on home the conversation covers the page, then moves to the panel', async ({
  page,
}) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Assistant' });
  const heading = page.getByRole('heading', { level: 1 });
  const panel = page.locator('.chat-panel');
  await expect(toggle).toHaveCount(0);

  await ask(page, 'where am I?');
  await expect(heading).toBeHidden();
  await expect(toggle).toHaveCount(0);
  const reply = page.getByRole('textbox', { name: 'Ask about my work' });
  await expect(reply).toBeFocused();
  await expect(reply).toHaveAttribute('placeholder', 'Reply');
  await expect(panel).toHaveCSS('width', '768px');

  await page.getByRole('link', { name: 'About', exact: true }).click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toHaveCSS('width', '352px');
  await expect(messages(page)).toHaveCount(2);

  await page.getByRole('link', { name: 'Home' }).click();
  await expect(panel).toHaveCSS('width', '768px');
  // The button's copy animates out, then leaves nothing behind.
  await expect(page.locator('[data-slot="chat"]')).toBeEmpty();
  await page.getByRole('button', { name: 'New conversation' }).click();
  await expect(heading).toBeVisible();
  await expect(panel).toBeHidden();
  await expect(page.locator('.home .composer__input')).toBeFocused();
});

test('a new conversation in the panel keeps it open', async ({ page }) => {
  await page.goto('/about/');
  await page.getByRole('button', { name: 'Assistant' }).click();
  await ask(page, 'where am I?');
  await expect(lastReply(page)).toHaveText(/About/i);

  await page.getByRole('button', { name: 'New conversation' }).click();
  await expect(messages(page)).toHaveCount(0);
  await expect(
    page.getByRole('textbox', { name: 'Ask about my work' }),
  ).toBeFocused();
  await expect(
    page.getByRole('button', { name: 'New conversation' }),
  ).toHaveCount(0);
});

test('asking about a project opens the chat with the question', async ({
  page,
}) => {
  await page.goto('/work/schedio/');
  const button = page.getByRole('button', { name: 'Ask about this project' });
  const input = page.getByRole('textbox', { name: 'Ask about my work' });

  // It hydrates once it scrolls into view; a click before that does nothing.
  await button.scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island[ssr]', { has: button })).toHaveCount(
    0,
  );
  await button.click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(/Schedio/);
});

test('an empty chat offers questions about the page', async ({ page }) => {
  const panel = page.locator('.chat-panel');

  await page.goto('/work/schedio/');
  await page.getByRole('button', { name: 'Assistant' }).click();
  await expect(panel.getByRole('heading')).toHaveText('Ask about this project');
  await expect(panel.getByRole('button', { name: /Storybook/ })).toBeVisible();

  // It follows the visitor to the next page.
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await panel.getByRole('button', { name: /Keatext/ }).click();
  await expect(messages(page)).toHaveCount(2);
  await expect(panel.locator('.chat-intro')).toHaveCount(0);
});

test('home shows one product piece at a time', async ({ page }) => {
  await page.goto('/');
  const shown = page.locator('.home .work-piece').filter({ visible: true });

  await expect(shown).toHaveAttribute('data-work', 'focus-recommendations');

  for (const name of ['Agentic Analysis Report', 'Customizable Dashboard']) {
    await page.locator('.home').getByRole('link', { name }).hover();
    await expect(shown).toHaveCount(1);
    await expect(shown).toHaveAttribute(
      'data-work',
      name.toLowerCase().replaceAll(' ', '-'),
    );
  }
});

test('on phones the chat covers the page until you go somewhere', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/about/');
  await page.getByRole('button', { name: 'Assistant' }).click();
  await ask(page, 'where am I?');
  await expect(lastReply(page)).toBeVisible();

  await page.getByRole('link', { name: 'Work', exact: true }).click();
  await expect(page).toHaveURL(/\/work\/$/);
  await expect(log(page)).toBeHidden();
});

test('settings switch the theme and the language', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/about/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('link', { name: 'Français' }).click();
  await expect(page).toHaveURL(/\/fr\/a-propos\/$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('case studies render in full', async ({ page }) => {
    await page.goto('/work/schedio/');

    await expect(page.locator('h1')).toHaveText(/Schedio/);
    await expect(page.locator('h2#outcome')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Français' })).toBeVisible();
  });
});
