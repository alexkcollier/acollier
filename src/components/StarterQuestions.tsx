import './StarterQuestions.css';

interface Props {
  questions: readonly string[];
  onAsk: (question: string) => void;
}

/** Questions to press instead of typing one, on home and in an empty chat. */
export default function StarterQuestions({ questions, onAsk }: Props) {
  return (
    <ul className="starter-questions list-bare">
      {questions.map((question) => (
        <li key={question}>
          <button
            type="button"
            className="starter-questions__question"
            onClick={() => onAsk(question)}
          >
            <svg
              className="starter-questions__arrow"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              {/* Lucide `arrow-right` */}
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
            {question}
          </button>
        </li>
      ))}
    </ul>
  );
}
