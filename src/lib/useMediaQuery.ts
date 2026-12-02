import { useSyncExternalStore } from 'react';

/**
 * Subscribes to a CSS media query. useSyncExternalStore keeps it tear-free
 * and re-renders only when the match changes. Where matchMedia is missing
 * (jsdom, very old browsers), the query reads as not matching.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== 'function') return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => {
        list.removeEventListener('change', onChange);
      };
    },
    () => typeof window.matchMedia === 'function' && window.matchMedia(query).matches,
    () => false,
  );
}
