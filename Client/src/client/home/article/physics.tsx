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

/** What follows the equations, and what is drawn by eye. */
const Physics: React.FunctionComponent = () => {
  const { t } = useTranslation('gargantua');

  return (
    <Section title={t('article.physics.title')}>
      <Paragraph>{t('article.physics.follows')}</Paragraph>
      <Code language='javascript'>{snippets.ORBIT}</Code>
      <Paragraph>{t('article.physics.eye')}</Paragraph>
      <Paragraph>{t('article.physics.time')}</Paragraph>
    </Section>
  );
};

export { Physics };
