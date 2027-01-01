import { useEffect, useRef } from 'react';

/**
 * Where the mouse last was over `over`, from -1 to 1 across the window and down it. It keeps its last place when the
 * mouse goes off it or onto the dots. A finger is left out, since it scrolls the page.
 */
const usePointer = (over: HTMLElement | Window | null) => {
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const move = (event: Event) => {
      const { clientX, clientY, pointerType } = event as PointerEvent;

      if (pointerType === 'touch') {
        return;
      }

      pointer.current = {
        x: (clientX / window.innerWidth) * 2 - 1,
        y: (clientY / window.innerHeight) * 2 - 1,
      };
    };

    over?.addEventListener('pointermove', move, { passive: true });

    return () => {
      over?.removeEventListener('pointermove', move);
    };
  }, [over]);

  return pointer;
};

export { usePointer };
