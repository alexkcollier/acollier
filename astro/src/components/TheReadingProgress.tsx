import { useEffect, useState } from 'react';
import './TheReadingProgress.css';

/**
 * On wide screens the layout's `.content` is the scroll container; on narrow
 * ones the window is. Listen to both and use whichever actually scrolls.
 */
function readProgress(content: Element | null): number {
  if (content && content.scrollHeight > content.clientHeight) {
    const scrollable = content.scrollHeight - content.clientHeight;

    return scrollable > 0 ? content.scrollTop / scrollable : 0;
  }

  const scrollable = document.documentElement.scrollHeight - window.innerHeight;

  return scrollable > 0 ? window.scrollY / scrollable : 0;
}

export default function TheReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const content = document.querySelector('.content');
    const update = () => setProgress(readProgress(content));

    content?.addEventListener('scroll', update, { passive: true });
    window.addEventListener('scroll', update, { passive: true });
    update();

    return () => {
      content?.removeEventListener('scroll', update);
      window.removeEventListener('scroll', update);
    };
  }, []);

  return (
    <div
      className="reading-progress"
      style={{ transform: `scaleX(${progress})` }}
    />
  );
}
