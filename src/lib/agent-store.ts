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
  /** Whether the chat panel is showing. Open by default on wide screens. */
  isChatOpen: boolean;
  /** Whether there is a conversation. On home, it covers the page. */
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

function subscribe(listener: () => void) {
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

/** On the root element, where the panel and the page's padding both see it. */
function stampChatOpen() {
  document.documentElement.dataset.chat = state.isChatOpen ? 'open' : 'closed';
}

export function setChatOpen(isChatOpen: boolean) {
  setState({ isChatOpen });
  stampChatOpen();
}

/** As long as the panel's animation (`--duration-slow`). */
const TOGGLE_TIME = 200;
let toggleTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * The visitor opening or closing the panel: it's animated, and on wide screens
 * the choice is remembered.
 */
export function toggleChat(isChatOpen: boolean) {
  const { dataset } = document.documentElement;

  if (isChatOpen !== state.isChatOpen) {
    dataset.chatToggling = isChatOpen ? 'opening' : 'closing';
    clearTimeout(toggleTimer);
    toggleTimer = setTimeout(() => delete dataset.chatToggling, TOGGLE_TIME);
  }

  setChatOpen(isChatOpen);

  if (isPhone()) {
    return;
  }

  try {
    localStorage.setItem(COLLAPSED_KEY, String(!isChatOpen));
  } catch {
    // Without storage it's open again on the next visit.
  }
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

    if (!state.isConversing) {
      return;
    }

    const isArrivingHome = !!document.querySelector('[data-page="home"]');

    if (
      isLeavingHome !== isArrivingHome &&
      (isLeavingHome || state.isChatOpen)
    ) {
      markChatMoving();
    }

    // Home's conversation moves into the panel.
    if (isLeavingHome) {
      setChatOpen(true);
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
