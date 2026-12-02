import { useEffect } from 'react';
import { isInteractiveControl, isTypingTarget } from '../../lib/isTypingTarget';
import { uiStore } from '../../store/uiStore';

/** Tracks whether Space is held (for Space + drag panning), ignoring typing in text fields. */
export function useSpaceToPan(): void {
  useEffect(() => {
    const { setSpaceHeld } = uiStore.getState();
    const onKeyDown = (event: KeyboardEvent) => {
      // Space activates a focused button or link; don't steal it for panning.
      if (
        event.code !== 'Space' ||
        isTypingTarget(event.target) ||
        isInteractiveControl(event.target)
      ) {
        return;
      }
      // Stop the page scrolling and a focused button from being "clicked".
      event.preventDefault();
      setSpaceHeld(true);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Space') setSpaceHeld(false);
    };
    // If the window loses focus mid-press we never see keyup.
    const onBlur = () => {
      setSpaceHeld(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);
}
