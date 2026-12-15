import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { imageMetadata } from 'astro/assets/utils';
import type { Element, ElementContent, Root, RootContent } from 'hast';
import { fromHtml } from 'hast-util-from-html';
// Adds the `raw` node type (unparsed HTML from markdown) to hast's types.
import type {} from 'mdast-util-to-hast';
import type { VFile } from 'vfile';
import { t, type Locale } from './i18n';

/**
 * The tallest an inline image is shown, in CSS pixels, so a portrait
 * screenshot fits on a laptop screen. The lightbox has the full size.
 */
const MAX_IMAGE_HEIGHT = 704;

/**
 * Reproduces what `@nuxt/content` did to case study markup:
 *
 * - The body's `h1` is dropped: the page header renders the title from
 *   frontmatter.
 * - `h2`–`h6` get their text wrapped in a link to their own id.
 * - Every `img` becomes the `ProseImg` lightbox: a button that opens a
 *   native `<dialog>` through invoker commands, so opening needs no script.
 *
 * Images written as raw HTML in the markdown get the lightbox too, as they
 * did under MDC, so raw `<img>` fragments are parsed into elements first.
 *
 * Images and videos also get the dimensions they show at, so the browser reserves
 * their space. Without it they push the page down as they load, and a link
 * to a section scrolls to where the section used to be.
 *
 * The locale comes from the file's path (`content/en/…` or `content/fr/…`),
 * so a French page falling back to English gets English hints with its
 * English text.
 */
export function rehypeCaseStudy() {
  return async (tree: Root, file: VFile) => {
    const locale: Locale = /[/\\]fr[/\\]/.test(file.path ?? '') ? 'fr' : 'en';
    let imageCount = 0;

    async function transform(node: RootContent): Promise<RootContent[]> {
      if (node.type === 'raw' && /<img\b/i.test(node.value)) {
        return transformAll(fromHtml(node.value, { fragment: true }).children);
      }

      if (node.type === 'raw' && /<video\b/i.test(node.value)) {
        return [{ ...node, value: await sizeVideo(node.value) }];
      }

      if (node.type !== 'element') {
        return [node];
      }

      if (node.tagName === 'h1') {
        return [];
      }

      if (node.tagName === 'img') {
        imageCount += 1;

        return [
          lightbox(
            node,
            `lightbox-${imageCount}`,
            locale,
            await getImageSize(String(node.properties.src)),
          ),
        ];
      }

      const children = (await transformAll(node.children)) as ElementContent[];

      return /^h[2-6]$/.test(node.tagName) && node.properties.id
        ? [
            {
              ...node,
              children: [anchor(String(node.properties.id), children)],
            },
          ]
        : [{ ...node, children }];
    }

    // One at a time, so images are numbered in document order.
    async function transformAll(nodes: RootContent[]): Promise<RootContent[]> {
      const result: RootContent[] = [];

      for (const node of nodes) {
        result.push(...(await transform(node)));
      }

      return result;
    }

    tree.children = await transformAll(tree.children);
  };
}

interface Size {
  width: number;
  height: number;
}

/** Fails the build on a missing file, so a bad path never ships. */
async function getSize(src: string): Promise<Size | undefined> {
  if (!src.startsWith('/')) {
    return undefined;
  }

  // `publicDir` in `astro.config.ts`; Astro runs from the project root.
  const path = resolve('../public', `.${src}`);
  const { width, height } = await imageMetadata(await readFile(path), path);

  return { width, height };
}

function fitHeight({ width, height }: Size, maxHeight: number): Size {
  const scale = Math.min(1, maxHeight / height);

  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

async function getImageSize(src: string): Promise<Size | undefined> {
  const size = await getSize(src);

  return size && fitHeight(size, MAX_IMAGE_HEIGHT);
}

/**
 * Sizes a video from its poster. An inline `max-height` is applied here,
 * because a `width` attribute would otherwise hold the box at full width.
 */
async function sizeVideo(html: string): Promise<string> {
  const poster = /\bposter="([^"]+)"/.exec(html)?.[1];
  const size = poster && (await getSize(poster));

  if (!size) {
    return html;
  }

  const maxHeight = Number(/max-height:\s*(\d+)px/.exec(html)?.[1] ?? Infinity);
  const { width, height } = fitHeight(size, maxHeight);

  return html.replace(
    /<video\b/i,
    `<video width="${width}" height="${height}"`,
  );
}

function anchor(id: string, children: ElementContent[]): Element {
  return element('a', { href: `#${id}` }, children);
}

function lightbox(
  img: Element,
  id: string,
  locale: Locale,
  size?: Size,
): Element {
  const hintId = `${id}-hint`;

  return element('div', { className: ['lightbox-wrapper'] }, [
    element(
      'button',
      {
        type: 'button',
        command: 'show-modal',
        commandfor: id,
        ariaDescribedBy: [hintId],
      },
      [
        element('img', {
          ...img.properties,
          className: ['lightbox__preview'],
          ...size,
        }),
        element('small', { id: hintId, className: ['lightbox__hint'] }, [
          text(t(locale, 'work.clickToZoom')),
        ]),
      ],
    ),
    element('dialog', { id, className: ['lightbox'] }, [
      element('img', {
        ...img.properties,
        className: ['lightbox__image'],
        loading: 'lazy',
      }),
      text(` ${t(locale, 'work.clickAnywhereToClose')}`),
    ]),
  ]);
}

function element(
  tagName: string,
  properties: Element['properties'],
  children: ElementContent[] = [],
): Element {
  return { type: 'element', tagName, properties, children };
}

function text(value: string): ElementContent {
  return { type: 'text', value };
}
