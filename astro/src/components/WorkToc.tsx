import { useEffect, useRef, useState } from 'react';
import './WorkToc.css';

export interface TocLink {
  id: string;
  text: string;
}

interface Props {
  links: TocLink[];
}

/**
 * Desktop table of contents with a scrollspy. The Nuxt version's mobile
 * bottom sheet is not ported yet.
 */
export default function WorkToc({ links }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  // A click scrolls past headings; ignore the observer until it settles.
  const isClickScrolling = useRef(false);
  const clickTimeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);

        if (visible && !isClickScrolling.current) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: '0px 0px -80% 0px' },
    );

    links
      .map(({ id }) => document.getElementById(id))
      .filter((el) => el !== null)
      .forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
      clearTimeout(clickTimeout.current);
    };
  }, [links]);

  function onLinkClick(id: string) {
    setActiveId(id);
    isClickScrolling.current = true;
    clearTimeout(clickTimeout.current);
    clickTimeout.current = setTimeout(
      () => (isClickScrolling.current = false),
      1000,
    );
  }

  return (
    <nav className="toc__desktop">
      <ul className="toc__list list-bare">
        {links.map(({ id, text }) => (
          <li
            key={id}
            className="toc__item"
          >
            <a
              href={`#${id}`}
              className="toc__link"
              aria-current={activeId === id ? 'location' : 'false'}
              onClick={() => onLinkClick(id)}
            >
              {text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
