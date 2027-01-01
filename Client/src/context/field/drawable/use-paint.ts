import { useEffect, type RefObject } from 'react';

import type { useField } from 'gargantua/context/field/use-field';

type Props = {
  canvas: HTMLCanvasElement | null;
  chapter: number;
  field: ReturnType<typeof useField>['field'];
  height: number;
  /** The chapter's words. */
  told: RefObject<HTMLElement | null>;
  width: number;
  words: RefObject<HTMLElement | null>;
};

/** Takes the browser's own picture of the words each time they change, and tells it where they're drawn. */
const usePaint = ({
  canvas,
  chapter,
  field,
  height,
  told,
  width,
  words,
}: Props) => {
  useEffect(() => {
    if (!canvas || !height || !width) {
      return;
    }

    const paint = () => {
      const box = canvas.getBoundingClientRect();

      /*
       * The browser scales the picture by the canvas's own size, which follows the page's a moment later. Until it has,
       * the words would come out too small or too tall. This runs again once it has.
       */
      if (
        Math.abs(box.height - height) > 1 ||
        Math.abs(box.width - width) > 1
      ) {
        return;
      }

      const settled = [words.current, told.current].map((element, index) => {
        if (!element) {
          return true;
        }

        const written = field.current?.write(
          (gl) => {
            /* Without this the soft edges of light letters come out solid. */
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
            gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, element);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          },
          index ? chapter : undefined
        );

        canvas.updateElementGeometry(element, {
          canvasTransform: new DOMMatrix(),
        });

        return written;
      });

      if (!settled.every(Boolean)) {
        /* The grains are out, so their homes wait for the next quiet frame. */
        canvas.requestPaint();
      }
    };

    canvas.addEventListener('paint', paint);
    canvas.requestPaint();

    return () => {
      canvas.removeEventListener('paint', paint);
    };
  }, [canvas, chapter, field, height, told, width, words]);
};

export { usePaint };
