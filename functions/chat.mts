import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ReadableStream } from 'node:stream/web';
import type { Config } from '@netlify/functions';
import { describeContext, parseChatRequest } from './utils/chat-request.mts';
import { createInteraction } from './utils/llm/create-interaction.ts';
import { reportError } from './utils/sentry.mts';

const systemPrompt = readFileSync(
  join(process.cwd(), 'prompts/system-prompt.md'),
  {
    encoding: 'utf8',
  },
);

// For the redesigned site, whose replies link with references. Until the
// content repo builds it everywhere, the original prompt stands in.
// `AGENT_PROMPT_PATH` swaps in a shorter one for small local models.
const agentPromptPath =
  process.env.AGENT_PROMPT_PATH ??
  join(process.cwd(), 'prompts/agent-prompt.md');
const agentPrompt = existsSync(agentPromptPath)
  ? readFileSync(agentPromptPath, { encoding: 'utf8' })
  : systemPrompt;

/**
 * The endpoint is public and every message costs something. Netlify answers 429
 * past the limit. It only limits functions with a path of their own.
 */
export const config: Config = {
  path: '/api/chat',
  rateLimit: {
    windowLimit: 10,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
};

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(null, { status: 405 });
  }

  const request = parseChatRequest(await req.json().catch(() => null));

  if ('status' in request) {
    return new Response(null, { status: request.status });
  }

  const context = describeContext(request);
  const prompt = request.context ? agentPrompt : systemPrompt;

  try {
    const { text, interactionId } = await createInteraction({
      messages: request.messages,
      systemInstruction: context ? `${prompt}\n\n---\n${context}` : prompt,
      previousInteractionId: request.interactionId,
      signal: req.signal,
    });

    const body = ReadableStream.from(encode(text, req.signal));

    // Node's stream type and the global one disagree on paper only.
    return new Response(body as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no',
        'X-Interaction-Id': interactionId,
      },
    });
  } catch (error) {
    await reportError(error, 'chat');

    return new Response(null, { status: 502 });
  }
};

/**
 * The text as bytes. A failure cuts the response off, which is how the browser
 * tells an unfinished reply from a finished one.
 */
async function* encode(text: AsyncIterable<string>, signal: AbortSignal) {
  const encoder = new TextEncoder();

  try {
    for await (const chunk of text) {
      yield encoder.encode(chunk);
    }
  } catch (error) {
    if (!signal.aborted) {
      await reportError(error, 'chat');
    }

    throw error;
  }
}
