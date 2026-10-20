import './AskAboutProject.css';

interface Props {
  label: string;
  /** The question to put in the chat input. */
  prompt: string;
}

/** Hands a case study over to the chat: prefills the input and focuses it. */
export default function AskAboutProject({ label, prompt }: Props) {
  return (
    <button
      type="button"
      className="ask-about-project"
      onClick={() =>
        document.dispatchEvent(
          new CustomEvent('chat:prefill', { detail: prompt }),
        )
      }
    >
      {label}
    </button>
  );
}
