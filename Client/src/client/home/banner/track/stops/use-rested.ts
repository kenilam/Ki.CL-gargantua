import { useEffect, useState } from 'react';

// Context
import { useFieldContext } from 'gargantua/context';

// Constants
import {
  CLASS_NAME,
  START,
} from 'gargantua/client/home/banner/track/constants';

/** How close to a stop counts as on it, in pixels. */
const ON = 2;

/**
 * The stop the scroll last came to rest on, until it's a whole screen away. A snap point pulls back anyone who leaves
 * it slowly, so this one is switched off.
 */
const useRested = () => {
  const { track } = useFieldContext();
  const [rested, setRested] = useState<string | undefined>(START);

  useEffect(() => {
    const read = () => {
      const stops = Array.from(
        track.current?.querySelectorAll(`.${CLASS_NAME}__stop`) ?? [],
        (stop) => {
          return {
            away: Math.abs(stop.getBoundingClientRect().top),
            id: stop.id,
          };
        }
      );
      const on = stops.find(({ away }) => {
        return away <= ON;
      });

      setRested((last) => {
        const left = stops.some(({ away, id }) => {
          return id === last && away > window.innerHeight;
        });

        return on?.id ?? (left ? undefined : last);
      });
    };

    window.addEventListener('scrollend', read);

    return () => {
      window.removeEventListener('scrollend', read);
    };
  }, [track]);

  return rested;
};

export { useRested };
