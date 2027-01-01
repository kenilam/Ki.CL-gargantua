import React from 'react';

// Libraries
import classNames from 'classnames';

// Context
import { STOPS } from 'gargantua/context';

// Hooks
import { useRested } from './use-rested';

// Styles
import './styles.scss';

// Constants
import {
  CLASS_NAME as TRACK,
  START,
} from 'gargantua/client/home/banner/track/constants';

const CLASS_NAME = `${TRACK}__stop`;

/**
 * Where the scroll comes to rest. The picture stays in view throughout, so no chapter has a place of its own in the
 * page. These mark them, as snap points and as what the dots link to.
 */
const Stops: React.FunctionComponent = () => {
  const rested = useRested();

  return [{ id: START, share: 0 }, ...STOPS].map(({ id, share }) => {
    return (
      <div
        className={classNames(
          CLASS_NAME,
          'kicl-pointer-events-none',
          'kicl-position-absolute',
          { 'kicl-scroll-snap-align-start': id !== rested }
        )}
        id={id}
        key={id}
        style={{ [`--${CLASS_NAME}--share`]: share } as never}
      />
    );
  });
};

export { Stops };
