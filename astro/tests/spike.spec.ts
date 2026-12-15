import { expect, test, type Page } from '@playwright/test';

/**
 * Framework spike (docs/redesign/PLAN.md, workstream 0). Each test is one
 * pass criterion. Runs against the built site: `pnpm build && pnpm test`.
 */

const log = (page: Page) => page.getByTestId('chat-log');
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
    .evaluate((el) => ((el as HTMLElement & { spike?: boolean }).spike = true));
}

async function chatIsSameNode(page: Page) {
  return page
    .locator('.chat-panel')
    .evaluate((el) => (el as HTMLElement & { spike?: boolean }).spike === true);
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
  await ask(page, 'what can you show me?');

  // Navigate away as soon as the reply starts, mid-stream.
  await expect(lastReply(page)).not.toHaveText('');
  const partial = await lastReply(page).textContent();
  await page.getByRole('link', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/\/about\/$/);

  await expect(lastReply(page)).toHaveText(/I will open it\.$/, {
    timeout: 10_000,
  });
  expect((await lastReply(page).textContent())!.startsWith(partial!)).toBe(
    true,
  );
  expect(await chatIsSameNode(page)).toBe(true);

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(log(page).locator('li')).toHaveCount(2);
  expect(await chatIsSameNode(page)).toBe(true);

  await page.goForward();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(log(page).locator('li')).toHaveCount(2);
  expect(await chatIsSameNode(page)).toBe(true);
});

test('the agent can navigate and point at a section', async ({ page }) => {
  await page.goto('/');
  await ask(page, 'show me the schedio outcome');

  await expect(page).toHaveURL(/\/work\/schedio\/#outcome$/);
  await expect(page.locator('h2#outcome')).toHaveAttribute(
    'data-agent-focus',
    'true',
  );
  await expect(page.locator('h2#outcome')).toBeInViewport();
  // The same reply carries on after the page it triggered has loaded.
  await expect(lastReply(page)).toHaveText(/keeps streaming/, {
    timeout: 10_000,
  });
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
    /Schedio.*case study.*"Documentation"/,
  );
});

test('the conversation survives a reload', async ({ page }) => {
  await page.goto('/');
  await ask(page, 'where am I?');
  await expect(lastReply(page)).toHaveText(/home/);

  await page.reload();
  await expect(log(page).locator('li')).toHaveCount(2);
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
  await expect(log(page).locator('li')).toHaveCount(2);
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
  await expect(log(page).locator('li')).toHaveCount(2);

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
  await expect(log(page).locator('li')).toHaveCount(0);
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
  await page.getByRole('menuitemradio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('menuitem', { name: 'Français' }).click();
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
