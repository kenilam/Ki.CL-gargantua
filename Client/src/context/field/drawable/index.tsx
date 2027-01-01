import React, { useRef, type PropsWithChildren } from 'react';

// Libraries
import classNames from 'classnames';

// Hooks
import { useResizeObserver } from 'design/hooks';
import { useField } from 'gargantua/context/field/use-field';
import { usePaint } from './use-paint';

/** The words are real elements inside the canvas, so a screen reader still reads them while they're grains. */
const Drawable: React.FunctionComponent<
  PropsWithChildren<{ chapters?: React.ReactNode[] }>
> = ({ chapters = [], children }) => {
  const { node, rect } = useResizeObserver<HTMLCanvasElement>();
  const words = useRef<HTMLDivElement>(null);
  const told = useRef<HTMLDivElement>(null);
  const size = { height: rect?.height ?? 0, width: rect?.width ?? 0 };
  const { chapter, field } = useField({ canvas: node.current, ...size });

  usePaint({ canvas: node.current, chapter, field, told, words, ...size });

  return (
    <canvas
      className={classNames(
        'kicl-block-size-full',
        'kicl-inline-size-full',
        'kicl-inset-0',
        'kicl-position-absolute'
      )}
      content='drawable'
      ref={node}
    >
      <div
        className={classNames('kicl-block-size-full', 'kicl-inline-size-full')}
        drawable=''
        ref={words}
      >
        {children}
      </div>
      {chapters.map((words, index) => {
        return (
          <div
            className={classNames(
              'kicl-block-size-full',
              'kicl-inline-size-full',
              'kicl-inset-0',
              'kicl-pointer-events-none',
              'kicl-position-absolute'
            )}
            drawable=''
            key={index}
            ref={index === chapter ? told : undefined}
          >
            {words}
          </div>
        );
      })}
    </canvas>
  );
};

export { Drawable };
