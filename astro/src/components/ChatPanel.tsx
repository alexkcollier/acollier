import { navigate } from 'astro:transitions/client';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import {
  getAgentState,
  setChatOpen,
  setConversing,
  useAgentState,
} from '../lib/agent-store';
import type { ChatContext } from '../lib/chat-client';
import { findOpening, referenceTo, type SiteMap } from '../lib/references';
import { useChat } from '../lib/use-chat';
import ChatIntro, { type ChatIntroContent } from './ChatIntro';
import ChatMessage, { type ChatMessageLabels } from './ChatMessage';
import Composer from './Composer';
import './ChatPanel.css';

interface Props {
  /** Where the assistant's links lead, in this page's language. */
  site: SiteMap;
  /** The site's language, named in English for the assistant. */
  language: string;
  /** What it says on this page before there's a conversation. */
  intro: ChatIntroContent;
  labels: ChatMessageLabels & {
    composer: string;
    placeholder: string;
    /** The placeholder once there's a conversation. */
    reply: string;
    send: string;
    stop: string;
    startOver: string;
    /** Says that conversations are logged. */
    logged: string;
    scrollToEnd: string;
  };
}

/** How close to the end still counts as being there. */
const END_TOLERANCE = 24;

const isHome = () => getAgentState().page?.kind === 'home';

/** The panel covers the page at this size. Matches `ChatPanel.css`. */
const isPhone = () => matchMedia('(width <= 960px)').matches;

/**
 * Slides the conversation over home, or back off it (`ChatPanel.css`).
 * Resolves once `update` has run.
 */
