import React, { useId } from 'react';

// Libraries
import classNames from 'classnames';

// Components
import { Heading, Layout } from 'design/components';

// Hooks
import { useTranslation } from 'design/hooks';

// Partials
import { Paragraph } from './context';
import { Html } from './html';
import { Particles } from './particles';
import { Physics } from './physics';
import { Planet } from './planet';

// Constants
import { ARTICLE_ID } from 'gargantua/client/home/constants';

/** Why it was made and how, under the experience. */
const Article: React.FunctionComponent = () => {
  const { t } = useTranslation('gargantua');
  const id = useId();

  return (
    <Layout autoFlow='row' gap='wide' justifyItems='stretch'>
      <section
        aria-labelledby={id}
        className={classNames(
          'kicl-inline-size-columns-12',
          'kicl-margin-inline-auto',
          'kicl-padding-block-frame',
          'kicl-padding-inline-frame',
          'kicl-scroll-snap-align-start'
        )}
        id={ARTICLE_ID}
      >
        <Layout autoFlow='row' gap='normal'>
          <header>
            <Heading id={id} is='h2' lookLike='display'>
              {t('title', { context: 'how_it_was_made' })}
            </Heading>
            <Paragraph>{t('article.intro.holiday')}</Paragraph>
            <Paragraph>{t('article.intro.explore')}</Paragraph>
            <Paragraph>{t('article.intro.credit')}</Paragraph>
          </header>
        </Layout>
        <Html />
        <Particles />
        <Physics />
        <Planet />
      </section>
    </Layout>
  );
};

export { Article };
