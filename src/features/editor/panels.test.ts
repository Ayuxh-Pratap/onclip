import { describe, expect, it } from 'vitest';
import { clampPanelWidth, PANEL_DEFAULTS, PANEL_LIMITS, panelCover, panelMax } from './panels';

describe('panel limits', () => {
  it('are the limits Onlook persists', () => {
    expect(PANEL_LIMITS).toEqual({
      sidebar: { min: 200, max: 480 },
      chat: { min: 280, max: 800 },
    });
    expect(PANEL_DEFAULTS).toEqual({ sidebar: 259, chat: 307 });
  });
});

describe('panelMax', () => {
  // The switch as measured at 1440 wide: x 621.7 to 818.3.
  const switchBox = { left: 621.7, right: 818.3 };

  it('is the stored maximum until the switch has been measured', () => {
    expect(panelMax('sidebar', null, 1440)).toBe(480);
    expect(panelMax('chat', null, 1440)).toBe(800);
  });

  it('stops the left panel 12px before the switch, less the rail', () => {
    expect(panelMax('sidebar', { left: 500, right: 700 }, 1440)).toBe(500 - 12 - 60);
  });

  it('stops the chat panel 12px after the switch', () => {
    expect(panelMax('chat', switchBox, 1440)).toBeCloseTo(1440 - 818.3 - 12);
  });

  it('keeps the stored maximum when the switch is far away', () => {
    expect(panelMax('sidebar', { left: 900, right: 1100 }, 1920)).toBe(480);
  });

  it('never drops below the minimum on a narrow window', () => {
    expect(panelMax('sidebar', { left: 100, right: 300 }, 400)).toBe(200);
    expect(panelMax('chat', { left: 100, right: 300 }, 400)).toBe(280);
  });
});

describe('clampPanelWidth', () => {
  it('holds a width inside its limits and rounds it', () => {
    expect(clampPanelWidth('sidebar', 150, 480)).toBe(200);
    expect(clampPanelWidth('sidebar', 900, 480)).toBe(480);
    expect(clampPanelWidth('sidebar', 300.6, 480)).toBe(301);
  });

  it('holds a width under the clearance when that is tighter', () => {
    expect(clampPanelWidth('chat', 700, 609.7)).toBe(610);
    expect(clampPanelWidth('chat', 400, 609.7)).toBe(400);
  });
});

describe('panelCover', () => {
  const widths = { sidebar: 259, chat: 307 };

  it('is the rail plus the left panel, and the chat panel', () => {
    expect(panelCover(widths, { left: false, right: false })).toEqual({ start: 319, end: 307 });
  });

  it('is nothing on a side whose panel is hidden', () => {
    expect(panelCover(widths, { left: true, right: false })).toEqual({ start: 0, end: 307 });
    expect(panelCover(widths, { left: true, right: true })).toEqual({ start: 0, end: 0 });
  });
});
