import React from 'react';

// Libraries
import classNames from 'classnames';

// Components
import { Heading, Layout, Text } from 'design/components';

// Hooks
import { useTranslation } from 'design/hooks';

// Partials
import { Back } from 'gargantua/client/back';
import { More } from 'gargantua/client/home/banner/more';

const Words: React.FunctionComponent = () => {
  const { t } = useTranslation('gargantua');

  return (
    <Layout alignContent='end' autoFlow='row' gap='narrow' justifyItems='start'>
      <header
        className={classNames(
          'kicl-block-size-full',
          'kicl-padding-block-frame',
          'kicl-padding-inline-frame-columns-12'
        )}
      >
        <Back />
        <Heading dense is='h1' lookLike='display'>
          {t('experiment')}
        </Heading>
        <Text className='kicl-max-inline-size-columns-8' dense is='p'>
          {t('description')}
        </Text>
        <More />
      </header>
    </Layout>
  );
};

export { Words };
