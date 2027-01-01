import React from 'react';

// Libraries
import classNames from 'classnames';

// Context
import { STOPS } from 'gargantua/context';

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
  return [START, ...STOPS].map((id, index) => {
    return (
      <div
        className={classNames(
          CLASS_NAME,
          'kicl-pointer-events-none',
          'kicl-position-absolute',
          'kicl-scroll-snap-align-start',
          'kicl-scroll-snap-page'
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
  });
};

export { Stops };
