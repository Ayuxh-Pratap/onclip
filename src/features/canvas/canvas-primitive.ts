import {
  createViewport,
  definePrimitive,
  live,
  type Viewport,
  type ViewportReason,
} from '@/components/ui/primitive';
import { ZOOM_BOUNDS } from './camera';

/** How far one zoom step goes, as a factor. */
export const ZOOM_STEP = 1.2;

export interface CanvasOptions {
  /** Dragging pans from anywhere on the canvas, not only from empty space (the hand tool). */
  panAnywhere?: boolean;
  onViewportChange?: (viewport: Viewport, reason: ViewportReason) => void;
}

/**
 * The canvas as a UI SDK primitive: a surface that clips and takes the gestures, and a world
 * that holds every frame under one transform. Panning and zooming are UI SDK's `createViewport`;
 * the viewport is live state, so a pan writes one style and renders nothing.
 */
export const canvasPrimitive = definePrimitive({
  name: 'canvas',
  options: { panAnywhere: 'boolean', onViewportChange: 'callback' },
  state: (_options: CanvasOptions) => ({
    viewport: { x: 0, y: 0, zoom: 1 } as Viewport,
    /** False until the camera has been placed over the frames, so nothing paints at the origin. */
    placed: false,
  }),
  live: ['viewport'],
  api: (context) => {
    const viewport = createViewport(context, {
      key: 'viewport',
      surface: () => context.element('root'),
      minZoom: () => ZOOM_BOUNDS.min,
      maxZoom: () => ZOOM_BOUNDS.max,
      set: (value, details) => {
        context.store.set({ viewport: value });
        context.options().onViewportChange?.(value, details.reason);
        return true;
      },
    });
    return {
      viewport,
      panAnywhere: (): boolean => context.options().panAnywhere === true,
      zoomIn: (): boolean => viewport.zoomBy(ZOOM_STEP),
      zoomOut: (): boolean => viewport.zoomBy(1 / ZOOM_STEP),
      /** Moves the camera from code and shows the world. */
      place(value: Viewport): void {
        viewport.setViewport(value, { reason: 'imperative' });
        context.store.set({ placed: true });
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({
        tabindex: '0',
        'data-placed': state.placed ? '' : undefined,
      }),
      on: {
        wheel: (event, { api }) => api.viewport.wheel(event),
        pointerdown: (event, { el, api }) => {
          const onEmptySpace = event.target === el || event.target === el?.firstElementChild;
          if (onEmptySpace || api.panAnywhere() || event.button === 1) {
            api.viewport.pointerdown(event);
          }
        },
        keydown: (event, { api }) => {
          api.viewport.keydown(event);
        },
      },
      // Sizes that must not scale with the canvas (frame rings, titles) divide by this.
      bind: (el, part) => {
        const write = (): void => {
          el.style.setProperty('--frame-zoom', String(part.store.get().viewport.zoom));
        };
        write();
        return part.store.subscribe(write);
      },
    }),
    world: slot({
      live: live((state, { api }) => ({ style: api.viewport.style(state) })),
    }),
  }),
  agent: { actions: ['zoomIn', 'zoomOut'] },
});
