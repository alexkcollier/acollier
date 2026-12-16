import type { FormEvent, KeyboardEvent, RefObject } from 'react';
import { limits } from '../lib/chat-client';
import './Composer.css';

interface Props {
  label: string;
  placeholder: string;
  sendLabel: string;
  /** Return `false` to keep the text, when the question can't be sent yet. */
  onSend: (question: string) => boolean;
  /** `large` is home's, with the send button on a row of its own. */
  size?: 'regular' | 'large';
  stopLabel?: string;
  /** Set while a reply is arriving; sending gives way to stopping it. */
  onStop?: () => void;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
}

/**
 * The chat's input, the same on home and in the chat panel. Enter sends and
 * Shift+Enter starts a new line. The text lives in the DOM rather than in
 * state, so anything typed before hydration is kept.
 */
export default function Composer({
  label,
  placeholder,
  sendLabel,
  onSend,
  size = 'regular',
  stopLabel,
  onStop,
  inputRef,
}: Props) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const question = String(new FormData(form).get('question')).trim();

    if (question && onSend(question)) {
      form.reset();
    }
  }

  function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter also confirms a composition (accents, IME); that isn't a send.
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form
      className="composer"
      data-size={size}
      onSubmit={submit}
    >
      <textarea
        ref={inputRef}
        className="composer__input"
        name="question"
        rows={1}
        maxLength={limits.questionLength}
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        onKeyDown={sendOnEnter}
      />
      {onStop ? (
        <button
          key="stop"
          type="button"
          className="composer__stop"
          aria-label={stopLabel}
          onClick={onStop}
        >
          {/* Lucide `square`, filled */}
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <rect
              x="6"
              y="6"
              width="12"
              height="12"
              rx="2"
            />
          </svg>
        </button>
      ) : (
        <button
          key="send"
          type="submit"
          className="composer__send"
          aria-label={sendLabel}
        >
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* Lucide `arrow-right`, as on the starter questions */}
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </button>
      )}
    </form>
  );
}
