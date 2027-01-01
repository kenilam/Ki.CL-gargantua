import { useEffect } from 'react';

/**
 * Goes to the part named in the hash on first load. The router scrolls to a hash after each navigation, but on a fresh
 * load this page isn't there yet when it does.
 */
const useHashScroll = () => {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));

    if (!id) {
      return;
    }

    document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
  }, []);
};

export { useHashScroll };
