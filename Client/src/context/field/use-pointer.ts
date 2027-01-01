import { useEffect, useRef } from 'react';

/**
 * Where the mouse last was over `field`, from -1 to 1 across the window and down it. It keeps its last place when the
 * mouse goes off the field or onto the dots. A finger is left out, since it scrolls the page.
 */
const usePointer = (field: HTMLElement | null) => {
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const move = ({ clientX, clientY, pointerType }: PointerEvent) => {
      if (pointerType === 'touch') {
        return;
      }

      pointer.current = {
        x: (clientX / window.innerWidth) * 2 - 1,
        y: (clientY / window.innerHeight) * 2 - 1,
      };
    };

    field?.addEventListener('pointermove', move, { passive: true });

    return () => {
      field?.removeEventListener('pointermove', move);
    };
  }, [field]);

  return pointer;
};

export { usePointer };
