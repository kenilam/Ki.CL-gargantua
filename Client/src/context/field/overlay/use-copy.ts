import { useEffect, type RefObject } from 'react';

import type { useField } from 'gargantua/context/field/use-field';
import { toPicture } from './to-picture';

type Props = {
  canvas: HTMLCanvasElement | null;
  /** Which chapter these words are, or none for the ones the page starts with. */
  chapter?: number;
  field: ReturnType<typeof useField>['field'];
  rect?: DOMRectReadOnly | null;
  words: RefObject<HTMLElement | null>;
};

/** Copies the words into the field when their text, size or font changes. */
const useCopy = ({ canvas, chapter, field, rect, words }: Props) => {
  useEffect(() => {
    const element = words.current;

    if (!canvas || !element) {
      return;
    }

    let frame = 0;
    const copy = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const settled = field.current?.write((gl, size) => {
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          gl.texSubImage2D(
            gl.TEXTURE_2D,
            0,
            0,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            toPicture(element, size)
          );
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        }, chapter);

        if (!settled) {
          copy();
        }
      });
    };
    const watching = new MutationObserver(copy);

    watching.observe(element, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    document.fonts.addEventListener('loadingdone', copy);
    copy();

    return () => {
      window.cancelAnimationFrame(frame);
      watching.disconnect();
      document.fonts.removeEventListener('loadingdone', copy);
    };
  }, [canvas, chapter, field, rect, words]);
};

export { useCopy };
