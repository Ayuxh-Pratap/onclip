'use client';

import type { TranscriptMessage } from '@/data';
import { IconButton } from '@/design-system/ui/IconButton';
import styles from './Chat.module.css';
import { formatDuration, messageText } from './format';

function copy(message: TranscriptMessage): Promise<void> {
  return navigator.clipboard.writeText(messageText(message));
}

/** One message of the transcript. A user's prompt is a bubble; a reply is plain text. */
export function Message({ message }: { message: TranscriptMessage }) {
  const isUser = message.role === 'user';

  return (
    <article
      aria-label={isUser ? 'Message from you' : 'Message from the assistant'}
      data-role={message.role}
      className={styles.message}
    >
      <div className={styles.content}>
        {message.blocks.map((block, index) =>
          block.type === 'paragraph' ? (
            // Blocks never reorder within a message, so their position identifies them.
            <p key={index} className={styles.paragraph}>
              {block.text}
            </p>
          ) : (
            <ul key={index} className={styles.bullets}>
              {block.items.map((item) => (
                <li key={item} className={styles.bullet}>
                  {item}
                </li>
              ))}
            </ul>
          ),
        )}
        {isUser ? (
          <div className={styles.promptActions}>
            <IconButton
              label="Copy"
              icon="copy"
              size="sm"
              tone="solid"
              onClick={() => copy(message)}
            />
          </div>
        ) : null}
      </div>
      {isUser ? null : (
        <footer className={styles.meta}>
          {message.durationMs === undefined ? null : (
            <span className={styles.duration}>{formatDuration(message.durationMs)}</span>
          )}
          <IconButton
            label="Copy"
            icon="copy"
            size="md"
            className={styles.metaAction}
            onClick={() => copy(message)}
          />
        </footer>
      )}
    </article>
  );
}
