import { Popover } from '@base-ui/react/popover';
import { useEffect, useState } from 'react';
import './ReadingCompanion.css';

export interface Section {
  id: string;
  title: string;
}

interface Props {
  sections: Section[];
  /** "Section {current} of {total}" */
  sectionProgress: string;
  /** Label for the section list, and for the trigger before the first section. */
  sectionsLabel: string;
}

/** Headings count as the current section once they reach this far down the viewport. */
const ACTIVE_LINE = 0.2;
const RING_RADIUS = 7;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

/**
 * On wide screens the layout's `.content` scrolls; on narrow ones the
 * window does. Use whichever actually scrolls.
 */
function scrollProgress(content: Element | null): number {
  if (content && content.scrollHeight > content.clientHeight) {
    const range = content.scrollHeight - content.clientHeight;

    return range > 0 ? content.scrollTop / range : 0;
  }

  const range = document.documentElement.scrollHeight - innerHeight;

  return range > 0 ? scrollY / range : 0;
}

/** The last section whose heading has passed the active line, or -1. */
function activeSection(sections: Section[]): number {
  const line = innerHeight * ACTIVE_LINE;

  return sections.reduce((active, { id }, index) => {
    const top = document.getElementById(id)?.getBoundingClientRect().top;

    return top !== undefined && top <= line ? index : active;
  }, -1);
}

/**
 * The navbar pill's reading aid on long reads: a ring that fills as you
 * read, the current section, and a menu of every section.
 */
export default function ReadingCompanion({
  sections,
  sectionProgress,
  sectionsLabel,
}: Props) {
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const content = document.querySelector('.content');
    let frame = 0;

    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setProgress(scrollProgress(content));
        setActive(activeSection(sections));
      });
    };

    content?.addEventListener('scroll', update, { passive: true });
    addEventListener('scroll', update, { passive: true });
    update();

    return () => {
      cancelAnimationFrame(frame);
      content?.removeEventListener('scroll', update);
      removeEventListener('scroll', update);
    };
  }, [sections]);

  const current = sections[active];
  const position = sectionProgress
    .replace('{current}', String(Math.max(active + 1, 1)))
    .replace('{total}', String(sections.length));

  return (
    <Popover.Root
      open={open}
      onOpenChange={setOpen}
    >
      <Popover.Trigger
        className="reading-companion"
        aria-label={`${sectionsLabel}: ${position}${current ? `, ${current.title}` : ''}`}
      >
        <svg
          className="reading-companion__ring"
          viewBox="0 0 18 18"
          aria-hidden="true"
        >
          <circle
            className="reading-companion__track"
            cx="9"
            cy="9"
            r={RING_RADIUS}
          />
          <circle
            className="reading-companion__fill"
            cx="9"
            cy="9"
            r={RING_RADIUS}
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - progress)}
          />
        </svg>

        <span
          className="reading-companion__count"
          aria-hidden="true"
        >
          {Math.max(active + 1, 1)}/{sections.length}
        </span>

        <span
          className="reading-companion__title"
          aria-hidden="true"
        >
          {current?.title ?? sectionsLabel}
        </span>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner
          className="reading-companion__positioner"
          side="bottom"
          sideOffset={16}
        >
          <Popover.Popup className="reading-companion__popup">
            <Popover.Title className="visually-hidden">
              {sectionsLabel}
            </Popover.Title>

            <ol className="reading-companion__list list-bare">
              {sections.map(({ id, title }, index) => (
                <li key={id}>
                  <a
                    className="reading-companion__link"
                    href={`#${id}`}
                    aria-current={index === active ? 'location' : 'false'}
                    onClick={() => setOpen(false)}
                  >
                    {title}
                  </a>
                </li>
              ))}
            </ol>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
