import React from 'react';

// Libraries
import classNames from 'classnames';

// Context
import { Field, FieldProvider } from 'gargantua/context';

/**
 * The start of the story without its words, on its own dark background: dust that drifts in waves. With `motion`, it
 * goes on drifting and turns a little with the mouse. Without, the picture holds still, and it goes on from there when
 * `motion` comes back.
 */
const Preview: React.FunctionComponent<{ motion?: boolean }> = ({
  motion = false,
}) => {
  return (
    <FieldProvider preview still={!motion}>
      <div
        className={classNames(
          'kicl--theme--dark',
          'kicl-background-color-grey-950',
          'kicl-inset-0',
          'kicl-position-absolute'
        )}
      >
        <Field />
      </div>
    </FieldProvider>
  );
};

export { Preview };
