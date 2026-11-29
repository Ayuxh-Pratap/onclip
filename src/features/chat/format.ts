import type { Effort, ModelOption, ModelSelection, TranscriptMessage, Usage } from '@/data';

export function formatDuration(milliseconds: number): string {
  return `${(Math.floor(milliseconds / 100) / 10).toFixed(1)}s`;
}

export function formatTokens(tokens: number): string {
  return tokens < 1000 ? String(tokens) : `${Math.round(tokens / 1000)}k`;
}

export function formatUsage(usage: Usage): { percent: number; detail: string } {
  const share = usage.contextWindow > 0 ? usage.contextTokens / usage.contextWindow : 0;
  const percent = Math.min(100, Math.round(share * 100));
  return {
    percent,
    detail: `${percent}% used · ${formatTokens(usage.contextTokens)} of ${formatTokens(usage.contextWindow)} tokens`,
  };
}

export function effortLabel(effort: Effort | null): string {
  return effort === null ? 'Default' : effort.charAt(0).toUpperCase() + effort.slice(1);
}

export function modelLabel(models: readonly ModelOption[], selection: ModelSelection): string {
  const name = models.find((model) => model.id === selection.modelId)?.name ?? selection.modelId;
  return selection.effort === null ? name : `${name} ${effortLabel(selection.effort)}`;
}

/** A message as plain text, for the clipboard. */
export function messageText(message: TranscriptMessage): string {
  return message.blocks
    .map((block) =>
      block.type === 'paragraph' ? block.text : block.items.map((item) => `- ${item}`).join('\n'),
    )
    .join('\n\n');
}
