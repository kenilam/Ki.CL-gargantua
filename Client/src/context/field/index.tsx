import React, { Suspense, type PropsWithChildren } from 'react';

// Context
import { CHAPTERS } from './chapters';
import { FieldProvider, useFieldContext } from './context';
import { toShare } from './to-target';
import { useChapter } from './use-chapter';

const VERSIONS = {
  drawable: React.lazy(async () => {
    const { Drawable } = await import('./drawable');

    return { default: Drawable };
  }),
  overlay: React.lazy(async () => {
    const { Overlay } = await import('./overlay');

    return { default: Overlay };
  }),
};

const isDrawable = () => {
  const canvas = document.createElement('canvas');

  canvas.setAttribute('content', 'drawable');

  return (
    canvas.content === 'drawable' &&
    'texElementSubImage2D' in WebGL2RenderingContext.prototype
  );
};

type Props = PropsWithChildren<{
  /** The words the grains spell along the way, in the order of `chapters.ts`. */
  chapters?: React.ReactNode[];
}>;

/** The grains, and `children` as the words they're made of. Browsers without HTML-in-Canvas get the words over it. */
const Field: React.FunctionComponent<Props> = ({ children, chapters }) => {
  const Version = VERSIONS[isDrawable() ? 'drawable' : 'overlay'];

  return (
    <Suspense fallback={children}>
      <Version chapters={chapters}>{children}</Version>
    </Suspense>
  );
};

/** Where along the scroll each chapter rests, as a share of it. */
const STOPS = CHAPTERS.map(({ id, rests }) => {
  return { id, share: toShare(rests) };
});

export { Field, FieldProvider, STOPS, useChapter, useFieldContext };
