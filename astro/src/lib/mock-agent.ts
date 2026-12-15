import type { PageContext } from './agent-store';

/**
 * A deterministic stand-in for the chat function, for the framework spike.
 * It streams text token by token and emits the actions a real agent would
 * produce as tool calls, so navigation and persistence can be tested
 * without an LLM.
 */

export interface CatalogEntry {
  href: string;
  title: string;
  slug: string;
  /** Offered as a quick link beside home's conversation (D-019). */
  isFeatured: boolean;
  sections: { id: string; title: string }[];
}

export type AgentAction =
  | { type: 'navigate'; href: string; sectionId?: string }
  | { type: 'focus'; sectionId: string };

export type AgentEvent =
  | { type: 'text'; value: string }
  | { type: 'action'; action: AgentAction };

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const TOKEN_DELAY_MS = 45;

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);

    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

function findEntry(text: string, catalog: CatalogEntry[]) {
  const lower = text.toLowerCase();

  return catalog.find(
    ({ slug, title }) =>
      lower.includes(slug.replaceAll('-', ' ')) ||
      lower.includes(title.toLowerCase().split(':')[0].trim()),
  );
}

function findSection(text: string, entry: CatalogEntry) {
  const lower = text.toLowerCase();

  return entry.sections.find(({ title }) =>
    lower.includes(title.toLowerCase()),
  );
}

/** Plans a reply: a script of text chunks and actions, in order. */
function plan(
  question: string,
  page: PageContext | null,
  catalog: CatalogEntry[],
): AgentEvent[] {
  const text = (value: string): AgentEvent => ({ type: 'text', value });
  const entry = findEntry(question, catalog);

  if (entry) {
    const section = findSection(question, entry);

    return [
      text(`Let me take you to ${entry.title}. `),
      {
        type: 'action',
        action: { type: 'navigate', href: entry.href, sectionId: section?.id },
      },
      text(
        section
          ? `I've highlighted the "${section.title}" section. `
          : `It covers ${entry.sections.map((s) => s.title).join(', ')}. `,
      ),
      text(
        'This reply keeps streaming while the page changes underneath it, which is the point of the spike. '.repeat(
          2,
        ),
      ),
    ];
  }

  if (/where am i|this page|what am i (reading|looking at)/i.test(question)) {
    return [
      text(
        page
          ? `You're on "${page.title}" (${page.kind})${page.sectionTitle ? `, reading "${page.sectionTitle}"` : ''}. `
          : "I don't know which page you're on yet. ",
      ),
    ];
  }

  return [
    text('I can show you any of these: '),
    text(`${catalog.map(({ title }) => title).join('; ')}. `),
    text('Ask about one by name and I will open it.'),
  ];
}

/** Streams a reply. Text arrives a word at a time; actions arrive in place. */
export async function* streamReply(
  messages: ChatMessage[],
  page: PageContext | null,
  catalog: CatalogEntry[],
  signal?: AbortSignal,
): AsyncGenerator<AgentEvent> {
  const question = messages.at(-1)?.content ?? '';

  for (const event of plan(question, page, catalog)) {
    if (event.type === 'action') {
      yield event;
      continue;
    }

    for (const word of event.value.split(/(?<= )/)) {
      await sleep(TOKEN_DELAY_MS, signal);
      yield { type: 'text', value: word };
    }
  }
}
