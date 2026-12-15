import { setChatOpen, useAgentState } from '../lib/agent-store';

interface Props {
  label: string;
}

/** The navbar's chat button. Styled by `TheNavbar.css`. */
export default function ChatToggle({ label }: Props) {
  const { isChatOpen } = useAgentState();

  return (
    <button
      type="button"
      className="navbar__button"
      aria-controls="chat"
      aria-expanded={isChatOpen}
      aria-label={label}
      onClick={() =>
        isChatOpen
          ? setChatOpen(false)
          : // The panel opens itself, so that it can focus its input.
            document.dispatchEvent(new CustomEvent('chat:open'))
      }
    >
      <svg
        className="navbar__icon"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        {/* Lucide `message-circle` */}
        <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092a10 10 0 1 0-4.777-4.719" />
      </svg>
    </button>
  );
}
