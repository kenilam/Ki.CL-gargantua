import React from 'react';

// Components
import { CodeBlock, type CodeBlockProps } from 'design/components';

// Libraries
import classNames from 'classnames';

/** A few lines of code, as wide as the paragraphs. */
const Code: React.FunctionComponent<
  Pick<CodeBlockProps, 'children' | 'language'>
> = ({ children, language }) => {
  return (
    <CodeBlock
      className={classNames(
        'kicl-max-inline-size-columns-6',
        'kicl-scroll-reveal'
      )}
      language={language}
    >
      {children}
    </CodeBlock>
  );
};

export { Code };
