'use client';

import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Menu,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
} from '@/components/ui/menu';
import { Popover, PopoverContent } from '@/components/ui/popover';
import { tokens } from '@/design-system/tokens';
import { cn } from '@/lib/cn';
import { formatShort } from './timeline';
import { selectedMarkerId } from './store';
import { useTimeline, useTimelineActions } from './TimelineProvider';

/**
 * A marker on the ruler: a press moves the playhead to it, a drag moves it, and a right-click
 * (or Shift+F10) offers Rename and Delete.
 */
export function MarkerFlag({ id, timeAt }: { id: string; timeAt: (clientX: number) => number }) {
  const actions = useTimelineActions();
  const marker = useTimeline((state) => state.timeline.markers.find((item) => item.id === id));
  const zoom = useTimeline((state) => state.zoom);
  const selected = useTimeline((state) => selectedMarkerId(state.selection) === id);
  const select = useTimeline((state) => state.select);
  const [dragged, setDragged] = useState<number | null>(null);
  const [renaming, setRenaming] = useState(false);
  const flag = useRef<HTMLButtonElement>(null);
  if (marker === undefined) return null;
  const time = dragged ?? marker.time;

  const press = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    const originX = event.clientX;
    const offset = timeAt(event.clientX) - marker.time;
    let moved = false;
    let at = marker.time;
    const move = (next: PointerEvent): void => {
      if (Math.abs(next.clientX - originX) > 2) moved = true;
      if (!moved) return;
      at = Math.max(0, timeAt(next.clientX) - offset);
      setDragged(at);
    };
    const up = (last: PointerEvent): void => {
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      setDragged(null);
      if (moved) actions.moveMarker(id, at, last);
      else {
        // A press chooses the marker (Alt and an arrow nudge it, Delete takes it away) and moves
        // the playhead to it.
        actions.seek(marker.time);
        select({ kind: 'marker', id });
      }
    };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
  };

  return (
    <>
      <Menu
        onAction={(value, details) => {
          if (value === 'rename') setRenaming(true);
          if (value === 'delete') actions.removeMarker(id, details.event);
        }}
      >
        <MenuContextTrigger
          className="absolute top-0 bottom-0 flex w-0 justify-center"
          style={{ left: time * zoom }}
          data-marker={id}
        >
          <button
            ref={flag}
            type="button"
            aria-label={`${marker.label}, ${formatShort(marker.time)}`}
            aria-pressed={selected}
            className={cn(
              'mt-0-75 h-playhead-head-height w-playhead-head-width flex-none',
              'cursor-pointer rounded-b-sm bg-primary touch-none outline-none',
              'aria-pressed:bg-text-primary',
              'focus-ring:outline-(length:--spacing-border) focus-ring:outline-text-primary',
            )}
            onPointerDown={press}
          />
        </MenuContextTrigger>
        <MenuContent aria-label={marker.label}>
          <MenuGroup>
            <MenuGroupLabel>{marker.label}</MenuGroupLabel>
            <MenuItem value="rename">Rename…</MenuItem>
            <MenuItem value="delete">Delete</MenuItem>
          </MenuGroup>
        </MenuContent>
      </Menu>
      {renaming ? (
        <RenamePopover
          anchor={flag}
          label={marker.label}
          onDone={(label, event) => {
            setRenaming(false);
            if (label !== undefined) actions.renameMarker(id, label, event);
          }}
        />
      ) : null}
    </>
  );
}

function RenamePopover({
  anchor,
  label,
  onDone,
}: {
  anchor: React.RefObject<HTMLButtonElement | null>;
  label: string;
  onDone: (label: string | undefined, event?: Event) => void;
}) {
  const [text, setText] = useState(label);
  const valid = text.trim() !== '';
  return (
    <Popover open onOpenChange={(open) => (open ? undefined : onDone(undefined))}>
      <PopoverContent
        anchor={anchor.current}
        side="bottom"
        align="start"
        sideOffset={tokens.space['2']}
        aria-label="Rename marker"
        className="flex w-menu flex-col gap-2 p-2"
      >
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (valid) onDone(text, event.nativeEvent);
          }}
        >
          <span className="flex h-control-md min-w-0 flex-1 items-center rounded-sm bg-fill-hover px-2">
            <Input
              aria-label="Marker name"
              value={text}
              autoFocus
              onValueChange={(value) => setText(value)}
              className="min-w-0 flex-1 text-body"
            />
          </span>
          <Button
            type="submit"
            variant="inverse"
            disabled={!valid}
            className="h-control-md rounded-sm px-3"
          >
            Save
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
