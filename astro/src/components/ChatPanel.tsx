import { navigate } from 'astro:transitions/client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { getAgentState, setFocus } from '../lib/agent-store';
import {
  streamReply,
  type AgentAction,
  type CatalogEntry,
  type ChatMessage,
} from '../lib/mock-agent';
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
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const logRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
      setInput((event as CustomEvent<string>).detail);
      inputRef.current?.focus();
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

    setInput('');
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

  function send(event: FormEvent) {
    event.preventDefault();
    ask(input);
  }

  // `chat:send` (starter prompts) asks straight away. The listener reads the
  // latest `ask` through a ref, so it never sends with stale history.
  const askRef = useRef(ask);
  askRef.current = ask;

  useEffect(() => {
    const sendFromPage = (event: Event) =>
      askRef.current((event as CustomEvent<string>).detail);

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

      <form
        className="chat-panel__form"
        onSubmit={send}
      >
        <label
          className="visually-hidden"
          htmlFor="chat-input"
        >
          Ask about my work
        </label>
        <input
          ref={inputRef}
          id="chat-input"
          className="chat-panel__input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask about my work"
          autoComplete="off"
        />
        <button
          type="submit"
          className="chat-panel__button"
          disabled={isStreaming}
          data-streaming={isStreaming}
        >
          Send
        </button>
      </form>
    </aside>
  );
}
