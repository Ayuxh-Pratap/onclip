// Ported from Onlook Studio (Apache-2.0): apps/studio/src/renderer/src/canvas/camera.ts
// (restingInsets), canvas/mountFit.ts (pageOpenCamera) and canvas/frame/geometry.ts. The fit
// arithmetic is that of @xyflow/system getViewportForBounds (MIT), which Onlook calls.
import { tokens } from '@/design-system/tokens';

const { layout } = tokens;

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Insets {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** How much of the window the chrome covers at rest, plus the margin the fit keeps around the frames. */
export function restingInsets(panels: { sidebar: number; chat: number }): Insets {
  return {
    left: layout.rail + panels.sidebar + layout.fitMargin,
    right: panels.chat + layout.fitMargin,
    top: layout.topBar + layout.modeBand + layout.fitMargin,
    bottom: layout.fitMargin,
  };
}

export function unionBox(boxes: readonly Box[]): Box | null {
  if (boxes.length === 0) return null;
  const left = Math.min(...boxes.map((box) => box.x));
  const top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * The camera that shows every box inside the viewport less its padding. Null when there is
 * nothing to place: no boxes, no viewport, or boxes with no area.
 */
export function fitCamera(input: {
  boxes: readonly Box[];
  viewport: { width: number; height: number };
  zoom: { min: number; max: number };
  padding: Insets;
}): Camera | null {
  const bounds = unionBox(input.boxes);
  const { width, height } = input.viewport;
  if (bounds === null || width <= 0 || height <= 0) return null;
  if (bounds.width <= 0 || bounds.height <= 0) return null;

  const p = {
    left: Math.floor(input.padding.left),
    right: Math.floor(input.padding.right),
    top: Math.floor(input.padding.top),
    bottom: Math.floor(input.padding.bottom),
  };
  const zoom = clamp(
    Math.min(
      (width - p.left - p.right) / bounds.width,
      (height - p.top - p.bottom) / bounds.height,
    ),
    input.zoom.min,
    input.zoom.max,
  );
  const x = width / 2 - (bounds.x + bounds.width / 2) * zoom;
  const y = height / 2 - (bounds.y + bounds.height / 2) * zoom;

  // Centred first, then pushed back inside any padding the centred box would overlap.
  const applied = {
    left: Math.floor(bounds.x * zoom + x),
    top: Math.floor(bounds.y * zoom + y),
    right: Math.floor(width - ((bounds.x + bounds.width) * zoom + x)),
    bottom: Math.floor(height - ((bounds.y + bounds.height) * zoom + y)),
  };
  const offset = {
    left: Math.min(applied.left - p.left, 0),
    top: Math.min(applied.top - p.top, 0),
    right: Math.min(applied.right - p.right, 0),
    bottom: Math.min(applied.bottom - p.bottom, 0),
  };
  return {
    x: x - offset.left + offset.right,
    y: y - offset.top + offset.bottom,
    zoom,
  };
}

/** A frame shows its title only when it is large enough on screen to read. */
export const frameTitleVisible = (zoom: number): boolean => zoom >= layout.frameTitleMinZoom;

export const ZOOM_BOUNDS = { min: layout.zoomMin, max: layout.zoomMax } as const;
export const FIT_ZOOM = { min: layout.zoomMin, max: layout.zoomFitMax } as const;
