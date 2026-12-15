export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export interface InteractionParams {
  /** The whole conversation, ending with the visitor's latest message. */
  messages: Message[];
  /** System prompt */
  systemInstruction: string;
  /** The last reply's ID, when Gemini already holds the conversation so far. */
  previousInteractionId?: string;
  /** AbortSignal to cancel request */
  signal?: AbortSignal;
}

export interface InteractionResult {
  /** Throws if the reply fails partway. */
  text: AsyncIterable<string>;
  interactionId: string;
}
