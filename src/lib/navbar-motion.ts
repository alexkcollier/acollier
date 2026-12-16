/**
 * Grows and shrinks the navbar pill as its contents change between pages: the
 * chat button, which home doesn't have, and the section menu, which only case
 * studies have. `TheNavbar.astro` gives each a slot that's empty elsewhere.
 *
 * Each page brings its own navbar, so what's leaving has no element on the new
 * page to animate. A copy of it goes into the new page's empty slot, and is
 * removed once it has shrunk away.
 */

const SLOT = '.navbar__slot';

const slotsIn = (doc: Document) =>
  [...doc.querySelectorAll<HTMLElement>(SLOT)].map((el) => ({
    el,
    // A copy still on its way out doesn't count.
    isFilled: el.childElementCount > 0 && el.dataset.motion !== 'leave',
  }));

/** A slot's contents as plain markup: a copied island would hydrate again. */
function copyContents(slot: HTMLElement): Node[] {
  const copy = slot.cloneNode(true) as HTMLElement;

  copy.querySelectorAll('script, style, template').forEach((el) => el.remove());
  copy
    .querySelectorAll('astro-island')
    .forEach((island) => island.replaceWith(...island.childNodes));

  return [...copy.childNodes];
}

/** Marks what comes and goes, by comparing the two pages' slots. */
function markSlots(from: Document, to: Document) {
  const next = new Map(slotsIn(to).map((slot) => [slot.el.dataset.slot, slot]));

  slotsIn(from).forEach(({ el, isFilled }) => {
    const target = next.get(el.dataset.slot);

    if (!target || target.isFilled === isFilled) {
      return;
    }

    if (isFilled) {
      target.el.replaceChildren(...copyContents(el));
      target.el.inert = true;
    }

    target.el.dataset.motion = isFilled ? 'leave' : 'enter';
  });
}

async function animateSlot(slot: HTMLElement) {
  const isLeaving = slot.dataset.motion === 'leave';
  const style = getComputedStyle(slot);
  const gap = parseFloat(getComputedStyle(slot.parentElement!).columnGap) || 0;

  const shown = {
    inlineSize: `${slot.getBoundingClientRect().width}px`,
    marginInlineEnd: '0px',
    opacity: 1,
  };
  // Takes back the gap beside it too, so the pill ends at its exact size.
  const hidden = {
    inlineSize: '0px',
    marginInlineEnd: `${-gap}px`,
    opacity: 0,
  };

  slot.dataset.moving = 'true';

  try {
    await slot.animate(isLeaving ? [shown, hidden] : [hidden, shown], {
      // Computed times are always in seconds.
      duration: parseFloat(style.transitionDuration) * 1000,
      easing: style.transitionTimingFunction,
      fill: isLeaving ? 'forwards' : 'none',
    }).finished;
  } catch {
    // Cancelled, because the page was replaced. Nothing left to tidy.
    return;
  }

  if (isLeaving) {
    slot.replaceChildren();
    slot.inert = false;
    slot.getAnimations().forEach((animation) => animation.cancel());
  }

  delete slot.dataset.moving;
  delete slot.dataset.motion;
}

document.addEventListener('astro:before-swap', ({ newDocument }) => {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    markSlots(document, newDocument);
  }
});

document.addEventListener('astro:after-swap', () => {
  document
    .querySelectorAll<HTMLElement>(`${SLOT}[data-motion]`)
    .forEach(animateSlot);
});
