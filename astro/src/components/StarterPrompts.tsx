import './StarterPrompts.css';

interface Props {
  prompts: string[];
}

/** Questions that start a conversation in one click. */
export default function StarterPrompts({ prompts }: Props) {
  return (
    <ul className="starter-prompts list-bare">
      {prompts.map((prompt) => (
        <li key={prompt}>
          <button
            type="button"
            className="starter-prompts__button"
            onClick={() =>
              document.dispatchEvent(
                new CustomEvent('chat:send', { detail: prompt }),
              )
            }
          >
            {prompt}
          </button>
        </li>
      ))}
    </ul>
  );
}
