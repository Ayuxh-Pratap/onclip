import { afterEach, describe, expect, it } from 'vitest';
import { isNavigationKey, watchFocusModality } from './focus-modality';

describe('isNavigationKey', () => {
  it('counts the keys that move focus', () => {
    for (const key of ['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']) {
      expect(isNavigationKey(key), key).toBe(true);
    }
  });

  it('does not count keys that act on what is focused or are shortcuts', () => {
    for (const key of [' ', 'Enter', 'Escape', 'v', 'h', 'Shift', 'Control', '+']) {
      expect(isNavigationKey(key), key).toBe(false);
    }
  });
});

describe('watchFocusModality', () => {
  const root = document.documentElement;
  let stop: (() => void) | undefined;

  afterEach(() => {
    stop?.();
    stop = undefined;
  });

  const press = (key: string): void => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  };

  it('says nothing until the person has done something', () => {
    stop = watchFocusModality(document);
    expect(root).not.toHaveAttribute('data-modality');
  });

  it('is keyboard once a navigation key is pressed', () => {
    stop = watchFocusModality(document);
    press('Tab');
    expect(root).toHaveAttribute('data-modality', 'keyboard');
  });

  it('stays pointer when a shortcut or Space follows a click', () => {
    stop = watchFocusModality(document);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    press('v');
    press(' ');
    expect(root).toHaveAttribute('data-modality', 'pointer');
  });

  it('goes back to pointer on the next press of the pointer', () => {
    stop = watchFocusModality(document);
    press('ArrowDown');
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(root).toHaveAttribute('data-modality', 'pointer');
  });

  it('removes its mark and stops listening when stopped', () => {
    stop = watchFocusModality(document);
    press('Tab');
    stop();
    stop = undefined;
    expect(root).not.toHaveAttribute('data-modality');
    press('Tab');
    expect(root).not.toHaveAttribute('data-modality');
  });
});
