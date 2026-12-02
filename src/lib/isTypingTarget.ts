/**
 * True when keyboard input belongs to the focused control rather than to
 * editor shortcuts: text fields, and radios/sliders, which use the arrow keys
 * themselves (otherwise arrowing through a radio group would also nudge nodes).
 */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    // Buttons and checkboxes don't use typing or arrow keys, so shortcuts may still fire.
    const type = (target as HTMLInputElement).type;
    return !['button', 'checkbox', 'color', 'submit', 'reset'].includes(type);
  }
  return false;
}
