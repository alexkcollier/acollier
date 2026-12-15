import Composer from './Composer';
import StarterQuestions from './StarterQuestions';

interface Props {
  label: string;
  placeholder: string;
  sendLabel: string;
  /** Says that conversations are logged. */
  note: string;
  questions: readonly string[];
}

/** `ChatPanel` answers, and cancels the event while it is mid-reply. */
const ask = (question: string) =>
  document.dispatchEvent(
    new CustomEvent('chat:send', { cancelable: true, detail: question }),
  );

/** Home's way into the conversation: the composer, and questions to start with. */
export default function HomeAsk({
  label,
  placeholder,
  sendLabel,
  note,
  questions,
}: Props) {
  return (
    <div className="home-ask">
      <Composer
        size="large"
        label={label}
        placeholder={placeholder}
        sendLabel={sendLabel}
        onSend={ask}
      />

      <StarterQuestions
        questions={questions}
        onAsk={ask}
      />

      <p className="home-ask__note">{note}</p>
    </div>
  );
}
