import { useSyncExternalStore } from 'react';

/**
 * State shared between the persistent chat island and the page. Module
 * state survives client-side navigation, because the client router swaps
 * the document without reloading scripts.
 */

export interface PageContext {
  path: string;
  title: string;
  /** What kind of page this is, from the page's `data-agent-context`. */
  kind: string;
  /** The `id` of the section heading currently in view, if any. */
  sectionId?: string;
  sectionTitle?: string;
}

interface AgentState {
  page: PageContext | null;
  /**
   * Whether the chat is showing. Open by default on wide screens. On home it
   * only shows once there's a conversation.
   */
  isChatOpen: boolean;
  /** Whether there is a conversation. */
  isConversing: boolean;
}

/** Set while the visitor prefers the panel closed. `Base.astro` reads it too. */
const COLLAPSED_KEY = 'chat-collapsed';

/** The panel covers the page at this size. Matches `ChatPanel.css`. */
export const isPhone = () => matchMedia('(width <= 960px)').matches;

/**
 * Open unless the visitor has closed it, or it would cover the page. The
 * script in `Base.astro` decides the same thing before the first paint.
 */
function isOpenByDefault(): boolean {
  if (typeof document === 'undefined' || isPhone()) {
    return false;
  }

  try {
    return localStorage.getItem(COLLAPSED_KEY) !== 'true';
  } catch {
    return true;
  }
}

/** What the server renders, and so what islands must hydrate with. */
const serverState: AgentState = {
  page: null,
  isChatOpen: false,
  isConversing: false,
};

let state: AgentState = { ...serverState, isChatOpen: isOpenByDefault() };
const listeners = new Set<() => void>();

function setState(patch: Partial<AgentState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

export function useAgentState(): AgentState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );
}

export function getAgentState(): AgentState {
  return state;
}

export const isHome = () => state.page?.kind === 'home';

/** On the root element, where the panel and the page's padding both see it. */
function stampChatOpen() {
  document.documentElement.dataset.chat = state.isChatOpen ? 'open' : 'closed';
}

export function setChatOpen(isChatOpen: boolean) {
  setState({ isChatOpen });
  stampChatOpen();
}

/**
 * Slides the conversation over home, or back off it (`ChatPanel.css`).
 * Resolves once `update` has run.
 */
export async function animateSheet(update: () => void) {
  if (
    !document.startViewTransition ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    update();

    return;
  }

  const root = document.documentElement;
  root.dataset.chatSliding = 'true';

  const transition = document.startViewTransition(update);
  // It rejects when skipped, by a navigation for example; nothing to do then.
  const ignore = () => {};
  transition.ready.catch(ignore);
  transition.finished
    .catch(ignore)
    .finally(() => delete root.dataset.chatSliding);

  await transition.updateCallbackDone;
}

/** Keeps the visitor's choice for next time, on wide screens. */
function rememberChatOpen(isChatOpen: boolean) {
  if (isPhone()) {
    return;
  }

  try {
    localStorage.setItem(COLLAPSED_KEY, String(!isChatOpen));
  } catch {
    // Without storage it's open again on the next visit.
  }
}

/** Whether the work has animated in on home. A reload starts over. */
let hasShownWork = false;

/** Tells `HomePage.css` where the fan's dock is, for the cards to come from. */
function measureDock() {
  const projects = document.querySelector<HTMLElement>('.home__projects');

  projects?.style.setProperty(
    '--fan-dock',
    `${window.innerHeight - projects.getBoundingClientRect().top}px`,
  );
}

/** As long as the panel's animation (`--duration-slow`). */
const TOGGLE_TIME = 200;
let toggleTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * The visitor opening or closing the chat: it's animated, and on wide screens
 * the choice is remembered. Resolves once it's showing, or on its way out.
 */
export async function toggleChat(isChatOpen: boolean) {
  const { dataset } = document.documentElement;

  rememberChatOpen(isChatOpen);

  if (isHome()) {
    // Left on, it would play again each time the page is uncovered.
    delete dataset.workArriving;

    if (!isChatOpen && !hasShownWork) {
      hasShownWork = true;
      dataset.workArriving = 'true';
    }

    await animateSheet(() => {
      setChatOpen(isChatOpen);

      // The cards have no place to measure until the page is uncovered.
      if (dataset.workArriving) {
        measureDock();
      }
    });

    return;
  }

  if (isChatOpen !== state.isChatOpen) {
    dataset.chatToggling = isChatOpen ? 'opening' : 'closing';
    clearTimeout(toggleTimer);
    toggleTimer = setTimeout(() => delete dataset.chatToggling, TOGGLE_TIME);
  }

  setChatOpen(isChatOpen);
}

export function setConversing(isConversing: boolean) {
  setState({ isConversing });
}

let sectionObserver: IntersectionObserver | null = null;

/**
 * Reads the page's context on every load, and tracks the section in view.
 * Pages describe themselves with `data-agent-context` on an element.
 */
function onPageLoad() {
  const el = document.querySelector<HTMLElement>('[data-agent-context]');
  const kind = el?.dataset.agentContext ?? 'page';

  setState({
    page: { path: location.pathname, title: document.title, kind },
  });

  sectionObserver?.disconnect();
  sectionObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries.find((e) => e.isIntersecting);

      if (visible && state.page) {
        setState({
          page: {
            ...state.page,
            sectionId: visible.target.id,
            sectionTitle: visible.target.textContent?.trim(),
          },
        });
      }
    },
    { rootMargin: '0px 0px -80% 0px' },
  );

  document
    .querySelectorAll('[data-agent-context] h2[id]')
    .forEach((heading) => sectionObserver?.observe(heading));
}

if (typeof document !== 'undefined') {
  // Navigating again cuts a transition short, which rejects this promise. The
  // router leaves that unhandled, and there's nothing to do about it.
  let transition: ViewTransition | undefined;

  document.addEventListener('astro:before-swap', ({ viewTransition }) => {
    transition = viewTransition;
    viewTransition?.ready?.catch(() => {});
  });

  /** Lets the styles slide the chat between home's sheet and the panel. */
  const markChatMoving = () => {
    const { dataset } = document.documentElement;
    const clear = () => delete dataset.chatMoving;

    dataset.chatMoving = 'true';
    transition?.finished?.then(clear, clear);
  };

  document.addEventListener('astro:after-swap', () => {
    // `page` is still the page being left; it updates on `astro:page-load`.
    const isLeavingHome = state.page?.kind === 'home';

    // On phones the panel covers the page, so going somewhere closes it.
    if (isPhone()) {
      setChatOpen(false);

      return;
    }

    // The router has just replaced the root element's attributes.
    stampChatOpen();

    if (!state.isConversing || !state.isChatOpen) {
      return;
    }

    const isArrivingHome = !!document.querySelector('[data-page="home"]');

    if (isLeavingHome !== isArrivingHome) {
      markChatMoving();
    }
  });

  // A window made narrow shouldn't find its page covered, nor a wide one its
  // panel missing.
  matchMedia('(width <= 960px)').addEventListener('change', () =>
    setChatOpen(isOpenByDefault()),
  );

  document.addEventListener('astro:page-load', onPageLoad);

  // This module arrives with the chat island, which can be after the first
  // page's event has already fired.
  if (document.readyState === 'complete') {
    onPageLoad();
  }
}
