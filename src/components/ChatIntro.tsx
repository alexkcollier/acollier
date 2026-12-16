import StarterQuestions from './StarterQuestions';
import './ChatIntro.css';

/** What an empty chat says, which depends on the page. */
export interface ChatIntroContent {
  heading: string;
  questions: readonly string[];
}

interface Props extends ChatIntroContent {
  onAsk: (question: string) => void;
}

/** The chat before there's a conversation. */
export default function ChatIntro({ heading, questions, onAsk }: Props) {
  return (
    <div className="chat-intro">
      <h2 className="chat-intro__heading">{heading}</h2>

      <StarterQuestions
        questions={questions}
        onAsk={onAsk}
      />
    </div>
  );
}
