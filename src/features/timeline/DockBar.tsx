'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Toggle, ToggleGroup } from '@/components/ui/toggle';
import { Tooltip } from '@/components/ui/tooltip';
import { tokens } from '@/design-system/tokens';
import { useEditor } from '@/features/editor/EditorStoreProvider';
import type { DockSpan, Tool } from '@/features/editor/store';
import { cn } from '@/lib/cn';
import { dockBarLayout } from './dock-bar';
import { selectedClipIds, soleClipId } from './store';
import { clipEnd, formatTimecode, timelineLength } from './timeline';
import { useTimeline, useTimelineActions, useUndoState } from './TimelineProvider';

/** The play button: round, inverse, the loudest control in the dock. */
export const PLAY_BUTTON = 'size-control-md flex-none rounded-full';

const GROUP = 'flex flex-none items-center gap-0-5';

const TOOLS: readonly { tool: Tool; label: string; icon: IconName; key: string }[] = [
  { tool: 'select', label: 'Select', icon: 'select', key: 'v' },
  { tool: 'blade', label: 'Cut', icon: 'scissors', key: 'b' },
  { tool: 'hand', label: 'Pan', icon: 'pan', key: 'h' },
];

/** A line between two groups, centred on the bar. */
function Divider() {
  return (
    <Separator
      orientation="vertical"
      // UI SDK's stylesheet stretches a vertical separator to its row and gives it a minimum
      // height; it is set to the icon's height and centred instead.
      className="m-0 h-icon-md min-h-0 w-hairline flex-none self-center"
    />
  );
}

/**
 * The bar across the top of the timeline: the timecode, undo, the timeline tools and the clip
 * edits at the start; go to start, play and go to end in the middle; loop, snap, zoom and the
 * timeline's width at the end. When the bar is too narrow for play to stay centred, play follows
 * the start group, and narrower still the zoom slider and its − and + give way (see `dockBarLayout`).
 */
