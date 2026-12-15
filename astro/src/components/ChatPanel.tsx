import { navigate } from 'astro:transitions/client';
import { useEffect, useRef, useState } from 'react';
import { getAgentState, setFocus } from '../lib/agent-store';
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
}

const STORAGE_KEY = 'chat-messages';
const OPEN_KEY = 'chat-open';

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

function loadIsOpen(): boolean {
  try {
    return sessionStorage.getItem(OPEN_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveIsOpen(isOpen: boolean) {
  try {
    sessionStorage.setItem(OPEN_KEY, String(isOpen));
  } catch {
    // As above: without storage it just starts closed after a reload.
  }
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
 * On wide screens it rests as a small bar in the corner and opens into a
 * docked panel once there is a conversation to show. Focusing the input
 * doesn't open it: tabbing through a page shouldn't rearrange it.
 */
export default function ChatPanel({ catalog }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const logRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setMessages(loadMessages());
    setIsOpen(loadIsOpen());
  }, []);

  /** Both toggles unmount when used, so focus moves to the input. */
  function toggle(open: boolean) {
    setIsOpen(open);
    saveIsOpen(open);
    inputRef.current?.focus();
  }

  // Pages hand a question over ("Ask about this project") with a
  // `chat:prefill` event; the visitor still decides whether to send it.
  useEffect(() => {
    const prefill = (event: Event) => {
      if (inputRef.current) {
        inputRef.current.value = (event as CustomEvent<string>).detail;
        inputRef.current.focus();
      }
    };

    document.addEventListener('chat:prefill', prefill);

    return () => document.removeEventListener('chat:prefill', prefill);
  }, []);
  useEffect(() => {
    saveMessages(messages);

    // Scrolls the log itself; `scrollIntoView` could move the page too.
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  async function ask(text: string) {
    const question = text.trim();

    if (!question || isStreaming) {
      return;
    }

    const history: ChatMessage[] = [
      ...messages,
      { role: 'user', content: question },
    ];

    setIsOpen(true);
    saveIsOpen(true);
    setIsStreaming(true);
    setMessages([...history, { role: 'assistant', content: '' }]);

    try {
      for await (const agentEvent of streamReply(
        history,
        getAgentState().page,
        catalog,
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
    } finally {
      setIsStreaming(false);
    }
  }

  /** Whether the question was taken; not while a reply is streaming. */
  function send(question: string): boolean {
    if (isStreaming) {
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
      className="chat-panel"
      aria-label="Assistant"
      data-open={isOpen}
    >
      {isOpen && (
        <button
          type="button"
          className="chat-panel__button chat-panel__toggle"
          onClick={() => toggle(false)}
        >
          Close
        </button>
      )}

      {!isOpen && messages.length > 0 && (
        <button
          type="button"
          className="chat-panel__button chat-panel__toggle"
          onClick={() => toggle(true)}
        >
          Show conversation
        </button>
      )}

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
    </aside>
  );
}
