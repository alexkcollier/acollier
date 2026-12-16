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
  await page.getByRole('link', { name: 'about', exact: true }).click();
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

test('the chat starts open, and stays closed once it has been closed', async ({
  page,
}) => {
  await page.goto('/about/');
  const input = page.getByRole('textbox', { name: 'Ask about my work' });
  const toggle = page.getByRole('button', { name: 'Assistant' });

  await expect(input).toBeVisible();
  await expect(input).not.toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await ask(page, 'where am I?');
  await expect(lastReply(page)).toHaveText(/About/i);

  await toggle.click();
  await expect(input).toBeHidden();
  await page.getByRole('link', { name: 'work', exact: true }).click();
  await expect(page).toHaveURL(/\/work\/$/);
  await expect(input).toBeHidden();
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(input).toBeHidden();

  await toggle.click();
  await expect(input).toBeFocused();
  await expect(messages(page)).toHaveCount(2);
  await page.reload();
  await expect(input).toBeVisible();
});

test('on phones the chat starts closed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/about/');

  await expect(page.getByRole('button', { name: 'Assistant' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(page.locator('.chat-panel')).toBeHidden();
});

test('on home the conversation covers the page, then moves to the panel', async ({
  page,
}) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Assistant' });
  const heading = page.getByRole('heading', { level: 1 });
  const panel = page.locator('.chat-panel');
  await expect(toggle).toBeHidden();

  await ask(page, 'where am I?');
  await expect(heading).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const reply = page.getByRole('textbox', { name: 'Ask about my work' });
  await expect(reply).toBeFocused();
  await expect(reply).toHaveAttribute('placeholder', 'reply');
  await expect(panel).toHaveCSS('width', '768px');

  await page.getByRole('link', { name: 'about', exact: true }).click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toHaveCSS('width', '352px');
  await expect(
    page.getByRole('button', { name: 'Close conversation' }),
  ).toBeHidden();
  await expect(messages(page)).toHaveCount(2);

  await page.getByRole('link', { name: 'Home' }).click();
  await expect(panel).toHaveCSS('width', '768px');
  await page.getByRole('button', { name: 'New conversation' }).click();
  await expect(heading).toBeVisible();
  await expect(panel).toBeHidden();
  await expect(page.locator('.home .composer__input')).toBeFocused();
  await expect(toggle).toBeHidden();
});

test('closing the conversation on home shows the work', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Assistant' });
  const heading = page.getByRole('heading', { level: 1 });
  const panel = page.locator('.chat-panel');
  const composer = page.locator('.home .composer__input');
  const projects = page.locator('.home__card a');

  await ask(page, 'where am I?');
  await expect(lastReply(page)).toHaveText(/page:home/);

  await toggle.click();
  await expect(panel).toBeHidden();
  await expect(heading).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(composer).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute(
    'data-work-arriving',
    'true',
  );
  await expect(page.locator('.home__lead')).toBeInViewport();
  await expect(projects).toHaveCount(3);
  for (const link of await projects.all()) {
    await expect(link).toBeInViewport();
  }

  await toggle.click();
  await expect(heading).toBeHidden();
  await expect(
    page.getByRole('textbox', { name: 'Ask about my work' }),
  ).toBeFocused();
  await expect(messages(page)).toHaveCount(2);

  // Closed, it stays closed from page to page. The work only animates in once.
  // The sheet has a close button beside it, which the panel doesn't.
  const close = page.getByRole('button', { name: 'Close conversation' });
  await close.click();
  await expect(toggle).toBeFocused();
  await expect(heading).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-work-arriving');
  await page.getByRole('link', { name: 'about', exact: true }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(panel).toBeHidden();
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(heading).toBeVisible();
  await expect(composer).toBeHidden();

  // Starting over brings back the composer.
  await toggle.click();
  await page.getByRole('button', { name: 'New conversation' }).click();
  await expect(composer).toBeFocused();
});

