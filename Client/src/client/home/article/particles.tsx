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

/** The words as grains, and what moves them. */
const Particles: React.FunctionComponent = () => {
  const { t } = useTranslation('gargantua');

  return (
    <Section title={t('article.particles.title')}>
      <Paragraph>{t('article.particles.grains')}</Paragraph>
      <Paragraph>{t('article.particles.fall')}</Paragraph>
      <Code language='javascript'>{snippets.FALL}</Code>
      <Paragraph>{t('article.particles.scroll')}</Paragraph>
      <Paragraph>{t('article.particles.motes')}</Paragraph>
    </Section>
  );
};

export { Particles };
