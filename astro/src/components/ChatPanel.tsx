import { navigate } from 'astro:transitions/client';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  getAgentState,
  setChatOpen,
  setConversing,
  setFocus,
  useAgentState,
} from '../lib/agent-store';
import {
  streamReply,
  type AgentAction,
  type CatalogEntry,
  type ChatMessage,
} from '../lib/mock-agent';
import Composer from './Composer';
import './ChatPanel.css';

interface Props {
  catalog: CatalogEntry[];
  /** Names the links to featured work beside home's conversation. */
  shortcutsLabel: string;
  startOverLabel: string;
}

const STORAGE_KEY = 'chat-messages';

function loadMessages(): ChatMessage[] {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

function saveMessages(messages: ChatMessage[]) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch {
    // Storage unavailable (private mode, blocked); the chat still works.
  }
}

const isHome = () => getAgentState().page?.kind === 'home';

/**
 * Home turning into the conversation: the page fades, and the composer moves
 * to its new place (`ChatPanel.css`). Resolves once `update` has run.
 */
async function animateTakeover(update: () => void) {
  if (
    !document.startViewTransition ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    update();

    return;
  }

  const root = document.documentElement;
  root.dataset.chatTakeover = 'true';

  const transition = document.startViewTransition(update);
  // It rejects when skipped, by a navigation for example; nothing to do then.
  const ignore = () => {};
  transition.ready.catch(ignore);
  transition.finished
    .catch(ignore)
    .finally(() => delete root.dataset.chatTakeover);

  await transition.updateCallbackDone;
}

function runAction(action: AgentAction) {
  if (action.type === 'focus') {
    setFocus({ path: location.pathname, sectionId: action.sectionId });

    return;
  }

  const target = new URL(action.href, location.href);

  setFocus(
    action.sectionId
      ? { path: target.pathname, sectionId: action.sectionId }
      : null,
  );
  navigate(
    action.sectionId ? `${action.href}#${action.sectionId}` : action.href,
  );
}

/**
 * Spike: the persistent chat. It is rendered once in the base layout with
 * `transition:persist`, so it — and any reply it is streaming — survives
 * client-side navigation.
 *
 * On home, a conversation takes over the whole page. Everywhere else it's a
 * floating panel that the navbar's chat button opens and closes, beside the
 * page on wide screens and over it on phones. The styles decide which, from
 * the layout's `data-page`, so it changes in step with the page.
 */
export default function ChatPanel({
  catalog,
  shortcutsLabel,
  startOverLabel,
}: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const { isChatOpen } = useAgentState();
  const logRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  /** The reply in progress. Set at once, unlike `isStreaming`. */
  const replyRef = useRef<AbortController | null>(null);
  const isConversing = messages.length > 0;

  useEffect(() => setMessages(loadMessages()), []);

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

  useEffect(() => {
    saveMessages(messages);

    // Scrolls the log itself; `scrollIntoView` could move the page too.
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, isChatOpen]);

  async function ask(text: string) {
    const question = text.trim();

    if (!question || replyRef.current) {
      return;
    }

    const reply = new AbortController();
    replyRef.current = reply;

    const history: ChatMessage[] = [
      ...messages,
      { role: 'user', content: question },
    ];

    const show = () =>
      flushSync(() => {
        setChatOpen(true);
        setIsStreaming(true);
        setMessages([...history, { role: 'assistant', content: '' }]);
      });

    try {
      if (isHome() && !isConversing) {
        // Home's composer is about to go, and focus with it. A tapped starter
        // question shouldn't bring up a phone's keyboard, though.
        const wasTyping = document.activeElement?.matches('textarea');

        await animateTakeover(show);

        if (wasTyping || matchMedia('(pointer: fine)').matches) {
          inputRef.current?.focus();
        }
      } else {
        show();
      }

      for await (const agentEvent of streamReply(
        history,
        getAgentState().page,
        catalog,
        reply.signal,
      )) {
        if (agentEvent.type === 'action') {
          runAction(agentEvent.action);
        } else {
          setMessages((current) => [
            ...current.slice(0, -1),
            {
              role: 'assistant',
              content: `${current.at(-1)?.content ?? ''}${agentEvent.value}`,
            },
          ]);
        }
      }
    } catch (error) {
      if (!reply.signal.aborted) {
        throw error;
      }
    } finally {
      replyRef.current = null;
      setIsStreaming(false);
    }
  }

  /** Clears the conversation, which brings home back. */
  function startOver() {
    replyRef.current?.abort();
    flushSync(() => setMessages([]));
    document.querySelector<HTMLElement>('.home .composer__input')?.focus();
  }

  /** Whether the question was taken; not while a reply is streaming. */
  function send(question: string): boolean {
    if (replyRef.current) {
      return false;
    }

    ask(question);

    return true;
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

  return (
    <aside
      id="chat"
      className="chat-panel"
      aria-label="Assistant"
      data-open={isChatOpen}
      data-conversing={isConversing}
    >
      <ol
        ref={logRef}
        className="chat-panel__log list-bare"
        data-testid="chat-log"
        aria-live="polite"
      >
        {messages.map((message, index) => (
          <li
            key={index}
            className="chat-panel__message"
            data-role={message.role}
          >
            {message.content}
          </li>
        ))}
      </ol>

      <Composer
        inputRef={inputRef}
        label="Ask about my work"
        placeholder="Ask about my work"
        sendLabel="Send"
        busy={isStreaming}
        onSend={send}
      />

      {/* Only shown on home, where the conversation has replaced the page. */}
      <div className="chat-panel__shortcuts">
        <nav aria-label={shortcutsLabel}>
          <ul className="chat-panel__links list-bare">
            {catalog
              .filter(({ isFeatured }) => isFeatured)
              .map(({ href, title }) => (
                <li key={href}>
                  <a
                    className="chat-panel__shortcut"
                    href={href}
                  >
                    {title}
                  </a>
                </li>
              ))}
          </ul>
        </nav>

        <button
          type="button"
          className="chat-panel__shortcut"
          onClick={startOver}
        >
          {startOverLabel}
        </button>
      </div>
    </aside>
  );
}
