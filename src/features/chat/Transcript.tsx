'use client';

import { useRef } from 'react';
import { Icon } from '@/components/ui/icon';
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaScrollToEnd,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '@/components/ui/scroll-area';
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
    <ScrollArea stickToEnd className="min-h-0 flex-1">
      <ScrollAreaViewport ref={viewport} tabIndex={0}>
        <ScrollAreaContent
          role="log"
          aria-label="Conversation"
          className="flex flex-col gap-2 px-3 py-2"
        >
          {transcript.length === 0 ? (
            <p className="m-0 text-text-muted">Ask for a change to get started.</p>
          ) : (
            transcript.map((message) => <Message key={message.id} message={message} />)
          )}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar orientation="vertical">
        <ScrollAreaThumb />
      </ScrollAreaScrollbar>
      <ScrollAreaScrollToEnd
        aria-label="Scroll to bottom"
        size="lg"
        className="absolute start-1/2 bottom-3 -translate-x-1/2"
      >
        <Icon name="down" />
      </ScrollAreaScrollToEnd>
    </ScrollArea>
  );
}
