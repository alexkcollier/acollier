import { GoogleGenAI, type Interactions } from '@google/genai';
import { reportError } from './../sentry.mts';
import type {
  InteractionParams,
  InteractionResult,
  Message,
} from '../types/interaction.mts';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/** The conversation as Gemini's own steps, for when it doesn't hold it. */
function toSteps(messages: Message[]): Interactions.Step[] {
  return messages.map(({ role, content }) => ({
    type: role === 'user' ? 'user_input' : 'model_output',
    content: [{ type: 'text', text: content }],
  }));
}

/**
 * Starts a reply and waits for its first event, which carries its ID: the
 * response's headers need it before any text arrives.
 */
async function start(
  input: Interactions.InteractionCreateParamsStreaming['input'],
  systemInstruction: string,
  previousInteractionId?: string,
) {
  const stream = await ai.interactions.create({
    model: process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite',
    input,
    stream: true,
    // Keeps the conversation in AI Studio's logs, and lets the next message
    // continue it by ID.
    store: true,
    system_instruction: systemInstruction,
    generation_config: {
      temperature: 0.3,
      thinking_level: 'low',
    },
    ...(previousInteractionId && {
      previous_interaction_id: previousInteractionId,
    }),
  });

  const reader = stream.getReader();
  const { value: event } = await reader.read();

  if (event?.event_type !== 'interaction.created') {
    reader.cancel().catch(() => {});

    throw new Error(
      event?.event_type === 'error'
        ? `Gemini: ${event.error?.message ?? 'unknown error'}`
        : 'Gemini sent no interaction.',
    );
  }

  return { reader, interactionId: event.interaction.id ?? '' };
}

export async function createGeminiInteraction({
  messages,
  systemInstruction,
  previousInteractionId,
  signal,
}: InteractionParams): Promise<InteractionResult> {
  const latest = messages.at(-1)!.content;
  const startOver = () =>
    start(
      messages.length === 1 ? latest : toSteps(messages),
      systemInstruction,
    );

  // Stored conversations expire. The browser always sends the whole one, so
  // an ID Gemini no longer knows only means starting a new one from it.
  const { reader, interactionId } = previousInteractionId
    ? await start(latest, systemInstruction, previousInteractionId).catch(
        async (error) => {
          await reportError(error, 'chat/gemini/continue');

          return startOver();
        },
      )
    : await startOver();

  async function* readText() {
    const cancel = () => reader.cancel().catch(() => {});

    signal?.addEventListener('abort', cancel, { once: true });

    try {
      let chunk = await reader.read();

      while (!chunk.done) {
        const event = chunk.value;

        if (event.event_type === 'step.delta' && event.delta.type === 'text') {
          yield event.delta.text;
        }

        if (event.event_type === 'error') {
          throw new Error(`Gemini: ${event.error?.message ?? 'unknown error'}`);
        }

        chunk = await reader.read();
      }
    } finally {
      signal?.removeEventListener('abort', cancel);
      cancel();
    }
  }

  return { text: readText(), interactionId };
}
