import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  findOpening,
  referenceTo,
  resolveReference,
  settleMarkdown,
  type SiteMap,
} from '../src/lib/references';

const site: SiteMap = {
  work: [
    {
      key: 'schedio',
      href: '/fr/projets/schedio/',
      sections: [{ id: 'résultat', name: 'outcome' }],
    },
  ],
  pages: { about: '/fr/a-propos/' },
};

test('references resolve, or turn out not to be one', () => {
  const href = (target: string) => resolveReference(target, site)?.href;

  expect(href('work:schedio')).toBe('/fr/projets/schedio/');
  expect(href('work:schedio#outcome')).toBe('/fr/projets/schedio/#résultat');
  expect(href('work:schedio#nope')).toBe('/fr/projets/schedio/');
  expect(href('page:about')).toBe('/fr/a-propos/');
  expect(
    [
      'work:nope',
      'page:constructor',
      'https://example.com',
      'javascript:alert(1)',
      '/work/schedio',
      'open:https://example.com',
      '',
    ].map(href),
  ).toEqual(Array(7).fill(undefined));
  expect(resolveReference('open:work:schedio', site)?.opens).toBe(true);
  expect(referenceTo('/fr/projets/schedio/', site)).toBe('work:schedio');
});

test('a place to open is found once its link is complete', () => {
  expect(findOpening('Opening [it](open:work:sch', site)).toBeUndefined();
  expect(findOpening('Opening [it](open:work:nope)', site)).toBeUndefined();
  expect(findOpening('Opening [it](open:work:schedio) now', site)).toBe(
    '/fr/projets/schedio/',
  );
});

test('half-written Markdown is tidied', () => {
  expect(
    [
      'See [the out',
      'See [the outcome]',
      'See [the outcome](work:sch',
      'See [the outcome](work:schedio)',
      'It is **very',
      'It is **',
      'It is **very** good',
    ].map(settleMarkdown),
  ).toEqual([
    'See the out',
    'See the outcome',
    'See the outcome',
    'See [the outcome](work:schedio)',
    'It is **very**',
    'It is ',
    'It is **very** good',
  ]);
});

/**
 * The prompt is built in the content repo, which works out section ids its own
 * way. This catches the two disagreeing.
 */
test('every reference the assistant is taught exists', async ({ page }) => {
  const prompt = '../prompts/agent-prompt.md';
  test.skip(
    !existsSync(prompt),
    'No prompt here; see scripts/fetch-content.js',
  );

  const taught = [
    ...readFileSync(prompt, 'utf8').matchAll(
      /^- `work:([\w-]+)`: .*Sections: (.+)$/gm,
    ),
  ];
  expect(taught.length).toBeGreaterThan(0);

  for (const [, key, sections] of taught) {
    await page.goto(`/work/${key}/`);
    const ids = await page
      .locator('.case-study h2[id]')
      .evaluateAll((headings) => headings.map(({ id }) => `\`#${id}\``));

    expect(ids, key).toEqual(sections!.split(', '));
  }
});
