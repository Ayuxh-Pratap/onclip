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

/** A neutral placeholder mark. Replace it with the product's own logo. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      className={cn(BASE, SIZE.xl, className)}
    >
      <path d="M4 14a8 8 0 0 1 16 0v4h-4v-4a4 4 0 0 0-8 0v4H4z" fill="currentColor" />
    </svg>
  );
}
