import React from 'react';

// Hooks
import { useTranslation } from 'design/hooks';

// Partials
import {
  Code,
  Paragraph,
  Section,
} from 'gargantua/client/home/article/context';

// Constants
import * as snippets from './snippets';

/** Miller's Planet, its size and its orbit. */
const Planet: React.FunctionComponent = () => {
  const { t } = useTranslation('gargantua');

  return (
    <Section title={t('article.planet.title')}>
      <Paragraph>{t('article.planet.size')}</Paragraph>
      <Code language='javascript'>{snippets.SIZE}</Code>
      <Paragraph>{t('article.planet.orbit')}</Paragraph>
      <Paragraph>{t('article.planet.film')}</Paragraph>
    </Section>
  );
};

export { Planet };
