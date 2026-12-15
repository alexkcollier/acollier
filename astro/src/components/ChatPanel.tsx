import { navigate } from 'astro:transitions/client';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  getAgentState,
  setChatOpen,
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
 * The navbar's chat button opens and closes it: a dock beside the page on
 * wide screens, a panel over it on phones.
 */
export default function ChatPanel({ catalog }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const { isChatOpen } = useAgentState();
  const logRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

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

  useEffect(() => {
    saveMessages(messages);

    // Scrolls the log itself; `scrollIntoView` could move the page too.
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, isChatOpen]);

  async function ask(text: string) {
    const question = text.trim();

    if (!question || isStreaming) {
      return;
    }

    const history: ChatMessage[] = [
      ...messages,
      { role: 'user', content: question },
    ];

    setChatOpen(true);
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
      id="chat"
      className="chat-panel"
      aria-label="Assistant"
      data-open={isChatOpen}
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
    </aside>
  );
}
