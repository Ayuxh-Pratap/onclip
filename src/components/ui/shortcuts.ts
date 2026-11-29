/**
 * UI SDK's keyboard shortcuts: `useShortcut` registers one while its component is mounted
 * (bare letters stay out of text fields, and shortcuts pause while a modal is open);
 * `useShortcutHint` and `formatShortcut` give the text to show for a key combination.
 */
export { formatShortcut, useShortcut, useShortcutHint } from '@ui-sdk/react/shortcuts';
