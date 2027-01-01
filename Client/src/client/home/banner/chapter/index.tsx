import React from 'react';

// Libraries
import classNames from 'classnames';

// Components
import { Heading, Layout, Text } from 'design/components';

type Props = {
  description: string;
  title: string;
};

/** What the grains spell while a part of the story plays. */
const Chapter: React.FunctionComponent<Props> = ({ description, title }) => {
  return (
    <Layout alignContent='end' autoFlow='row' gap='narrow' justifyItems='start'>
      <div
        className={classNames(
          'kicl-block-size-full',
          'kicl-padding-block-frame',
          'kicl-padding-inline-frame-columns-12'
        )}
      >
        <Heading dense is='h2' lookLike='display'>
          {title}
        </Heading>
        <Text className='kicl-max-inline-size-columns-8' dense is='p'>
          {description}
        </Text>
      </div>
    </Layout>
  );
};

export { Chapter };
