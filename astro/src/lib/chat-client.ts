/** Talks to the chat function, and keeps the conversation for the tab. */

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  /** Why a reply is incomplete. `tooLong` can't be retried. */
  problem?: 'stopped' | 'failed' | 'tooFast' | 'tooLong';
}

export interface Conversation {
  messages: ChatMessage[];
  /**
   * The last reply's ID. The server continues from it, so it's only kept while
   * the conversation here matches the one it names: an unfinished reply clears
   * it, and the next question starts over from the messages themselves.
   */
  interactionId?: string;
}

/** Where the visitor is; see `PageContext` in the chat function. */
export interface ChatContext {
  path: string;
  title: string;
  reference?: string;
  section?: string;
  language?: string;
}

/** The same limits as the chat function's `chat-request.mts`. */
export const limits = {
  messages: 60,
  questionLength: 2_000,
} as const;

const ENDPOINT = '/api/chat';
const STORAGE_KEY = 'chat';

export class TooLongError extends Error {}

/** Netlify's rate limit, set in the chat function. */
export class TooFastError extends Error {}

/** Asks for a reply to the last message. Throws if it fails, even partway. */
export async function requestReply(
  { messages, interactionId }: Conversation,
  context: ChatContext,
  signal: AbortSignal,
): Promise<{ text: AsyncIterable<string>; interactionId?: string }> {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      // A reply that failed before it began has nothing to say.
      messages: messages
        .filter(({ content }) => content)
        .map(({ role, content }) => ({ role, content })),
      interactionId,
      context,
    }),
    signal,
  });

  if (response.status === 413) {
    throw new TooLongError();
  }

  if (response.status === 429) {
    throw new TooFastError();
  }

  if (!response.ok || !response.body) {
    throw new Error(`The chat answered ${response.status}.`);
  }

  return {
    text: readText(response.body),
    interactionId: response.headers.get('X-Interaction-Id') || undefined,
  };
}

async function* readText(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let chunk = await reader.read();

  while (!chunk.done) {
    // Characters can be split between chunks, which `stream` allows for.
    yield decoder.decode(chunk.value, { stream: true });
    chunk = await reader.read();
  }
}

export function loadConversation(): Conversation {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');

    return Array.isArray(saved?.messages) ? saved : { messages: [] };
  } catch {
    return { messages: [] };
  }
}

export function saveConversation(conversation: Conversation) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(conversation));
  } catch {
    // Storage unavailable (private mode, blocked); the chat still works.
  }
}
