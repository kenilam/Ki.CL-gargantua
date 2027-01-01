import React from 'react';

// Components
import { Layout } from 'design/components';

// Partials
import { Article } from './article';
import { Banner } from './banner';

const Contents: React.FunctionComponent = () => {
  return (
    <Layout autoFlow='row' gap='none'>
      <article className='kicl-inline-size-full'>
        <Banner />
        <Article />
      </article>
    </Layout>
  );
};

export { Contents };
