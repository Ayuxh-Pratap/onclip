import { extendTailwindMerge } from 'tailwind-merge';
import { tokens } from '@/design-system/tokens';

/**
 * tailwind-merge has to know which names are colours, type levels, sizes, radii and shadows
 * to tell `text-body` (a type level) from `text-panel` (a colour). They are the names DESIGN.md
 * generates, and nothing else: the Tailwind theme has no defaults (tokens.css).
 */
const merge = extendTailwindMerge({
  override: {
    theme: {
      // The CSS keywords are colours too: `bg-transparent` gives way to `bg-panel`.
      color: [...tokens.names.color, 'transparent', 'current', 'inherit'],
      text: [...tokens.names.text],
      spacing: [...tokens.names.spacing],
      radius: [...tokens.names.radius],
      shadow: [...tokens.names.shadow],
      font: ['sans', 'mono'],
    },
  },
});

type ClassValue = string | false | null | undefined;

/**
 * Joins Tailwind class names. A later class replaces an earlier one that sets the same
 * property, so a component's `className` prop overrides the component's own classes.
 */
export function cn(...names: ClassValue[]): string {
  return merge(names.filter(Boolean).join(' '));
}
