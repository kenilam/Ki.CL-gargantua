import React, { type PropsWithChildren } from 'react';

// Libraries
import classNames from 'classnames';

// Context
import { useFieldContext } from 'gargantua/context';

// Partials
import { Pages } from './pages';
import { Stops } from './stops';

// Styles
import './styles.scss';

// Constants
import { CLASS_NAME } from './constants';

/** Several screens to scroll through while its contents stay in view. It's dark in both themes, since the story is of light in the dark. */
const Track: React.FunctionComponent<PropsWithChildren> = ({ children }) => {
  const { track } = useFieldContext();

  return (
    <section
      className={classNames(
        CLASS_NAME,
        'kicl--theme--dark',
        'kicl-position-relative'
      )}
      ref={track}
    >
      <div className={`${CLASS_NAME}__stage`}>{children}</div>
      <Stops />
      <Pages />
    </section>
  );
};

export { Track };
