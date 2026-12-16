import { setTimeout as sleep } from 'node:timers/promises';
import type {
  InteractionParams,
  InteractionResult,
} from '../types/interaction.mts';

/**
 * Canned replies, streamed a word at a time, for the browser tests
 * (`LOCAL_LLM_PROVIDER=mock`). The first pattern the question matches wins.
 */
const replies: [RegExp, (params: InteractionParams) => string][] = [
  [
    /where am i/i,
    ({ systemInstruction }) =>
      systemInstruction.split('\n---\n').at(-1)!.replaceAll('\n', ' ').trim(),
  ],
  [
    /how many/i,
    ({ messages, previousInteractionId }) =>
      `I can see ${messages.length} messages. Continuing from ${previousInteractionId ?? 'nothing'}.`,
  ],
  [
    /^open schedio/i,
    () =>
      `Opening [how Schedio turned out](open:work:schedio#outcome). ${'This keeps streaming while the page changes. '.repeat(4)}`,
  ],
  [
    /format/i,
    () =>
      [
        'A **bold** claim with `code`, and a list:',
        '- [Schedio](work:schedio)\n- [Its outcome](work:schedio#outcome)\n- [The contact form](page:contact)',
        'These should be plain: [made up](work:nope), [a site](https://example.com), [script](javascript:alert(1)) and <b>tags</b>.',
        'This keeps its page: [odd section](work:schedio#nope).',
      ].join('\n\n'),
  ],
  [/long/i, () => 'One more paragraph to scroll past.\n\n'.repeat(30)],
  [
    /./,
    () =>
      'There are several to pick from, such as [Focus Recommendations](work:focus-recommendations). Ask about one by name and I will tell you more.',
  ],
];

export async function createMockInteraction(
  params: InteractionParams,
): Promise<InteractionResult> {
  const { messages, signal } = params;
  const question = messages.at(-1)!.content;

  if (/fail now/i.test(question)) {
    throw new Error('Mock failure');
  }

  const [, reply] = replies.find(([pattern]) => pattern.test(question))!;

  async function* readText() {
    for (const word of reply(params).split(/(?<=\s)/)) {
      await sleep(25, undefined, { signal });
      yield word;

      if (/fail midway/i.test(question)) {
        throw new Error('Mock failure, midway');
      }
    }
  }

  return { text: readText(), interactionId: `mock-${messages.length}` };
}
