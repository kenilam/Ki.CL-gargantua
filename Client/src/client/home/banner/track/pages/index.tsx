import React from 'react';

// Libraries
import classNames from 'classnames';

// Components
import { PageIndicator } from 'design/components';

// Hooks
import { useTranslation } from 'design/hooks';

// Context
import { STOPS, useChapter } from 'gargantua/context';

// Styles
import './styles.scss';

// Constants
import {
  CLASS_NAME,
  START,
} from 'gargantua/client/home/banner/track/constants';

/** A dot for the start and each chapter. With less motion there are only two pictures, so it's hidden. */
const Pages: React.FunctionComponent = () => {
  const { t } = useTranslation('gargantua');
  const current = useChapter() ?? START;

  return (
    <PageIndicator
      aria-label={t('chapters')}
      className={classNames(
        `${CLASS_NAME}__pages`,
        'kicl-print-hidden',
        'kicl-visibility-hidden-reduced-motion'
      )}
      current={current}
      pages={[
        { id: START, label: t(START) },
        ...STOPS.map(({ id }) => {
          return { id, label: t(id) };
        }),
      ]}
      sticky
    />
  );
};

export { Pages };
