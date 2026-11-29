import { describe, expect, it } from 'vitest';
import {
  clampPagesHeight,
  PAGES_SHARE,
  pagesContentHeight,
  pagesHeight,
  pagesSectionBox,
  SECTION_FLOOR,
} from './page-split';

describe('page split', () => {
  it('uses the floor and share from the design', () => {
    expect(SECTION_FLOOR).toBe(72);
    expect(PAGES_SHARE).toBe(0.4);
  });

  it('lets Pages hug its rows up to 40% of the panel until a split is stored', () => {
    expect(pagesSectionBox(undefined, 777)).toEqual({ kind: 'hug', maxHeight: 311 });
  });

  it('never hugs below the floor in a short panel', () => {
    expect(pagesSectionBox(undefined, 120)).toEqual({ kind: 'hug', maxHeight: 72 });
  });

  it('fixes the height once a drag has stored one', () => {
    expect(pagesSectionBox(240, 777)).toEqual({ kind: 'fixed', height: 240 });
  });

  it('clamps a stored height between the floor and the panel less the floor', () => {
    expect(clampPagesHeight(10, 777)).toBe(72);
    expect(clampPagesHeight(900, 777)).toBe(777 - 72);
    expect(pagesSectionBox(900, 777)).toEqual({ kind: 'fixed', height: 705 });
  });

  it('gives Pages its row when the panel is too short for both floors', () => {
    expect(clampPagesHeight(300, 100)).toBe(72);
  });
});

describe('pagesContentHeight', () => {
  it('is the header, the rows and the foot padding', () => {
    expect(pagesContentHeight(1)).toBe(44 + 31 + 12);
    expect(pagesContentHeight(4)).toBe(44 + 4 * 31 + 12);
  });
});

describe('pagesHeight', () => {
  it('hugs the content while it is under the limit', () => {
    expect(pagesHeight(undefined, 777, 87)).toBe(87);
  });

  it('caps a long list at 40% of the panel', () => {
    expect(pagesHeight(undefined, 777, 600)).toBe(311);
  });

  it('uses the dragged height once there is one, whatever the content', () => {
    expect(pagesHeight(240, 777, 87)).toBe(240);
    expect(pagesHeight(240, 777, 600)).toBe(240);
  });
});
