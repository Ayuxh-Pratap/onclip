import { describe, expect, it } from 'vitest';
import {
  closePreview,
  enterPreview,
  INITIAL_PREVIEW,
  PREVIEWS,
  pressPreview,
  resetDismissal,
  slideDirection,
} from './tool-preview';

describe('tool preview state', () => {
  it('opens on the control the pointer enters', () => {
    expect(enterPreview(INITIAL_PREVIEW, 'pan')).toEqual({
      current: 'pan',
      previous: null,
      dismissed: null,
    });
  });

  it('remembers the control it came from, for the slide', () => {
    const state = enterPreview(enterPreview(INITIAL_PREVIEW, 'select'), 'text');
    expect(state).toMatchObject({ current: 'text', previous: 'select' });
  });

  it('changes nothing when the pointer re-enters the open control', () => {
    const state = enterPreview(INITIAL_PREVIEW, 'pan');
    expect(enterPreview(state, 'pan')).toBe(state);
  });

  it('closes and remembers a pressed control as dismissed', () => {
    const state = pressPreview(enterPreview(INITIAL_PREVIEW, 'pan'), 'pan');
    expect(state).toEqual({ current: null, previous: null, dismissed: 'pan' });
  });

  it('stays closed over a dismissed control', () => {
    const dismissed = pressPreview(INITIAL_PREVIEW, 'pan');
    expect(enterPreview(dismissed, 'pan')).toBe(dismissed);
  });

  it('opens on another control and forgets the dismissal', () => {
    const state = enterPreview(pressPreview(INITIAL_PREVIEW, 'pan'), 'text');
    expect(state).toEqual({ current: 'text', previous: null, dismissed: null });
  });

  it('closes', () => {
    expect(closePreview(enterPreview(INITIAL_PREVIEW, 'pan')).current).toBeNull();
  });

  it('forgets a dismissal after the pointer has been away', () => {
    const state = resetDismissal(pressPreview(INITIAL_PREVIEW, 'pan'));
    expect(enterPreview(state, 'pan').current).toBe('pan');
  });
});

describe('slideDirection', () => {
  it('slides from the side the pointer came from, in toolbar order', () => {
    expect(slideDirection('select', 'text')).toBe(1);
    expect(slideDirection('run', 'pan')).toBe(-1);
  });

  it('does not slide when the card opens fresh', () => {
    expect(slideDirection(null, 'text')).toBe(0);
    expect(slideDirection('text', 'text')).toBe(0);
  });
});

describe('PREVIEWS', () => {
  it('lists the controls in toolbar order', () => {
    expect(PREVIEWS.map((preview) => preview.id)).toEqual([
      'select',
      'pan',
      'browser',
      'text',
      'artifact',
      'image',
      'run',
    ]);
  });

  it('gives every control a title', () => {
    for (const preview of PREVIEWS) expect(preview.lines[0].length).toBeGreaterThan(3);
  });
});
