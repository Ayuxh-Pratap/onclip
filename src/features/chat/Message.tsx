'use client';

import { IconButton } from '@/components/ui/button';
import type { TranscriptMessage } from '@/data';
import { cn } from '@/lib/cn';
import { formatDuration, messageText } from './format';

function copy(message: TranscriptMessage): Promise<void> {
  return navigator.clipboard.writeText(messageText(message));
}

/**
 * A prompt stays pinned at the top of the transcript once it is scrolled past (useStickyPrompt
 * sets `data-stuck` and `--stuck`, 0 to 1). `::before` is the scrim behind a pinned prompt and
 * `::after` its fade over the messages passing under it; a pinned prompt sits under the prompt
 * that is pushing it out.
 */
const PROMPT = cn(
  'relative z-(--layer-prompt) items-end data-stuck:z-(--layer-prompt-pinned)',
  "before:pointer-events-none before:absolute before:z-[-1] before:opacity-[var(--stuck,0)] before:content-['']",
  'before:-inset-3 before:bg-black',
  "after:pointer-events-none after:absolute after:z-[-1] after:opacity-[var(--stuck,0)] after:content-['']",
  'after:-inset-x-3 after:top-[calc(100%+var(--spacing-3))] after:bottom-auto after:h-pin-fade',
  'after:bg-[linear-gradient(var(--color-black),transparent)]',
);

const BUBBLE =
  'max-w-[calc(100%*var(--layout-bubble-share))] overflow-hidden rounded-md bg-surface-bubble p-2 text-text-tertiary';

/** The dot is centred on the first line, however many lines the item runs to. */
const BULLET = cn(
  'relative px-2 py-1 ps-[calc(var(--spacing-2)*2+var(--spacing-4))]',
  "before:absolute before:size-dot before:rounded-full before:bg-current before:content-['']",
  'before:top-[calc(var(--spacing-1)+(var(--text-body--line-height)-var(--spacing-dot))/2)]',
  'before:start-[calc(var(--spacing-2)+(var(--spacing-4)-var(--spacing-dot))/2)]',
);

/** Shown while the pointer or focus is on the message. */
const REVEALED =
  'opacity-(--opacity-hidden) group-focus-within:opacity-100 group-hover:opacity-100';

/** One message of the transcript. A user's prompt is a bubble; a reply is plain text. */
export function Message({ message }: { message: TranscriptMessage }) {
  const isUser = message.role === 'user';

  return (
    <article
      aria-label={isUser ? 'Message from you' : 'Message from the assistant'}
      data-role={message.role}
      className={cn('group flex flex-col items-start', isUser && PROMPT)}
    >
      <div className={cn('relative max-w-full text-text-primary', isUser && BUBBLE)}>
        {message.blocks.map((block, index) =>
          block.type === 'paragraph' ? (
            // Blocks never reorder within a message, so their position identifies them.
            <p key={index} className="m-0 wrap-anywhere not-first:mt-1">
              {block.text}
            </p>
          ) : (
            <ul key={index} className="-mx-2 mt-1 mb-0 flex list-none flex-col gap-0-5 p-0">
              {block.items.map((item) => (
                <li key={item} className={BULLET}>
                  {item}
                </li>
              ))}
            </ul>
          ),
        )}
        {isUser ? (
          <div className={cn('absolute end-2 top-1-5', REVEALED)}>
            <IconButton
              label="Copy"
              icon="copy"
              size="sm"
              className="bg-surface-raised text-text-primary"
              onClick={() => copy(message)}
            />
          </div>
        ) : null}
      </div>
      {isUser ? null : (
        <footer className="mt-2-5 flex h-(--text-supporting--line-height) items-center gap-2">
          {message.durationMs === undefined ? null : (
            <span className="text-supporting text-text-muted tabular-nums">
              {formatDuration(message.durationMs)}
            </span>
          )}
          <IconButton
            label="Copy"
            icon="copy"
            size="md"
            className={cn('-my-1 -ms-0-5 -me-1-5 text-text-muted', REVEALED)}
            onClick={() => copy(message)}
          />
        </footer>
      )}
    </article>
  );
}