test('a new conversation in the panel keeps it open', async ({ page }) => {
  await page.goto('/about/');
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

test('an empty chat offers questions about the page', async ({ page }) => {
  const panel = page.locator('.chat-panel');

  await page.goto('/work/schedio/');
  await expect(panel.getByRole('heading')).toHaveText(
    'ask about this project.',
  );
  await expect(panel.getByRole('button', { name: /Storybook/ })).toBeVisible();

  // It follows the visitor to the next page.
  await page.getByRole('link', { name: 'about', exact: true }).click();
  await panel.getByRole('button', { name: /Keatext/ }).click();
  await expect(messages(page)).toHaveCount(2);
  await expect(panel.locator('.chat-intro')).toHaveCount(0);
});

test('pointing near the project cards lifts them, and at one raises it', async ({
  page,
}) => {
  await page.goto('/');
  const cards = page.locator('.home__card');
  const top = async (index: number) =>
    (await cards.nth(index).boundingBox())!.y;
  const tucked = await top(1);
  const { width, height } = page.viewportSize()!;

  await expect(page.locator('.home__card a')).toHaveCount(3);
  for (const link of await page.locator('.home__card a').all()) {
    await expect(link).toBeInViewport();
  }

  // Beside the cards, not on them.
  await page.mouse.move(width * 0.05, height - 10);
  await expect.poll(() => top(1)).toBe(tucked - 64);

  await page.mouse.move(width / 2, height - 40);
  await expect.poll(() => top(1)).toBeLessThan(tucked - 130);
  // The others stay in the fan.
  expect(await top(0)).toBeGreaterThan(tucked - 80);

  await page.mouse.move(width / 2, 10);
  await expect.poll(() => top(1)).toBe(tucked);
});

test('on phones the chat covers the page until you go somewhere', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/about/');
  await page.getByRole('button', { name: 'Assistant' }).click();
  await ask(page, 'where am I?');
  await expect(lastReply(page)).toBeVisible();

  await page.getByRole('link', { name: 'work', exact: true }).click();
  await expect(page).toHaveURL(/\/work\/$/);
  await expect(log(page)).toBeHidden();
});

test('settings switch the theme and the language', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/about/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('switch', { name: 'Theme: Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('link', { name: 'Français' }).click();
  await expect(page).toHaveURL(/\/fr\/a-propos\/$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('pressing either side of a setting switches it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/about/');
  await page.getByRole('button', { name: 'Settings' }).click();

  const html = page.locator('html');
  const theme = page.getByRole('switch', { name: 'Theme: Dark' });

  // The left side is light, which is already on.
  await theme.click({ position: { x: 10, y: 10 } });
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(theme).toBeChecked();
  await theme.click({ position: { x: 10, y: 10 } });
  await expect(html).toHaveAttribute('data-theme', 'light');

  // The left side is EN, the language already in use.
  await page
    .getByRole('link', { name: 'Français' })
    .click({ position: { x: 10, y: 10 } });
  await expect(page).toHaveURL(/\/fr\/a-propos\/$/);
});

test('pages lead to the contact form', async ({ page }) => {
  for (const path of ['/work/schedio/', '/about/']) {
    await page.goto(path);
    await page.getByRole('link', { name: 'Get in touch' }).click();
    await expect(page).toHaveURL(/\/about\/#contact$/);
    await expect(page.getByLabel('Email address')).toBeInViewport();
  }
});

test('images open to fill the window, zoom and close', async ({ page }) => {
  await page.goto('/work/focus-recommendations/');

  // Smaller than the window, so it has to grow.
  const caption = 'Impact icons expressed magnitude and polarity';
  const opener = page.getByRole('button', { name: 'Target icon variants' });
  const inline = await opener.getByRole('img').boundingBox();
  await opener.click();

  const dialog = page.getByRole('dialog', { name: caption });
  const image = dialog.locator('img');
  const zoom = dialog.getByRole('button', { name: 'Zoom' });
  const width = async () => (await image.boundingBox())?.width ?? 0;
  await expect(dialog).toBeVisible();
  const fitted = await width();
  expect(fitted).toBeGreaterThan(inline?.width ?? Infinity);

  await zoom.click();
  await expect(zoom).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(width).toBeCloseTo(fitted * 2, 0);

  // Dragging moves the image and doesn't zoom out.
  const view = dialog.locator('.lightbox__view');
  const scrollTop = () => view.evaluate((element) => element.scrollTop);
  const start = await scrollTop();
  await page.mouse.move(400, 400);
  await page.mouse.down();
  await page.mouse.move(400, 300, { steps: 4 });
  await page.mouse.up();
  expect(await scrollTop()).toBeCloseTo(start + 100, 0);
  await expect(zoom).toHaveAttribute('aria-pressed', 'true');

  await zoom.click();
  await expect(zoom).toHaveAttribute('aria-pressed', 'false');

  await dialog.getByRole('button', { name: 'Close image' }).click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('case studies render in full', async ({ page }) => {
    await page.goto('/work/schedio/');

    await expect(page.locator('h1')).toHaveText(/Schedio/);
    await expect(page.locator('.chat-panel')).toBeHidden();
    await expect(page.locator('h2#outcome')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Français' })).toBeVisible();
  });
});
