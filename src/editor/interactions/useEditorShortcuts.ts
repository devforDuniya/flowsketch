import { useEffect } from 'react';
import { isTypingTarget } from '../../lib/isTypingTarget';
import { uiStore } from '../../store/uiStore';

/**
 * Global editor shortcuts. Skipped while typing in a field so that e.g.
 * typing "g" into a label never toggles snapping.
 */
export function useEditorShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isTypingTarget(event.target)) return;
      const hasModifier = event.ctrlKey || event.metaKey || event.altKey;

      if (!hasModifier && event.key.toLowerCase() === 'g') {
        event.preventDefault();
        uiStore.getState().toggleSnap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
}
