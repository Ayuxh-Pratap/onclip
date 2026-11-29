/**
 * How the person is moving around: with the pointer, or with the keys that move focus.
 * The focus ring is drawn only for the second. A browser's own `:focus-visible` turns the ring
 * on for any key pressed after a click (a shortcut, Space), which puts a ring on a button the
 * person only clicked; this narrows it to keys that navigate.
 */
export type FocusModality = 'pointer' | 'keyboard';

const NAVIGATION_KEYS = new Set([
  'Tab',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

export const isNavigationKey = (key: string): boolean => NAVIGATION_KEYS.has(key);

const ATTRIBUTE = 'data-modality';

/** Marks the document's root element with the current modality. Returns the way to stop. */
export function watchFocusModality(target: Document): () => void {
  const root = target.documentElement;
  const onKeyDown = (event: KeyboardEvent): void => {
    if (isNavigationKey(event.key)) root.setAttribute(ATTRIBUTE, 'keyboard');
  };
  const onPointerDown = (): void => root.setAttribute(ATTRIBUTE, 'pointer');
  // Capture: the mark is in place before focus moves and before anything stops the event.
  target.addEventListener('keydown', onKeyDown, true);
  target.addEventListener('pointerdown', onPointerDown, true);
  return () => {
    target.removeEventListener('keydown', onKeyDown, true);
    target.removeEventListener('pointerdown', onPointerDown, true);
    root.removeAttribute(ATTRIBUTE);
  };
}
