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

/** The words as real elements in a canvas. */
const Html: React.FunctionComponent = () => {
  const { t } = useTranslation('gargantua');

  return (
    <Section title={t('article.html.title')}>
      <Paragraph>{t('article.html.canvas')}</Paragraph>
      <Code language='markup'>{snippets.HTML}</Code>
      <Code language='javascript'>{snippets.PICTURE}</Code>
      <Paragraph>{t('article.html.reader')}</Paragraph>
    </Section>
  );
};

export { Html };
