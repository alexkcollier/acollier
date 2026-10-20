import type { Element, ElementContent, Root, RootContent } from 'hast';
import { fromHtml } from 'hast-util-from-html';
// Adds the `raw` node type (unparsed HTML from markdown) to hast's types.
import type {} from 'mdast-util-to-hast';
import type { VFile } from 'vfile';
import { t, type Locale } from './i18n';

/**
 * Reproduces the two things `@nuxt/content` did to case study markup:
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
 * The locale comes from the file's path (`content/en/…` or `content/fr/…`),
 * so a French page falling back to English gets English hints with its
 * English text.
 */
export function rehypeCaseStudy() {
  return (tree: Root, file: VFile) => {
    const locale: Locale = /[/\\]fr[/\\]/.test(file.path ?? '') ? 'fr' : 'en';
    let imageCount = 0;

    function transform(node: RootContent): RootContent[] {
      if (node.type === 'raw' && /<img\b/i.test(node.value)) {
        return fromHtml(node.value, { fragment: true }).children.flatMap(
          transform,
        );
      }

      if (node.type !== 'element') {
        return [node];
      }

      if (node.tagName === 'h1') {
        return [];
      }

      if (node.tagName === 'img') {
        imageCount += 1;

        return [lightbox(node, `lightbox-${imageCount}`, locale)];
      }

      const children = node.children.flatMap(transform) as ElementContent[];

      return /^h[2-6]$/.test(node.tagName) && node.properties.id
        ? [
            {
              ...node,
              children: [anchor(String(node.properties.id), children)],
            },
          ]
        : [{ ...node, children }];
    }

    tree.children = tree.children.flatMap(transform);
  };
}

function anchor(id: string, children: ElementContent[]): Element {
  return element('a', { href: `#${id}` }, children);
}

function lightbox(img: Element, id: string, locale: Locale): Element {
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
          height: 400,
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
