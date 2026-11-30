// Icons are Lucide (ISC licence). Onlook's own icon set and logo are not licensed for reuse,
// so the shapes here differ from the benchmark's (docs/decisions.md, 1).
import {
  ArrowDown,
  ArrowRight,
  Asterisk,
  Bell,
  Captions,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CirclePlay,
  Copy,
  Download,
  Expand,
  Eye,
  EyeOff,
  Files,
  Film,
  GitBranch,
  Hand,
  Image as ImageIcon,
  LayoutGrid,
  Link,
  List,
  Layers,
  Lightbulb,
  Lock,
  Magnet,
  Mic,
  Minus,
  MousePointer2,
  MousePointerClick,
  Music,
  PanelBottom,
  PanelBottomClose,
  PanelBottomOpen,
  PanelTop,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  Repeat,
  RotateCcw,
  Scissors,
  Search,
  Shapes,
  Share,
  Shrink,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  SquareMousePointer,
  Trash2,
  Type,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useId } from 'react';

export const icons = {
  add: Plus,
  artifacts: Shapes,
  bell: Bell,
  blank: Square,
  branch: GitBranch,
  browser: PanelTop,
  captions: Captions,
  check: Check,
  close: X,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  copy: Copy,
  design: SquareMousePointer,
  down: ArrowDown,
  download: Download,
  edit: Pencil,
  element: Shapes,
  eye: Eye,
  eyeOff: EyeOff,
  files: Files,
  film: Film,
  fit: Expand,
  grid: LayoutGrid,
  help: CircleHelp,
  image: ImageIcon,
  layers: Layers,
  link: Link,
  list: List,
  lock: Lock,
  loop: Repeat,
  magnet: Magnet,
  mic: Mic,
  minus: Minus,
  model: Asterisk,
  music: Music,
  pan: Hand,
  pause: Pause,
  pick: MousePointerClick,
  play: Play,
  preview: Play,
  redo: Redo2,
  replay: RotateCcw,
  run: CirclePlay,
  scissors: Scissors,
  search: Search,
  select: MousePointer2,
  send: ArrowRight,
  share: Share,
  spanBetween: PanelBottomClose,
  spanFull: PanelBottom,
  spanLeft: PanelBottomOpen,
  shrink: Shrink,
  skipBack: SkipBack,
  skipForward: SkipForward,
  sparkle: Sparkles,
  text: Type,
  tips: Lightbulb,
  trash: Trash2,
  undo: Undo2,
  upload: Upload,
  volume: Volume2,
  volumeOff: VolumeX,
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
