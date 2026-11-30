// The sample project. Its content (project, frames, transcript, models) is the sample data of
// Onlook Studio's design lab, apps/studio/src/renderer/lab/transcript.ts and bridge.ts (Apache-2.0).
import type {
  CanvasFrame,
  EditorSnapshot,
  MessageBlock,
  ModelOption,
  TranscriptMessage,
} from '../types';
import { createVideoSeed } from './video-seed';

const PAGE_ID = 'canvas';

const FRAME = { width: 1512, height: 982, columnStep: 1680, rowStep: 1140, columns: 4 };

const FRAME_NAMES = [
  'Home',
  'Pricing',
  'Pricing — dense',
  'Checkout',
  'Settings / Billing',
  'Onboarding — step 2',
  'Empty states',
  'Sketch (from disk)',
  'A very long design name that runs past the panel edge',
];

const frames: CanvasFrame[] = FRAME_NAMES.map((name, index) => ({
  id: `frame-${index + 1}`,
  pageId: PAGE_ID,
  name,
  x: (index % FRAME.columns) * FRAME.columnStep,
  y: Math.floor(index / FRAME.columns) * FRAME.rowStep,
  width: FRAME.width,
  height: FRAME.height,
}));

const TURNS: [prompt: string, reply: string][] = [
  [
    'Make the hero section two columns and move the CTA above the fold.',
    [
      'The hero is a two-column grid at desktop widths now, collapsing to one column below the medium breakpoint. The call to action sits above the fold on a laptop.',
      '',
      '- Set the grid template columns on the hero container',
      '- Extracted the button styles into a shared token so the secondary variant stays in sync',
      '- Removed the fixed height that letterboxed the image',
    ].join('\n'),
  ],
  [
    'The heading feels heavy. Try one step down and a little more air under it.',
    'Dropped the heading one step on the type scale and added a step of space beneath it. The supporting copy inherits from the stack primitive, so the rhythm holds if the scale changes again.',
  ],
  [
    'Can the image bleed to the edge of the viewport instead of sitting in the gutter?',
    [
      'The image is full-bleed now. It breaks out of the container with a negative inline margin rather than a viewport-width trick, so it stays correct inside the scrollbar.',
      '',
      'One thing worth flagging: the background is still loaded at full resolution on small screens. That is a performance concern rather than a layout one, but it will show up as a regression if this ships as is.',
    ].join('\n'),
  ],
  [
    'Use the accent colour for the primary button.',
    'The primary button reads from the accent token now instead of a hardcoded value, so it tracks the theme.',
  ],
  [
    'Now the secondary button looks wrong next to it. Quiet it down.',
    'The secondary button is a ghost treatment — no fill, border only, and it picks up the accent on hover so the pair reads as one family.',
  ],
  [
    'Add a testimonial row under the hero, three across.',
    [
      'Added a three-across testimonial row beneath the hero. It wraps to one column at the same breakpoint the hero does, so both sections change shape together.',
      '',
      'Each card is name, role, and quote, with the quote as the loudest thing in the card.',
    ].join('\n'),
  ],
  [
    'The gap between the hero and the testimonials is too big.',
    'Tightened the section gap by two steps. It is a section-level token, so every section boundary on the page moved with it — say the word and I will scope it to this one pair instead.',
  ],
  [
    'Scope it to the pair. The rest of the page was fine.',
    'Done. The tighter gap now applies only between the hero and the testimonial row; every other section boundary is back to where it was.',
  ],
];

/** Splits plain text into paragraphs and "- " lists, the only structure the sample replies use. */
export function parseBlocks(text: string): MessageBlock[] {
  const blocks: MessageBlock[] = [];
  for (const chunk of text.split(/\n\s*\n/)) {
    const lines = chunk.split('\n').filter((line) => line.trim() !== '');
    if (lines.length === 0) continue;
    if (lines.every((line) => line.startsWith('- '))) {
      blocks.push({ type: 'list', items: lines.map((line) => line.slice(2)) });
    } else {
      blocks.push({ type: 'paragraph', text: lines.join(' ') });
    }
  }
  return blocks;
}

const transcript: TranscriptMessage[] = TURNS.flatMap(([prompt, reply], index) => [
  { id: `turn-${index}-user`, role: 'user' as const, blocks: parseBlocks(prompt) },
  {
    id: `turn-${index}-assistant`,
    role: 'assistant' as const,
    blocks: parseBlocks(reply),
    durationMs: 8000 + index * 1200,
  },
]);

const models: ModelOption[] = [
  { id: 'opus', name: 'Opus', efforts: ['low', 'medium', 'high'] },
  { id: 'sonnet', name: 'Sonnet', efforts: ['low', 'medium', 'high'] },
  { id: 'haiku', name: 'Haiku', efforts: [] },
];

/** A fresh copy each call, so no caller can change another's data. */
export function createSeedSnapshot(): EditorSnapshot {
  return structuredClone({
    project: {
      id: 'sunday-sauce-4',
      name: 'Sunday Sauce, episode 4',
      branch: 'ldavinci/skylark',
      sourceName: 'react-project-v1',
    },
    pages: [{ id: PAGE_ID, name: 'Canvas' }],
    currentPageId: PAGE_ID,
    frames,
    artifacts: [],
    transcript,
    models,
    selection: { modelId: 'sonnet', effort: 'medium' as const },
    usage: { contextTokens: 14_000 + (TURNS.length - 1) * 9_500, contextWindow: 200_000 },
    video: createVideoSeed(),
  });
}
