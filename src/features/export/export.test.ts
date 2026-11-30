import { describe, expect, it } from 'vitest';
import { estimateSize } from './export';

describe('export size', () => {
  it('estimates the file from the length and the resolution', () => {
    expect(estimateSize(30, '1080p')).toBe(42);
    expect(estimateSize(30, '720p')).toBe(21);
    expect(estimateSize(30, '4K')).toBe(168);
  });
});
