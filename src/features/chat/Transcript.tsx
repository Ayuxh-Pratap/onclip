'use client';

import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollToEnd,
  ScrollAreaViewport,
} from '@ui-sdk/react/scroll-area';
import { useRef } from 'react';
import { Icon } from '@/design-system/icons';
import styles from './Chat.module.css';
import { useChat } from './ChatStoreProvider';
import { Message } from './Message';
import { useStickyPrompt } from './useStickyPrompt';

/**
 * The conversation. It opens at its end and follows new messages until the reader scrolls up
 * (UI SDK's Scroll Area does both); the prompt that was scrolled past stays pinned at the top.
 */
export function Transcript() {
  const transcript = useChat((state) => state.transcript);
  const viewport = useRef<HTMLDivElement>(null);
  useStickyPrompt(viewport);

  return (
    <ScrollArea stickToEnd className={styles.transcript}>
      <ScrollAreaViewport ref={viewport} className={styles.viewport} tabIndex={0}>
        <ScrollAreaContent role="log" aria-label="Conversation" className={styles.messages}>
          {transcript.length === 0 ? (
            <p className={styles.blank}>Ask for a change to get started.</p>
          ) : (
            transcript.map((message) => <Message key={message.id} message={message} />)
          )}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollToEnd aria-label="Scroll to bottom" className={styles.toEnd}>
        <Icon name="down" />
      </ScrollAreaScrollToEnd>
    </ScrollArea>
  );
}
