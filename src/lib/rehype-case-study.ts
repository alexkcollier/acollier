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
 * - Every `img` becomes a figure with a caption and a lightbox: a button that
 *   opens a native `<dialog>` through invoker commands, so opening needs no
 *   script.
 *
 * Images written as raw HTML in the markdown get the lightbox too, as they
 * did under MDC, so raw `<img>` fragments are parsed into elements first.
 *
 * Images and videos also get the dimensions they show at, so the browser reserves
 * their space. Without it they push the page down as they load, and a link
 * to a section scrolls to where the section used to be.
 *
 * The locale comes from the file's path (`content/en/…` or `content/fr/…`),
 * so a French page falling back to English gets English labels with its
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
            await getSize(String(node.properties.src)),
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
  const path = resolve('public', `.${src}`);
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

/**
 * An image with its caption, and the dialog that shows it as large as the
 * window allows. `lib/lightbox.ts` adds zooming.
 *
 * In the content the alt text is written as a caption, and the title says
 * what the image is, so they're used that way round here.
 */
function lightbox(
  img: Element,
  id: string,
  locale: Locale,
  size?: Size,
): Element {
  const captionId = `${id}-caption`;
  const { alt, title, ...properties } = img.properties;
  const caption = String(alt ?? '');

  return element('figure', { className: ['lightbox-wrapper'] }, [
    element(
      'button',
      {
        type: 'button',
        command: 'show-modal',
        commandfor: id,
        className: ['lightbox-open'],
      },
      [
        element('img', {
          ...properties,
          alt: title ?? caption,
          ...(size && fitHeight(size, MAX_IMAGE_HEIGHT)),
        }),
        element('span', { className: ['visually-hidden'] }, [
          text(` ${t(locale, 'work.enlargeImage')}`),
        ]),
        element('span', { className: ['lightbox-open__icon'] }, [
          // Lucide `maximize-2`
          icon(['M15 3h6v6', 'm21 3-7 7', 'm3 21 7-7', 'M9 21H3v-6']),
        ]),
      ],
    ),
    element('figcaption', { className: ['lightbox-caption'] }, [text(caption)]),
    element(
      'dialog',
      { id, className: ['lightbox'], ariaLabelledBy: [captionId] },
      [
        element('div', { className: ['lightbox__bar'] }, [
          element('div', { id: captionId, className: ['lightbox__caption'] }, [
            text(caption),
          ]),
          element(
            'button',
            {
              type: 'button',
              command: 'close',
              commandfor: id,
              className: ['lightbox__close'],
              ariaLabel: t(locale, 'work.closeImage'),
            },
            // Lucide `x`
            [icon(['M18 6 6 18', 'm6 6 12 12'])],
          ),
        ]),
        element('div', { className: ['lightbox__view'] }, [
          element(
            'button',
            {
              type: 'button',
              className: ['lightbox__zoom'],
              ariaLabel: t(locale, 'work.zoomImage'),
              ariaPressed: 'false',
            },
            [
              element('img', {
                ...properties,
                // The dialog is already named by the caption.
                alt: '',
                className: ['lightbox__image'],
                draggable: 'false',
                loading: 'lazy',
                style:
                  size &&
                  `--image-ratio: ${size.width / size.height}; --image-width: ${size.width}px`,
              }),
            ],
          ),
        ]),
      ],
    ),
  ]);
}

/** An outline icon from Lucide, drawn like the ones in the components. */
function icon(paths: string[]): Element {
  return element(
    'svg',
    {
      ariaHidden: 'true',
      width: 18,
      height: 18,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '1.75',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    },
    paths.map((d) => element('path', { d })),
  );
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
