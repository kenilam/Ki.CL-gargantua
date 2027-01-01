import { useEffect, useState } from 'react';

// Context
import { useFieldContext } from './context';

// Utilities
import { CHAPTERS } from './chapters';
import { toTarget } from './to-target';

/** The chapter the page is scrolled to, which stays until the next one begins. Before the first there's none. */
const useChapter = () => {
  const { track } = useFieldContext();
  const [chapter, setChapter] = useState<(typeof CHAPTERS)[number]['id']>();

  useEffect(() => {
    const read = () => {
      const target = toTarget(track.current);

      setChapter(
        CHAPTERS.findLast(({ from }) => {
          return target >= from;
        })?.id
      );
    };

    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);

    return () => {
      window.removeEventListener('scroll', read);
      window.removeEventListener('resize', read);
    };
  }, [track]);

  return chapter;
};

export { useChapter };
