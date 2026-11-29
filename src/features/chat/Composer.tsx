'use client';

import { Button } from '@ui-sdk/react/button';
import { Textarea } from '@ui-sdk/react/textarea';
import { useDataSource } from '@/data/DataSourceProvider';
import { Icon } from '@/design-system/icons';
import { IconButton } from '@/design-system/ui/IconButton';
import { Menu, MenuRow, MenuSurface, MenuTrigger } from '@/design-system/ui/Menu';
import { Tip } from '@/design-system/ui/Tip';
import styles from './Chat.module.css';
import { useChat } from './ChatStoreProvider';
import { ModelMenu } from './ModelMenu';
import { UsageMeter } from './UsageMeter';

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
      className={styles.composer}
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
        className={styles.field}
      />
      <div className={styles.controls}>
        <div className={styles.controlRow}>
          <div className={styles.attach}>
            <IconButton label="Select an element" icon="pick" size="lg" unavailable />
            <Menu>
              <Tip label="Add">
                <MenuTrigger aria-label="Add" className={styles.add}>
                  <Icon name="add" size="lg" />
                </MenuTrigger>
              </Tip>
              <MenuSurface aria-label="Add" side="top" align="start">
                <MenuRow disabled>Add files or photos</MenuRow>
                <MenuRow disabled>Slash commands</MenuRow>
              </MenuSurface>
            </Menu>
          </div>
          <Tip label="Send">
            <Button
              type="submit"
              aria-label="Send"
              disabled={!canSend}
              focusableWhenDisabled
              className={styles.send}
            >
              <Icon name="send" />
            </Button>
          </Tip>
        </div>
        <div className={styles.controlRow}>
          <ModelMenu />
          <div className={styles.status}>
            <Button disabled focusableWhenDisabled className={styles.permission}>
              Auto
            </Button>
            <UsageMeter />
          </div>
        </div>
      </div>
    </form>
  );
}
