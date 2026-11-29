import { describe, expect, it } from 'vitest';
import type { ModelOption } from '@/data';
import {
  effortLabel,
  formatDuration,
  formatTokens,
  formatUsage,
  messageText,
  modelLabel,
} from './format';

const models: ModelOption[] = [
  { id: 'opus', name: 'Opus', efforts: ['low', 'medium', 'high'] },
  { id: 'sonnet', name: 'Sonnet', efforts: ['low', 'medium', 'high'] },
  { id: 'haiku', name: 'Haiku', efforts: [] },
];

describe('formatDuration', () => {
  it('writes seconds with one decimal', () => {
    expect(formatDuration(8000)).toBe('8.0s');
    expect(formatDuration(14_000)).toBe('14.0s');
    expect(formatDuration(16_400)).toBe('16.4s');
    expect(formatDuration(950)).toBe('0.9s');
  });
});

describe('formatTokens', () => {
  it('rounds to thousands', () => {
    expect(formatTokens(80_500)).toBe('81k');
    expect(formatTokens(200_000)).toBe('200k');
    expect(formatTokens(14_000)).toBe('14k');
  });

  it('keeps small counts exact', () => {
    expect(formatTokens(950)).toBe('950');
  });
});

describe('formatUsage', () => {
  it('describes how full the context window is', () => {
    expect(formatUsage({ contextTokens: 80_500, contextWindow: 200_000 })).toEqual({
      percent: 40,
      detail: '40% used · 81k of 200k tokens',
    });
  });

  it('never reports more than full, or divides by nothing', () => {
    expect(formatUsage({ contextTokens: 300_000, contextWindow: 200_000 }).percent).toBe(100);
    expect(formatUsage({ contextTokens: 10, contextWindow: 0 }).percent).toBe(0);
  });
});

describe('modelLabel', () => {
  it('names the model and its effort', () => {
    expect(modelLabel(models, { modelId: 'sonnet', effort: 'medium' })).toBe('Sonnet Medium');
    expect(modelLabel(models, { modelId: 'opus', effort: 'high' })).toBe('Opus High');
  });

  it('names the model alone at its default effort', () => {
    expect(modelLabel(models, { modelId: 'haiku', effort: null })).toBe('Haiku');
  });

  it('falls back to the id of a model it does not know', () => {
    expect(modelLabel(models, { modelId: 'mystery', effort: null })).toBe('mystery');
  });
});

describe('effortLabel', () => {
  it('capitalises an effort and names the default', () => {
    expect(effortLabel('low')).toBe('Low');
    expect(effortLabel(null)).toBe('Default');
  });
});

describe('messageText', () => {
  it('joins a message into plain text for the clipboard', () => {
    expect(
      messageText({
        id: 'm',
        role: 'assistant',
        blocks: [
          { type: 'paragraph', text: 'One.' },
          { type: 'list', items: ['a', 'b'] },
        ],
      }),
    ).toBe('One.\n\n- a\n- b');
  });
});
