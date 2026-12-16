/**
 * Zooming and panning for the lightboxes on case studies. Their markup comes
 * from `rehype-case-study.ts`, and their sizes from `Lightbox.css`.
 *
 * Panning is the browser's own scrolling, so touch, trackpads and the arrow
 * keys need nothing here. Only dragging with a mouse does.
 *
 * Everything listens on the document, so it keeps working as the client
 * router swaps pages.
 */

/** How far a press moves, in pixels, before it's a drag and not a click. */
const DRAG_THRESHOLD = 4;

let dragged = false;

export function setUpLightboxes() {
  document.addEventListener('click', onClick);
  document.addEventListener('pointerdown', onPointerDown);
}

function onClick(event: MouseEvent) {
  if (!(event.target instanceof Element)) {
    return;
  }

  const opener = event.target.closest('.lightbox-open');

  if (opener) {
    open(opener);
    return;
  }

  const dialog = event.target.closest<HTMLDialogElement>('dialog.lightbox');

  if (!dialog) {
    return;
  }

  // The click that ends a drag. Keyboards click too, with no `detail`.
  if (dragged && event.detail > 0) {
    dragged = false;
    return;
  }

  const button = event.target.closest('.lightbox__zoom');

  if (button) {
    toggleZoom(button, event);
  } else {
    dialog.close();
  }
}

/** The button opens the dialog by itself, through invoker commands. */
function open(opener: Element) {
  const dialog = document.getElementById(
    opener.getAttribute('commandfor') ?? '',
  );

  if (!(dialog instanceof HTMLDialogElement)) {
    return;
  }

  // Here and not on closing, so the image doesn't shrink as it fades out.
  dialog
    .querySelector('.lightbox__zoom')
    ?.setAttribute('aria-pressed', 'false');

  // Browsers from before invoker commands.
  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    dialog.showModal();
  }
}

/** Keeps the point that was clicked under the pointer. */
function toggleZoom(button: Element, event: MouseEvent) {
  const view = button.closest('.lightbox__view');
  const image = button.querySelector('img');

  if (!view || !image) {
    return;
  }

  const before = image.getBoundingClientRect();
  const frame = view.getBoundingClientRect();
  const isPointer = event.detail > 0;
  const x = isPointer ? event.clientX : frame.left + frame.width / 2;
  const y = isPointer ? event.clientY : frame.top + frame.height / 2;

  // One still running would throw off the measurements below.
  image.getAnimations().forEach((animation) => animation.cancel());

  const isZoomed = button.getAttribute('aria-pressed') === 'true';
  button.setAttribute('aria-pressed', String(!isZoomed));

  const resized = image.getBoundingClientRect();
  const scale = resized.width / before.width;

  view.scrollBy({
    left: resized.left + (x - before.left) * scale - x,
    top: resized.top + (y - before.top) * scale - y,
    behavior: 'instant',
  });

  // The reset only covers motion from CSS.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const after = image.getBoundingClientRect();
  const style = getComputedStyle(image);

  image.animate(
    {
      transform: [
        `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${1 / scale})`,
        'none',
      ],
      transformOrigin: ['0 0', '0 0'],
    },
    {
      duration: toMilliseconds(style.getPropertyValue('--zoom-duration')),
      easing: style.getPropertyValue('--zoom-easing'),
    },
  );
}

/** The build may shorten `200ms` to `.2s`. */
function toMilliseconds(duration: string) {
  const value = parseFloat(duration);

  return duration.trim().endsWith('ms') ? value : value * 1000;
}

function onPointerDown(event: PointerEvent) {
  dragged = false;

  if (
    event.pointerType !== 'mouse' ||
    event.button !== 0 ||
    !(event.target instanceof Element)
  ) {
    return;
  }

  const view = event.target
    .closest('.lightbox__zoom[aria-pressed="true"]')
    ?.closest<HTMLElement>('.lightbox__view');

  if (!view) {
    return;
  }

  const { clientX, clientY } = event;
  const { scrollLeft, scrollTop } = view;
  const listeners = new AbortController();
  const { signal } = listeners;

  const stop = () => {
    listeners.abort();
    delete view.dataset.dragging;
  };

  document.addEventListener(
    'pointermove',
    (move) => {
      const x = move.clientX - clientX;
      const y = move.clientY - clientY;

      if (!dragged && Math.hypot(x, y) < DRAG_THRESHOLD) {
        return;
      }

      dragged = true;
      view.dataset.dragging = 'true';
      view.scrollTo({
        left: scrollLeft - x,
        top: scrollTop - y,
        behavior: 'instant',
      });
    },
    { signal },
  );
  document.addEventListener('pointerup', stop, { signal });
  document.addEventListener('pointercancel', stop, { signal });
}
