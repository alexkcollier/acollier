import type {
  InteractionParams,
  InteractionResult,
} from '../types/interaction.mts';

export async function createInteraction(
  params: InteractionParams,
): Promise<InteractionResult> {
  if (process.env.LOCAL_LLM_PROVIDER === 'ollama') {
    const { createOllamaInteraction } = await import('./ollama.mts');
    return createOllamaInteraction(params);
  }

  if (process.env.LOCAL_LLM_PROVIDER === 'mock') {
    const { createMockInteraction } = await import('./mock.mts');
    return createMockInteraction(params);
  }

  const { createGeminiInteraction } = await import('./gemini.mts');
  return createGeminiInteraction(params);
}
