import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('joins names and skips the ones that are not set', () => {
    expect(cn('flex', false, null, undefined, 'gap-2')).toBe('flex gap-2');
  });

  it('lets a later class replace an earlier one for the same property', () => {
    expect(cn('p-2 bg-panel', 'p-4')).toBe('bg-panel p-4');
    expect(cn('size-control-lg', 'size-control-sm')).toBe('size-control-sm');
    expect(cn('rounded-sm', 'rounded-full')).toBe('rounded-full');
  });

  it('keeps a type level and a text colour apart: both start with text-', () => {
    expect(cn('text-body text-text-tertiary')).toBe('text-body text-text-tertiary');
    expect(cn('text-body text-text-tertiary', 'text-label')).toBe('text-text-tertiary text-label');
    expect(cn('text-body text-text-tertiary', 'text-text-primary')).toBe(
      'text-body text-text-primary',
    );
  });

  it('treats the colour keywords as colours', () => {
    expect(cn('bg-transparent', 'bg-surface-card')).toBe('bg-surface-card');
    expect(cn('bg-panel', 'bg-transparent')).toBe('bg-transparent');
    expect(cn('border-border', 'border-transparent')).toBe('border-transparent');
    expect(cn('stroke-text-muted', 'stroke-current')).toBe('stroke-current');
  });

  it('keeps a border width and a border colour apart', () => {
    expect(cn('border-0', 'border-border')).toBe('border-0 border-border');
    expect(cn('border-0', 'border-(length:--spacing-border)')).toBe(
      'border-(length:--spacing-border)',
    );
    expect(cn('stroke-current stroke-(length:--spacing-rule)')).toBe(
      'stroke-current stroke-(length:--spacing-rule)',
    );
  });

  it('replaces within a variant only', () => {
    expect(cn('hover:bg-fill-hover bg-transparent', 'hover:bg-inverse')).toBe(
      'bg-transparent hover:bg-inverse',
    );
  });
});
