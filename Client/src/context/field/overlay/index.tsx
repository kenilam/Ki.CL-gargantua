import React, { useCallback, useRef, type PropsWithChildren } from 'react';

// Libraries
import classNames from 'classnames';

// Hooks
import { useResizeObserver } from 'design/hooks';
import { useField } from 'gargantua/context/field/use-field';
import { useCopy } from './use-copy';

/** For a browser without HTML-in-Canvas: the words lie over the canvas and hide while their grains are out. */
const Overlay: React.FunctionComponent<
  PropsWithChildren<{ chapters?: React.ReactNode[] }>
> = ({ chapters = [], children }) => {
  const { node, rect } = useResizeObserver<HTMLCanvasElement>();
  const words = useRef<HTMLDivElement>(null);
  const told = useRef<HTMLDivElement>(null);
  const onLoose = useCallback((loose: boolean) => {
    words.current?.style.setProperty('opacity', loose ? '0' : '1');
  }, []);
  const { chapter, field } = useField({
    canvas: node.current,
    height: rect?.height ?? 0,
    onLoose,
    width: rect?.width ?? 0,
  });

  useCopy({ canvas: node.current, field, rect, words });
  useCopy({
    canvas: node.current,
    chapter,
    field,
    rect,
    words: told,
  });

  return (
    <>
      <canvas
        aria-hidden
        className={classNames(
          'kicl-block-size-full',
          'kicl-inline-size-full',
          'kicl-inset-0',
          'kicl-position-absolute'
        )}
        ref={node}
      />
      <div
        className={classNames(
          'kicl-block-size-full',
          'kicl-inline-size-full',
          'kicl-inset-0',
          'kicl-position-absolute'
        )}
        ref={words}
      >
        {children}
      </div>
      {/* Only the canvas shows these, so they can't be seen twice. */}
      {chapters.map((words, index) => {
        return (
          <div
            className={classNames(
              'kicl-block-size-full',
              'kicl-inline-size-full',
              'kicl-inset-0',
              'kicl-opacity-0',
              'kicl-pointer-events-none',
              'kicl-position-absolute'
            )}
            key={index}
            ref={index === chapter ? told : undefined}
          >
            {words}
          </div>
        );
      })}
    </>
  );
};

export { Overlay };
