import React from 'react';

// Libraries
import classNames from 'classnames';

// Context
import { Field, FieldProvider } from 'gargantua/context';

/** The end of the story, on its own dark background: the planet under the hole. With `motion`, both go on turning. */
const Preview: React.FunctionComponent<{ motion?: boolean }> = ({
  motion = false,
}) => {
  return (
    <FieldProvider settled still={!motion}>
      <div
        className={classNames(
          'kicl--theme--dark',
          'kicl-background-color-body',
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
