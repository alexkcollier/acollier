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

/** A section the agent is pointing at. */
export interface AgentFocus {
  path: string;
  sectionId: string;
}

interface AgentState {
  page: PageContext | null;
  focus: AgentFocus | null;
  /** Whether the chat panel is showing. Kept for the tab, like the messages. */
  isChatOpen: boolean;
  /** Whether there is a conversation. On home, it covers the page. */
  isConversing: boolean;
}

const CHAT_OPEN_KEY = 'chat-open';

function loadIsChatOpen(): boolean {
  try {
    return sessionStorage.getItem(CHAT_OPEN_KEY) === 'true';
  } catch {
    // No storage (or no browser): it starts closed.
    return false;
  }
}

/** What the server renders, and so what islands must hydrate with. */
const serverState: AgentState = {
  page: null,
  focus: null,
  isChatOpen: false,
  isConversing: false,
};

let state: AgentState = { ...serverState, isChatOpen: loadIsChatOpen() };
const listeners = new Set<() => void>();

function setState(patch: Partial<AgentState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
  applyFocus();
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

export function setFocus(focus: AgentFocus | null) {
  setState({ focus });
}

export function setChatOpen(isChatOpen: boolean) {
  setState({ isChatOpen });

  try {
    sessionStorage.setItem(CHAT_OPEN_KEY, String(isChatOpen));
  } catch {
    // Without storage it just starts closed after a reload.
  }
}

export function setConversing(isConversing: boolean) {
  setState({ isConversing });
}

/** Marks the focused heading so the page can style it (`[data-agent-focus='true']`). */
function applyFocus() {
  document
    .querySelectorAll('[data-agent-focus]')
    .forEach((el) => el.setAttribute('data-agent-focus', 'false'));

  const { focus } = state;

  if (focus && focus.path === location.pathname) {
    document
      .getElementById(focus.sectionId)
      ?.setAttribute('data-agent-focus', 'true');
  }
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
    if (matchMedia('(width <= 960px)').matches) {
      setChatOpen(false);

      return;
    }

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

  document.addEventListener('astro:page-load', onPageLoad);

  // This module arrives with the chat island, which can be after the first
  // page's event has already fired.
  if (document.readyState === 'complete') {
    onPageLoad();
  }
}