export function DockBar() {
  const bar = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = bar.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => setWidth(element.getBoundingClientRect().width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const layout = dockBarLayout(width);
  const group = (label: string, children: ReactNode) => (
    <div className={GROUP} role="group" aria-label={label}>
      {children}
    </div>
  );
  const zone = 'flex min-w-0 items-center gap-1';

  return (
    <div
      ref={bar}
      data-layout={layout.centred ? 'centred' : 'compact'}
      className={cn(
        'grid h-dock-bar flex-none items-center px-2',
        // Narrow, play follows the start group and the groups sit a little closer.
        layout.centred ? 'grid-cols-[1fr_auto_1fr] gap-3' : 'grid-cols-[auto_auto_1fr] gap-2',
        'border-b-(length:--spacing-border) border-border',
      )}
    >
      <div className={zone} data-zone="start">
        <Timecode />
        <Divider />
        {group('History', <History />)}
        <Divider />
        <Tools />
        <Divider />
        {group('Edit', <Edits />)}
      </div>
      <div className={zone} data-zone="middle">
        {group('Transport', <TransportButtons />)}
      </div>
      <div className={cn(zone, 'justify-end')} data-zone="end">
        {group('View', <View zoomControls={layout.zoom} />)}
      </div>
    </div>
  );
}

/** Go to start, play or pause, go to end. */
function TransportButtons() {
  const actions = useTimelineActions();
  const playing = useTimeline((state) => state.playing);
  return (
    <>
      <IconButton
        label="Go to start"
        icon="skipBack"
        size="md"
        shortcut="home"
        onClick={actions.toStart}
      />
      <Tooltip label={playing ? 'Pause' : 'Play'} shortcut="space">
        <Button
          aria-label={playing ? 'Pause' : 'Play'}
          variant="inverse"
          className={PLAY_BUTTON}
          onClick={actions.togglePlaying}
        >
          <Icon name={playing ? 'pause' : 'play'} size="sm" className="fill-current" />
        </Button>
      </Tooltip>
      <IconButton
        label="Go to end"
        icon="skipForward"
        size="md"
        shortcut="end"
        onClick={actions.toEnd}
      />
    </>
  );
}

/** Where the playhead is, and how long the video runs. */
function Timecode() {
  const time = useTimeline((state) => state.time);
  const length = useTimeline((state) => timelineLength(state.timeline));
  return (
    <span
      className="w-timecode ps-1-5 text-supporting whitespace-nowrap text-text-tertiary tabular-nums"
      aria-label="Timecode"
    >
      <span className="text-text-primary">{formatTimecode(time)}</span> / {formatTimecode(length)}
    </span>
  );
}

function History() {
  const actions = useTimelineActions();
  const undo = useUndoState();
  return (
    <>
      <IconButton
        label={undo.undoLabel === undefined ? 'Undo' : `Undo: ${undo.undoLabel}`}
        icon="undo"
        size="md"
        shortcut="mod+z"
        disabled={!undo.canUndo}
        // A disabled control keeps its tooltip, so it stays reachable from the keyboard.
        focusableWhenDisabled
        onClick={() => void actions.undo()}
      />
      <IconButton
        label={undo.redoLabel === undefined ? 'Redo' : `Redo: ${undo.redoLabel}`}
        icon="redo"
        size="md"
        shortcut="mod+shift+z"
        disabled={!undo.canRedo}
        focusableWhenDisabled
        onClick={() => void actions.redo()}
      />
    </>
  );
}

/** What a press on the timeline does. One is always chosen. */
function Tools() {
  const tool = useEditor((state) => state.tool);
  const setTool = useEditor((state) => state.setTool);
  const focusWorkspace = useEditor((state) => state.focusWorkspace);
  return (
    <ToggleGroup
      aria-label="Timeline tools"
      className={GROUP}
      value={[tool]}
      deselectable={false}
      onValueChange={(value) => {
        const next = TOOLS.find((item) => item.tool === value[0]);
        if (next !== undefined) setTool(next.tool);
      }}
      onClick={(event) => {
        // A tool chosen with the pointer hands focus back to the timeline, so the next key goes
        // there and no ring is left on the tool. A keyboard press keeps focus where it is.
        if (event.detail > 0) focusWorkspace();
      }}
    >
      {TOOLS.map(({ tool: value, label, icon, key }) => (
        <Tooltip key={value} label={label} shortcut={key}>
          <Toggle value={value} aria-label={label} variant="ghost" size="md">
            <Icon name={icon} size="lg" />
          </Toggle>
        </Tooltip>
      ))}
    </ToggleGroup>
  );
}

function Edits() {
  const actions = useTimelineActions();
  /** Split works on one clip; duplicate and delete on all the chosen ones. */
  const sole = useTimeline((state) => {
    const id = soleClipId(state.selection);
    return id === null ? null : (state.timeline.clips.find((clip) => clip.id === id) ?? null);
  });
  const count = useTimeline((state) => selectedClipIds(state.selection).length);
  const time = useTimeline((state) => state.time);
  const canSplit = sole !== null && time > sole.start && time < clipEnd(sole);
  return (
    <>
      <IconButton
        label="Split at playhead"
        icon="scissors"
        size="md"
        shortcut="s"
        disabled={!canSplit}
        focusableWhenDisabled
        onClick={(event) => actions.split(event.nativeEvent)}
      />
      <IconButton
        label="Duplicate clip"
        icon="copy"
        size="md"
        shortcut="mod+d"
        disabled={count === 0}
        focusableWhenDisabled
        onClick={(event) => actions.duplicate(event.nativeEvent)}
      />
      <IconButton
        label="Delete clip"
        icon="trash"
        size="md"
        shortcut="delete"
        disabled={count === 0}
        focusableWhenDisabled
        data-agent-confirm="Delete the selected clip"
        onClick={(event) => actions.remove(event.nativeEvent)}
      />
    </>
  );
}

function View({ zoomControls }: { zoomControls: boolean }) {
  const actions = useTimelineActions();
  const loop = useTimeline((state) => state.loop);
  // A change in Inspect plays its clip again; off while tweaking a long clip.
  const replay = useTimeline((state) => state.replayOnChange);
  const setReplay = useTimeline((state) => state.setReplayOnChange);
  const snap = useTimeline((state) => state.snap);
  const zoom = useTimeline((state) => state.zoom);
  const fitted = useTimeline((state) => state.fitReturn !== null);
  const setLoop = useTimeline((state) => state.setLoop);
  const setSnap = useTimeline((state) => state.setSnap);
  const setZoom = useTimeline((state) => state.setZoom);
  const span = useEditor((state) => state.dockSpan);
  const cycleDockSpan = useEditor((state) => state.cycleDockSpan);
  return (
    <>
      <Tooltip label="Replay on change">
        <Toggle
          aria-label="Replay on change"
          variant="ghost"
          size="md"
          pressed={replay}
          onPressedChange={(pressed) => setReplay(pressed)}
        >
          <Icon name="replay" size="lg" />
        </Toggle>
      </Tooltip>
      <Tooltip label="Loop">
        <Toggle
          aria-label="Loop"
          variant="ghost"
          size="md"
          pressed={loop}
          onPressedChange={(pressed) => setLoop(pressed)}
        >
          <Icon name="loop" size="lg" />
        </Toggle>
      </Tooltip>
      <Tooltip label="Snap">
        <Toggle
          aria-label="Snap"
          variant="ghost"
          size="md"
          pressed={snap}
          onPressedChange={(pressed) => setSnap(pressed)}
        >
          <Icon name="magnet" size="lg" />
        </Toggle>
      </Tooltip>
      {zoomControls ? (
        <>
          <Divider />
          <IconButton
            label="Zoom out"
            icon="minus"
            size="md"
            shortcut="-"
            onClick={actions.zoomOut}
          />
          <Slider
            label="Timeline zoom"
            className="w-zoom-slider"
            min={tokens.layout.timelineZoomMin}
            max={tokens.layout.timelineZoomMax}
            value={zoom}
            onValueChange={(value) => setZoom(Array.isArray(value) ? (value[0] ?? zoom) : value)}
          />
          <IconButton label="Zoom in" icon="add" size="md" shortcut="=" onClick={actions.zoomIn} />
        </>
      ) : null}
      <IconButton
        label={fitted ? 'Back to the zoom before' : 'Fit timeline'}
        icon={fitted ? 'shrink' : 'fit'}
        size="md"
        onClick={actions.fit}
      />
      <Divider />
      <IconButton
        label={SPAN_LABEL[span]}
        icon={SPAN_ICON[span]}
        size="md"
        onClick={cycleDockSpan}
        data-span={span}
      />
    </>
  );
}

/** The timeline's width, and what a press changes it to. */
const SPAN_LABEL: Record<DockSpan, string> = {
  between: 'Timeline between the panels. Widen under the left panel',
  left: 'Timeline under the left panel. Widen under the chat too',
  full: 'Timeline full width. Narrow between the panels',
};

const SPAN_ICON: Record<DockSpan, IconName> = {
  between: 'spanBetween',
  left: 'spanLeft',
  full: 'spanFull',
};
