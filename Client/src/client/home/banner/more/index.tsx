import React from 'react';

// Components
import { MoreLink } from 'design/components';

// Hooks
import { useTranslation } from 'design/hooks';

// Constants
import { ARTICLE_ID } from 'gargantua/client/home/constants';

/** A chevron past the whole experience, down to the article. */
const More: React.FunctionComponent = () => {
  const { t } = useTranslation('gargantua');

  return (
    <MoreLink
      className='kicl-margin-block-start'
      label={t('title', { context: 'how_it_was_made' })}
      to={`#${ARTICLE_ID}`}
    />
  );
};

export { More };
