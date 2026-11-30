import { describe, expect, it } from 'vitest';
import { tokens } from '@/design-system/tokens';
import { dockBarLayout } from './dock-bar';

const { dockBarCentred, dockBarZoomSlider } = tokens.layout;

describe('dockBarLayout', () => {
  it('centres play and shows the zoom slider when the bar is wide', () => {
    expect(dockBarLayout(dockBarCentred)).toEqual({ centred: true, zoom: true });
  });

  it('lets play follow the start group when the bar is narrower than that', () => {
    expect(dockBarLayout(dockBarCentred - 1)).toEqual({ centred: false, zoom: true });
    expect(dockBarLayout(dockBarZoomSlider)).toEqual({ centred: false, zoom: true });
  });

  it('drops the zoom slider and its − and + when even that does not fit', () => {
    expect(dockBarLayout(dockBarZoomSlider - 1)).toEqual({ centred: false, zoom: false });
  });

  it('keeps the wide layout until the bar has been measured', () => {
    expect(dockBarLayout(0)).toEqual({ centred: true, zoom: true });
  });
});
