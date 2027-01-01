import React from 'react';

// Libraries
import classNames from 'classnames';

// Context
import { STOPS } from 'gargantua/context';

// Hooks
import { useInView } from 'design/hooks';

// Styles
import './styles.scss';

// Constants
import {
  CLASS_NAME as TRACK,
  START,
} from 'gargantua/client/home/banner/track/constants';

const CLASS_NAME = `${TRACK}__stop`;

/**
 * The end of the track counts as seen from a pixel before the last chapter's stop, and from then on. Snapping is off
 * there, so the page scrolls freely into the article. Left on, it pulls a light scroll back, and in Safari it throws
 * the article, which is taller than the window, back to the last chapter.
 */
const ARRIVED = '1000000px 0px 1px';

/**
 * Where the scroll comes to rest. The picture stays in view throughout, so no chapter has a place of its own in the
 * page. These mark them, as snap points and as what the dots link to.
 */
const Stops: React.FunctionComponent = () => {
  const { inView: arrived, ref: end } = useInView<HTMLDivElement>({
    rootMargin: ARRIVED,
  });

  return (
    <>
      {[START, ...STOPS].map((id, index) => {
        return (
          <div
            className={classNames(
              CLASS_NAME,
              'kicl-pointer-events-none',
              'kicl-position-absolute',
              'kicl-scroll-snap-align-start',
              { 'kicl-scroll-snap-page': !arrived }
            )}
            id={id}
            key={id}
            style={
              {
                [`--${CLASS_NAME}--share`]: index / STOPS.length,
              } as never
            }
          />
        );
      })}
      <div
        className={classNames(
          'kicl-inset-block-end-0',
          'kicl-position-absolute'
        )}
        ref={end}
      />
    </>
  );
};

export { Stops };
