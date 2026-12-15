import { expect, test, type Page } from '@playwright/test';

/**
 * Framework spike (docs/redesign/PLAN.md, workstream 0). Each test is one
 * pass criterion. Runs against the built site: `pnpm build && pnpm test`.
 */

const log = (page: Page) => page.getByTestId('chat-log');
const lastReply = (page: Page) =>
  log(page).locator('[data-role="assistant"]').last();

async function ask(page: Page, question: string) {
  await page.getByRole('textbox', { name: 'Ask about my work' }).fill(question);
  await page.getByRole('button', { name: 'Send' }).click();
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
  await page
    .getByRole('link', { name: 'Focus Recommendations' })
    .first()
    .click();
  await expect(page).toHaveURL(/\/work\/focus-recommendations\/$/);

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
  await expect(page).toHaveURL(/\/work\/focus-recommendations\/$/);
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

test('the chat rests closed, opens on send, and can be put away', async ({
  page,
}) => {
  await page.goto('/about/');
  const input = page.getByRole('textbox', { name: 'Ask about my work' });
  await expect(log(page)).toBeHidden();

  // Focus alone doesn't open it, and the input stays put when it does.
  await input.fill('where am I?');
  await expect(log(page)).toBeHidden();
  const before = await input.boundingBox();
  await input.press('Enter');
  await expect(lastReply(page)).toBeVisible();
  expect(await input.boundingBox()).toEqual(before);

  await page.getByRole('button', { name: 'Close' }).click();
  await expect(log(page)).toBeHidden();
  await expect(input).toBeFocused();

  await page.getByRole('button', { name: 'Show conversation' }).click();
  await expect(log(page).locator('li')).toHaveCount(2);
  await expect(log(page)).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('case studies render in full', async ({ page }) => {
    await page.goto('/work/schedio/');

    await expect(page.locator('h1')).toHaveText(/Schedio/);
    await expect(page.locator('h2#outcome')).toBeVisible();
    await expect(page.locator('.tool-list__item')).not.toHaveCount(0);
  });
});
