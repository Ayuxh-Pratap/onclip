'use client';

import { Button, IconButton } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip } from '@/components/ui/tooltip';
import { useDataSource } from '@/data/DataSourceProvider';
import { useChat } from './ChatStoreProvider';
import { ModelMenu } from './ModelMenu';
import { UsageMeter } from './UsageMeter';

const ROW = 'flex items-center justify-between';

/**
 * The message field and its controls. Enter sends; Shift+Enter starts a new line. Sending
 * appends the message to the transcript through the data layer. There is no agent behind it,
 * so nothing replies.
 */
export function Composer() {
  const source = useDataSource();
  const draft = useChat((state) => state.draft);
  const setDraft = useChat((state) => state.setDraft);
  const appendMessage = useChat((state) => state.appendMessage);
  const canSend = draft.trim() !== '';

  const send = async (): Promise<void> => {
    if (!canSend) return;
    const text = draft;
    setDraft('');
    appendMessage(await source.sendMessage({ text }));
  };

  return (
    <form
      className="flex flex-none flex-col gap-3 border-t-(length:--spacing-border) border-border p-3"
      aria-label="Message"
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <Textarea
        aria-label="Message"
        placeholder="Ask for a change…"
        value={draft}
        onValueChange={setDraft}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            void send();
          }
        }}
        className="h-composer-field min-h-composer-field p-1 text-composer"
      />
      <div className="flex flex-col gap-2">
        <div className={ROW}>
          <div className="flex items-center gap-0-5">
            <IconButton label="Select an element" icon="pick" size="lg" unavailable />
            <Menu>
              <Tooltip label="Add">
                <MenuTrigger aria-label="Add" size="lg">
                  <Icon name="add" size="lg" />
                </MenuTrigger>
              </Tooltip>
              <MenuContent side="top" align="start">
                <MenuItem disabled>Add files or photos</MenuItem>
                <MenuItem disabled>Slash commands</MenuItem>
              </MenuContent>
            </Menu>
          </div>
          <Tooltip label="Send">
            <Button
              type="submit"
              aria-label="Send"
              variant="inverse"
              size="lg"
              disabled={!canSend}
              focusableWhenDisabled
              className="rounded-full data-disabled:cursor-default data-disabled:bg-surface-bubble data-disabled:text-text-tertiary data-disabled:opacity-(--opacity-disabled)"
            >
              <Icon name="send" />
            </Button>
          </Tooltip>
        </div>
        <div className={ROW}>
          <ModelMenu />
          <div className="flex items-center gap-2">
            <Button
              unavailable
              className="-me-1 h-control-md cursor-default rounded-sm px-2 py-1 text-label text-text-tertiary opacity-(--opacity-disabled)"
            >
              Auto
            </Button>
            <UsageMeter />
          </div>
        </div>
      </div>
    </form>
  );
}
