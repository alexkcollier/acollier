import Composer from './Composer';

interface Props {
  label: string;
  placeholder: string;
  sendLabel: string;
  prompts: string[];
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
  prompts,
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

      <ul className="home-ask__prompts list-bare">
        {prompts.map((prompt) => (
          <li key={prompt}>
            <button
              type="button"
              className="home-ask__prompt"
              onClick={() => ask(prompt)}
            >
              {prompt}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
