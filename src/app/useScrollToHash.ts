import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

function targetId(hash: string): string | null {
  if (hash.length < 2) return null;
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return null; // a malformed escape such as "#%E0"
  }
}

/**
 * Scrolls to the element named by the URL hash. Pages are loaded lazily, so a
 * link like /architecture#widgets arrives before its target exists and the
 * browser can't scroll to it by itself; this does it once the page is here.
 */
export function useScrollToHash(): void {
  const { hash } = useLocation();
  useEffect(() => {
    const id = targetId(hash);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, [hash]);
}
