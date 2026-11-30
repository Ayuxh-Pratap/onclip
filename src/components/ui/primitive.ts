/**
 * UI SDK's building blocks for a component it does not ship (the timeline). Define the primitive
 * with `definePrimitive`, render its parts with `usePrimitive` and `usePart`. Follow the UI SDK
 * skill (AGENTS.md) before building one.
 */
export { createChange, createViewport, definePrimitive, live } from '@ui-sdk/core';
export type { ChangeDetails, Viewport, ViewportReason } from '@ui-sdk/core';
export { usePart, usePrimitive } from '@ui-sdk/react/primitive';
