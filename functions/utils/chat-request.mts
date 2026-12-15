import type { Message } from './types/interaction.mts';

/** Where the visitor is, as the redesigned site describes it. */
export interface PageContext {
  path: string;
  title: string;
  /** The page as the assistant links to it, such as `work:schedio`. */
  reference?: string;
  /** The heading they have scrolled to. */
  section?: string;
  /** The language the site is in. */
  language?: string;
}

export interface ChatRequest {
  messages: Message[];
  interactionId?: string;
  /** Sent by the redesigned site, which understands references in replies. */
  context?: PageContext;
  /** Sent by the Nuxt site. */
  currentPath?: string;
}

/**
 * The endpoint is public and every message costs something, so both are
 * capped. The redesigned site's `chat-client.ts` stops visitors before they
 * reach either.
 */
export const limits = {
  messages: 60,
  questionLength: 2_000,
  conversationLength: 100_000,
} as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isMessage = (value: unknown): value is Message =>
  isRecord(value) &&
  (value.role === 'user' || value.role === 'assistant') &&
  typeof value.content === 'string';

/** One short line: this ends up in the system prompt. */
const toLine = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim()
    ? value.replace(/\s+/g, ' ').trim().slice(0, 200)
    : undefined;

function parseContext(value: unknown): PageContext | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  return {
    path: toLine(value.path) ?? '/',
    title: toLine(value.title) ?? '',
    reference: toLine(value.reference),
    section: toLine(value.section),
    language: toLine(value.language),
  };
}

/** The request, or the status to refuse it with. */
export function parseChatRequest(
  body: unknown,
): ChatRequest | { status: number } {
  if (
    !isRecord(body) ||
    !Array.isArray(body.messages) ||
    !body.messages.every(isMessage)
  ) {
    return { status: 400 };
  }

  const messages = body.messages.map(({ role, content }) => ({
    role,
    content,
  }));
  const latest = messages.at(-1);

  if (latest?.role !== 'user' || !latest.content.trim()) {
    return { status: 400 };
  }

  const length = messages.reduce((sum, { content }) => sum + content.length, 0);

  if (
    messages.length > limits.messages ||
    latest.content.length > limits.questionLength ||
    length > limits.conversationLength
  ) {
    return { status: 413 };
  }

  return {
    messages,
    interactionId: toLine(body.interactionId),
    context: parseContext(body.context),
    currentPath: toLine(body.currentPath),
  };
}

/** The visitor's whereabouts, added to the end of the system prompt. */
export function describeContext({ context, currentPath }: ChatRequest): string {
  if (!context) {
    return currentPath ? `The user is currently viewing: ${currentPath}` : '';
  }

  const { path, title, reference, section, language } = context;

  return [
    `The visitor is on the page "${title}" (${reference ?? path}).`,
    section && `They are reading its section "${section}".`,
    '"This", "here" and "this project" mean that page.',
    language &&
      `The site is in ${language}, but reply in the language of their latest message.`,
  ]
    .filter(Boolean)
    .join('\n');
}
