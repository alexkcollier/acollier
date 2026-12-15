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
}

let state: AgentState = { page: null, focus: null };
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
    () => state,
  );
}

export function getAgentState(): AgentState {
  return state;
}

export function setFocus(focus: AgentFocus | null) {
  setState({ focus });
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
  document.addEventListener('astro:page-load', onPageLoad);

  // This module arrives with the chat island, which can be after the first
  // page's event has already fired.
  if (document.readyState === 'complete') {
    onPageLoad();
  }
}
