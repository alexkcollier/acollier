import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  limits,
  loadConversation,
  requestReply,
  saveConversation,
  TooFastError,
  TooLongError,
  type ChatContext,
  type ChatMessage,
  type Conversation,
} from './chat-client';

interface Options {
  getContext: () => ChatContext;
  /** Called as a reply grows, with all of it so far. */
  onText: (reply: string) => void;
}

/** Runs the DOM update that shows a new question, and anything around it. */
type Reveal = (update: () => void) => void | Promise<void>;

const replaceLast = (
  { messages, ...rest }: Conversation,
  change: (message: ChatMessage) => ChatMessage,
): Conversation => ({
  ...rest,
  messages: messages.map((message, index) =>
    index === messages.length - 1 ? change(message) : message,
  ),
});

/** Why a request ended early. */
function problemFrom(error: unknown, signal: AbortSignal) {
  if (signal.aborted) {
    return 'stopped';
  }

  if (error instanceof TooFastError) {
    return 'tooFast';
  }

  return error instanceof TooLongError ? 'tooLong' : 'failed';
}

/** The conversation, and everything that can happen to it. */
export function useChat({ getContext, onText }: Options) {
  const [conversation, setConversation] = useState<Conversation>({
    messages: [],
  });
  const [isBusy, setIsBusy] = useState(false);
  /** The reply in progress. Set at once, unlike `isBusy`. */
  const replyRef = useRef<AbortController | null>(null);
  const hasLoadedRef = useRef(false);

  useEffect(() => setConversation(loadConversation()), []);

  useEffect(() => {
    // The first run sees the empty conversation, before the saved one loads.
    if (hasLoadedRef.current) {
      saveConversation(
        // If the page goes away now, the reply won't finish.
        isBusy
          ? replaceLast(conversation, (reply) => ({
              ...reply,
              problem: 'stopped',
            }))
          : conversation,
      );
    }

    hasLoadedRef.current = true;
  }, [conversation, isBusy]);

  /** Gets a reply to `asked`, whose last message is the visitor's. */
  async function reply(asked: Conversation, reveal: Reveal) {
    const request = new AbortController();
    const { signal } = request;
    replyRef.current = request;

    /** Changes the reply, unless the conversation has been cleared since. */
    const update = (change: (conversation: Conversation) => Conversation) => {
      if (replyRef.current === request) {
        setConversation(change);
      }
    };

    try {
      await reveal(() =>
        flushSync(() => {
          setIsBusy(true);
          setConversation({
            messages: [...asked.messages, { role: 'assistant', content: '' }],
          });
        }),
      );

      if (asked.messages.length > limits.messages) {
        throw new TooLongError();
      }

      const { text, interactionId } = await requestReply(
        asked,
        getContext(),
        signal,
      );
      let content = '';

      for await (const chunk of text) {
        signal.throwIfAborted();
        content += chunk;
        update((current) =>
          replaceLast(current, (message) => ({ ...message, content })),
        );
        onText(content);
      }

      if (!content.trim()) {
        throw new Error('The reply was empty.');
      }

      update((current) => ({ ...current, interactionId }));
    } catch (error) {
      const problem = problemFrom(error, signal);

      update((current) =>
        replaceLast(current, (message) => ({ ...message, problem })),
      );
    } finally {
      if (replyRef.current === request) {
        replyRef.current = null;
        setIsBusy(false);
      }
    }
  }

  /** Whether the question was taken; not while a reply is arriving. */
  function ask(question: string, reveal: Reveal = (update) => update()) {
    const content = question.trim();

    if (!content || replyRef.current) {
      return false;
    }

    reply(
      {
        ...conversation,
        messages: [...conversation.messages, { role: 'user', content }],
      },
      reveal,
    );

    return true;
  }

  /** Asks the last question again, replacing its unfinished reply. */
  function retry() {
    if (!replyRef.current) {
      reply({ messages: conversation.messages.slice(0, -1) }, (update) =>
        update(),
      );
    }
  }

  function stop() {
    replyRef.current?.abort();
  }

  function clear() {
    const request = replyRef.current;

    // Let go of first, so that stopping it changes nothing.
    replyRef.current = null;
    request?.abort();
    setIsBusy(false);
    setConversation({ messages: [] });
  }

  return {
    messages: conversation.messages,
    isBusy,
    ask,
    retry,
    stop,
    clear,
  };
}
