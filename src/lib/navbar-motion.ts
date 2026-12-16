import { getAgentState, isHome, subscribe } from './agent-store';

/**
 * Grows and shrinks the navbar pill as its contents change: the section menu,
 * which only case studies have, and the chat button, which home only shows
 * once there's a conversation. `TheNavbar.astro` gives each a slot.
 *
 * Each page brings its own navbar, so a section menu that's leaving has no
 * element on the new page to animate. A copy of it goes into the new page's
 * empty slot, and is removed once it has shrunk away. The chat button is on
 * every page, and the styles hide it.
 */

const SLOT = '.navbar__slot';

const CHAT_SLOT = `${SLOT}[data-slot="chat"]`;

/** Matches the rule in `TheNavbar.css`. */
const hidesChat = (doc: Document) =>
  !getAgentState().isConversing && !!doc.querySelector('[data-page="home"]');

const slotsIn = (doc: Document) =>
  [...doc.querySelectorAll<HTMLElement>(SLOT)].map((el) => ({
    el,
    // A copy still on its way out doesn't count.
    isFilled:
      el.childElementCount > 0 &&
      el.dataset.motion !== 'leave' &&
      !(el.matches(CHAT_SLOT) && hidesChat(doc)),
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
      if (!target.el.childElementCount) {
        target.el.replaceChildren(...copyContents(el));
        target.el.dataset.copied = 'true';
      }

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
    if (slot.dataset.copied) {
      slot.replaceChildren();
      delete slot.dataset.copied;
    }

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

// On home the chat button comes and goes with the conversation. Only along with
// the sheet: a saved conversation coming back on load isn't animated.
let { isConversing } = getAgentState();

subscribe(() => {
  const wasConversing = isConversing;
  ({ isConversing } = getAgentState());

  const slot = document.querySelector<HTMLElement>(CHAT_SLOT);

  if (
    slot &&
    isConversing !== wasConversing &&
    isHome() &&
    document.documentElement.dataset.chatSliding
  ) {
    slot.dataset.motion = isConversing ? 'enter' : 'leave';
    animateSlot(slot);
  }
});