async function animateSheet(update: () => void) {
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

/** Going to a section of the page already showing doesn't load anything. */
function uncoverSamePage(href: string) {
  if (
    isPhone() &&
    new URL(href, location.href).pathname === location.pathname
  ) {
    setChatOpen(false);
  }
}

/**
 * The persistent chat. It is rendered once in the base layout with
 * `transition:persist`, so it, and any reply it is streaming, survives
 * client-side navigation.
 *
 * On home, a conversation slides over the page. Everywhere else it's a
 * floating panel that the navbar's chat button opens and closes, beside the
 * page on wide screens and over it on phones. The styles decide which, from
 * the layout's `data-page`, so it changes in step with the page.
 */
export default function ChatPanel({ site, language, intro, labels }: Props) {
  const { isChatOpen } = useAgentState();
  const [isAtEnd, setIsAtEnd] = useState(true);
  const logRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  /** Where the visitor was when they asked; gone once they've been taken on. */
  const askedFromRef = useRef<string | null>(null);

  function getContext(): ChatContext {
    const { page } = getAgentState();

    return {
      path: location.pathname,
      title: document.title,
      reference: referenceTo(location.pathname, site),
      section: page?.sectionTitle,
      language,
    };
  }

  /**
   * Takes the visitor where they asked to go, as soon as the reply says
   * where. Only once a reply, and not if they've gone somewhere themselves
   * since (D-008): then it's just a link.
   */
  function followOpening(reply: string) {
    const href = askedFromRef.current && findOpening(reply, site);

    if (!href) {
      return;
    }

    if (askedFromRef.current === location.href) {
      uncoverSamePage(href);
      navigate(href);
    }

    askedFromRef.current = null;
  }

  const { messages, isBusy, ask, retry, stop, clear } = useChat({
    getContext,
    onText: followOpening,
  });
  const isConversing = messages.length > 0;

  // `chat:open` (the navbar's button) opens the panel with the input focused.
  // `chat:prefill` ("Ask about this project") also fills in a question; the
  // visitor still decides whether to send it.
  useEffect(() => {
    const open = (event: Event) => {
      // The input can't take focus until the panel is showing.
      flushSync(() => setChatOpen(true));

      if (event.type === 'chat:prefill' && inputRef.current) {
        inputRef.current.value = (event as CustomEvent<string>).detail;
      }

      inputRef.current?.focus();
    };

    document.addEventListener('chat:open', open);
    document.addEventListener('chat:prefill', open);

    return () => {
      document.removeEventListener('chat:open', open);
      document.removeEventListener('chat:prefill', open);
    };
  }, []);

  useEffect(() => setConversing(isConversing), [isConversing]);

  function scrollToEnd() {
    // Scrolls the log itself; `scrollIntoView` could move the page too.
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }

  // Follows the reply as it grows, unless the visitor has scrolled up.
  useEffect(() => {
    if (isAtEnd) {
      scrollToEnd();
    }
  }, [messages, isChatOpen, isAtEnd]);

  // The same when the log changes size, such as between home and the panel.
  const isAtEndRef = useRef(isAtEnd);
  isAtEndRef.current = isAtEnd;

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (isAtEndRef.current) {
        scrollToEnd();
      }
    });

    if (logRef.current) {
      observer.observe(logRef.current);
    }

    return () => observer.disconnect();
  }, []);

  function trackScroll() {
    const log = logRef.current;

    // Hidden, it has no size, and nothing to say about where it was.
    if (log?.clientHeight) {
      setIsAtEnd(
        log.scrollHeight - log.scrollTop - log.clientHeight < END_TOLERANCE,
      );
    }
  }

  /** Whether the question was taken; not while a reply is arriving. */
  function send(question: string): boolean {
    const isTakingOver = isHome() && !isConversing;
    // Home's composer is about to go, and focus with it. A tapped starter
    // question shouldn't bring up a phone's keyboard, though.
    const takesFocus =
      document.activeElement?.matches('textarea') ||
      matchMedia('(pointer: fine)').matches;

    const isTaken = ask(question, async (update) => {
      const reveal = () => {
        flushSync(() => {
          setChatOpen(true);
          setIsAtEnd(true);
        });
        update();
      };

      if (!isTakingOver) {
        reveal();

        return;
      }

      await animateSheet(reveal);

      if (takesFocus) {
        inputRef.current?.focus();
      }
    });

    if (isTaken) {
      askedFromRef.current = location.href;
    }

    return isTaken;
  }

  function tryAgain() {
    askedFromRef.current = location.href;
    retry();
    // The button that was pressed is gone.
    inputRef.current?.focus();
  }

  /** Clears the conversation. On home, that uncovers the page again. */
  async function startOver() {
    const empty = () => flushSync(clear);

    if (!isHome()) {
      empty();
      inputRef.current?.focus();

      return;
    }

    await animateSheet(empty);
    document.querySelector<HTMLElement>('.home .composer__input')?.focus();
  }

  // `chat:send` (starter prompts) asks straight away. The listener reads the
  // latest `send` through a ref, so it never sends with stale history.
  const sendRef = useRef(send);
  sendRef.current = send;

  useEffect(() => {
    const sendFromPage = (event: Event) => {
      if (!sendRef.current((event as CustomEvent<string>).detail)) {
        event.preventDefault();
      }
    };

    document.addEventListener('chat:send', sendFromPage);

    return () => document.removeEventListener('chat:send', sendFromPage);
  }, []);

  function handleLogClick({ target }: MouseEvent) {
    const link = (target as Element).closest('a');

    if (link) {
      uncoverSamePage(link.href);
    }
  }

  return (
    <aside
      id="chat"
      className="chat-panel"
      aria-label={labels.assistant}
      data-open={isChatOpen}
      data-conversing={isConversing}
    >
      {!isConversing && (
        <ChatIntro
          {...intro}
          onAsk={send}
        />
      )}

      <ol
        ref={logRef}
        className="chat-panel__log list-bare"
        data-testid="chat-log"
        aria-busy={isBusy}
        aria-live="polite"
        onClick={handleLogClick}
        onScroll={trackScroll}
      >
        {messages.map((message, index) => {
          const isLast = index === messages.length - 1;

          return (
            <ChatMessage
              key={index}
              message={message}
              site={site}
              labels={labels}
              isArriving={isLast && isBusy}
              onRetry={isLast ? tryAgain : undefined}
            />
          );
        })}
      </ol>

      {isConversing && !isAtEnd && (
        <div className="chat-panel__scroll">
          <button
            type="button"
            className="chat-panel__scroll-button"
            aria-label={labels.scrollToEnd}
            onClick={() => {
              setIsAtEnd(true);
              inputRef.current?.focus();
            }}
          >
            {/* Lucide `arrow-down` */}
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 5v14" />
              <path d="m19 12-7 7-7-7" />
            </svg>
          </button>
        </div>
      )}

      <Composer
        inputRef={inputRef}
        label={labels.composer}
        placeholder={isConversing ? labels.reply : labels.placeholder}
        sendLabel={labels.send}
        stopLabel={labels.stop}
        onSend={send}
        onStop={isBusy ? stop : undefined}
      />

      <div className="chat-panel__foot">
        <p className="chat-panel__logged">{labels.logged}</p>

        {isConversing && (
          <button
            type="button"
            className="chat-panel__start-over"
            aria-label={labels.startOver}
            title={labels.startOver}
            onClick={startOver}
          >
            {/* Lucide `square-pen` */}
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
            </svg>
          </button>
        )}
      </div>
    </aside>
  );
}
