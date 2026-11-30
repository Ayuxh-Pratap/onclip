'use client';

import { useState, type ReactNode } from 'react';
import { IconButton } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  NumberInput,
  NumberInputControl,
  NumberInputGroup,
  NumberInputScrubArea,
} from '@/components/ui/number-input';
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/cn';
import { SECTION, SECTION_HEADER, SECTION_HEADER_WITH_ACTION, SECTION_TITLE } from './styles';

/** The filled box a text field sits in. */
export const FIELD_BOX =
  'flex h-control-sm min-w-0 flex-1 items-center gap-1 rounded-sm bg-fill-hover px-1-5 has-[input:focus]:bg-fill-selected';

/** A titled part of a view. `action` sits at the end of the title line. */
export function Section({
  title,
  count,
  action,
  children,
  className,
}: {
  title: string;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-label={title} className={cn(SECTION, 'flex-none', className)}>
      <div className={action === undefined ? SECTION_HEADER : SECTION_HEADER_WITH_ACTION}>
        <h2 className={SECTION_TITLE}>{title}</h2>
        <span className="flex items-center gap-1-5">
          {count === undefined ? null : (
            <span className="text-caption text-text-muted tabular-nums">{count}</span>
          )}
          {action}
        </span>
      </div>
      <div className="flex flex-col gap-1-5 px-4-5 pb-3">{children}</div>
    </section>
  );
}

/** A line of a view: a short name on the left, its control on the right. */
export function Prop({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-control-sm items-center gap-2">
      <span className="w-prop-label flex-none text-row text-text-tertiary">{label}</span>
      <div className="flex min-w-0 flex-1 items-center gap-1-5">{children}</div>
    </div>
  );
}

/** What a view holds while it is empty, and how to add to it. */
export function Hint({ children }: { children: ReactNode }) {
  return <p className="m-0 text-row text-text-muted">{children}</p>;
}

/** The × that closes Inspect, going back to the view before. */
export function CloseButton({ label, onClose }: { label: string; onClose: () => void }) {
  return <IconButton label={label} icon="close" size="sm" onClick={onClose} />;
}

/**
 * A line of text, saved when Enter is pressed or the field is left; Escape puts it back. An
 * empty line is not saved.
 */
export function TextField({
  label,
  value,
  onCommit,
  className,
  prefix,
}: {
  label: string;
  value: string;
  onCommit: (value: string, event: Event) => void;
  className?: string;
  prefix?: ReactNode;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value;
  const commit = (event: Event): void => {
    setDraft(null);
    if (draft !== null && draft.trim() !== '' && draft !== value) onCommit(draft, event);
  };
  return (
    <span className={cn(FIELD_BOX, className)}>
      {prefix}
      <Input
        aria-label={label}
        value={shown}
        spellCheck={false}
        onValueChange={(next) => setDraft(next)}
        onBlur={(event) => commit(event.nativeEvent)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit(event.nativeEvent);
          if (event.key === 'Escape' && draft !== null) {
            event.stopPropagation();
            setDraft(null);
          }
        }}
        className="min-w-0 flex-1 text-row"
      />
    </span>
  );
}

/** Several lines of text, saved when the field is left (or with Ctrl+Enter). */
export function LongTextField({
  label,
  value,
  onCommit,
  disabled,
}: {
  label: string;
  value: string;
  onCommit: (value: string, event: Event) => void;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (event: Event): void => {
    setDraft(null);
    if (draft !== null && draft.trim() !== '' && draft !== value) onCommit(draft, event);
  };
  return (
    <span className="flex rounded-sm bg-fill-hover px-2 py-1-5 has-[textarea:focus]:bg-fill-selected">
      <Textarea
        aria-label={label}
        value={draft ?? value}
        disabled={disabled}
        rows={2}
        onValueChange={(next) => setDraft(next)}
        onBlur={(event) => commit(event.nativeEvent)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) commit(event.nativeEvent);
        }}
        className="text-body"
      />
    </span>
  );
}

/** A number, saved once each change ends: Enter, leaving the field, a step key let go, a scrub. */
export function NumberField({
  label,
  unit,
  value,
  min,
  max,
  step = 1,
  onCommit,
}: {
  label: string;
  /** A short name before the number, like "X"; dragging it sideways changes the value. */
  unit: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onCommit: (value: number, event?: Event) => void;
}) {
  const [draft, setDraft] = useState<number | null>(null);
  return (
    <NumberInput
      value={draft ?? value}
      min={min}
      max={max}
      step={step}
      className="min-w-0 flex-1"
      onValueChange={(next) => setDraft(next)}
      onValueCommit={(next, details) => {
        setDraft(null);
        if (next !== null && next !== value) onCommit(next, details.event);
      }}
    >
      <NumberInputGroup>
        <NumberInputScrubArea>{unit}</NumberInputScrubArea>
        <NumberInputControl aria-label={label} />
      </NumberInputGroup>
    </NumberInput>
  );
}

/** A level from 0 to 100, saved once a drag or a key press ends. */
export function LevelField({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number;
  onCommit: (value: number, event?: Event) => void;
}) {
  const [draft, setDraft] = useState<number | null>(null);
  const shown = draft ?? value;
  const read = (next: number | readonly number[]): number =>
    Array.isArray(next) ? (next[0] ?? value) : (next as number);
  return (
    <>
      <Slider
        label={label}
        min={0}
        max={100}
        value={shown}
        className="min-w-0 flex-1"
        onValueChange={(next) => setDraft(read(next))}
        onValueCommit={(next, details) => {
          setDraft(null);
          const level = read(next);
          if (level !== value) onCommit(level, details.event);
        }}
      />
      <span className="w-6 flex-none text-end text-caption text-text-tertiary tabular-nums">
        {Math.round(shown)}
      </span>
    </>
  );
}

/**
 * One of a few choices, side by side, each as wide as the others. With `fit`, each is as wide as
 * its name, for names of different lengths.
 */
export function ChoiceField<T extends string>({
  label,
  value,
  options,
  onChoose,
  fit = false,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChoose: (value: T, event?: Event) => void;
  fit?: boolean;
}) {
  return (
    <SegmentedControl<T>
      aria-label={label}
      value={value}
      className="min-w-0 flex-1 gap-0-5 rounded-sm bg-fill-hover p-0-5"
      onValueChange={(next, details) => {
        if (next !== null && next !== value) onChoose(next as T, details.event);
      }}
    >
      {options.map((option) => (
        <SegmentedControlItem
          key={option.value}
          value={option.value}
          className={cn(
            'h-control-sm rounded-xs px-1 text-row data-checked:bg-fill-pressed',
            fit ? 'flex-auto whitespace-nowrap' : 'min-w-0 flex-1',
          )}
        >
          {option.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

/** One of a list, from a menu. */
export function SelectField({
  label,
  value,
  options,
  onChoose,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChoose: (value: string, event?: Event) => void;
}) {
  return (
    <Select
      value={value}
      onValueChange={(next, details) => {
        if (next !== null && next !== value) onChoose(next, details.event);
      }}
    >
      <SelectTrigger aria-label={label} className="min-w-0 flex-1 justify-between">
        <SelectValue>{options.find((option) => option.value === value)?.label}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** A setting that is on or off, named by its label. */
export function SwitchField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean, event?: Event) => void;
}) {
  return (
    <label className="flex h-control-sm cursor-pointer items-center justify-between gap-2 text-row text-text-secondary">
      {label}
      <Switch
        checked={checked}
        onCheckedChange={(next, details) => onChange(next, details.event)}
      />
    </label>
  );
}
