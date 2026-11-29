// Icons are Lucide (ISC licence). Onlook's own icon set and logo are not licensed for reuse,
// so the shapes here differ from the benchmark's (docs/decisions.md, 1).
import {
  ArrowDown,
  ArrowRight,
  Asterisk,
  Bell,
  Check,
  ChevronRight,
  CircleHelp,
  CirclePlay,
  Copy,
  Files,
  GitBranch,
  Hand,
  Image as ImageIcon,
  Lightbulb,
  MousePointer2,
  MousePointerClick,
  PanelTop,
  Play,
  Plus,
  Search,
  Shapes,
  SquareMousePointer,
  Type,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useId } from 'react';

export const icons = {
  add: Plus,
  artifacts: Shapes,
  bell: Bell,
  branch: GitBranch,
  browser: PanelTop,
  check: Check,
  chevronRight: ChevronRight,
  copy: Copy,
  design: SquareMousePointer,
  down: ArrowDown,
  files: Files,
  help: CircleHelp,
  image: ImageIcon,
  model: Asterisk,
  pan: Hand,
  pick: MousePointerClick,
  preview: Play,
  run: CirclePlay,
  search: Search,
  select: MousePointer2,
  send: ArrowRight,
  text: Type,
  tips: Lightbulb,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;
export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE: Record<IconSize, string> = {
  xs: 'size-icon-xs',
  sm: 'size-icon-sm',
  md: 'size-icon-md',
  lg: 'size-icon-lg',
  xl: 'size-icon-xl',
};

const BASE = 'flex-none stroke-(length:--stroke-icon)';

interface IconProps {
  name: IconName;
  size?: IconSize;
  className?: string;
}

/** Decorative: the control that holds an icon carries the name. */
export function Icon({ name, size = 'xl', className }: IconProps) {
  const Glyph = icons[name];
  return <Glyph aria-hidden="true" focusable="false" className={cn(BASE, SIZE[size], className)} />;
}

/**
 * The onclip mark: a rounded play triangle cut by one diagonal slice (a clip that has been
 * trimmed). Drawn in the brand colour (`primary` in DESIGN.md). The same shape is in
 * public/brand/ and src/app/icon.svg; keep them in step.
 */
export function Mark({ className }: { className?: string }) {
  // Each mark needs its own mask id: two marks on one page must not share one.
  const maskId = `onclip-cut-${useId().replace(/:/g, '')}`;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      data-brand="onclip-mark"
      viewBox="0 0 24 24"
      fill="none"
      className={cn(BASE, SIZE.xl, 'text-primary', className)}
    >
      <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="white" />
        <path d="M2.5 17.6 21.5 9.4" stroke="black" strokeWidth="1.9" strokeLinecap="round" />
      </mask>
      <path
        mask={`url(#${maskId})`}
        fill="currentColor"
        d="M7.4 4.3C6.3 3.7 5 4.5 5 5.7v12.6c0 1.2 1.3 2 2.4 1.4l10.9-6.3c1.1-.6 1.1-2.2 0-2.8z"
      />
    </svg>
  );
}
