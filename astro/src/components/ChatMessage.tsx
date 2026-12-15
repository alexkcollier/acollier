import type { ChatMessage as Message } from '../lib/chat-client';
import type { SiteMap } from '../lib/references';
import ReplyText from './ReplyText';
import './ChatMessage.css';

export interface ChatMessageLabels {
  you: string;
  assistant: string;
  thinking: string;
  retry: string;
  problems: Record<NonNullable<Message['problem']>, string>;
}

interface Props {
  message: Message;
  site: SiteMap;
  labels: ChatMessageLabels;
  /** This reply is still arriving. */
  isArriving: boolean;
  /** Only the last reply can be asked for again. */
  onRetry?: () => void;
}

export default function ChatMessage({
  message: { role, content, problem },
  site,
  labels,
  isArriving,
  onRetry,
}: Props) {
  return (
    <li
      className="chat-message"
      data-role={role}
    >
      <span className="visually-hidden">
        {role === 'user' ? labels.you : labels.assistant}
      </span>

      {role === 'user' && content}

      {role === 'assistant' && content && (
        <ReplyText
          markdown={content}
          site={site}
          isPartial={isArriving}
        />
      )}

      {isArriving && !content && (
        <p className="chat-message__status">{labels.thinking}</p>
      )}

      {problem && !isArriving && (
        <p className="chat-message__status">
          {labels.problems[problem]}
          {onRetry && problem !== 'tooLong' && (
            <button
              type="button"
              className="chat-message__retry"
              onClick={onRetry}
            >
              {labels.retry}
            </button>
          )}
        </p>
      )}
    </li>
  );
}
