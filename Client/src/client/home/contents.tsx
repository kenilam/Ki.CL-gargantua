import React from 'react';

// Components
import { Layout } from 'design/components';

// Hooks
import { useHashScroll } from './use-hash-scroll';

// Partials
import { Article } from './article';
import { Banner } from './banner';

const Contents: React.FunctionComponent = () => {
  useHashScroll();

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
