'use client';

import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@ui-sdk/react/dialog';
import { useShortcutHint } from '@ui-sdk/react/shortcuts';
import { useEditor } from './EditorStoreProvider';
import { SHORTCUT_GROUPS, SHORTCUTS, type ShortcutId } from './shortcuts';
import styles from './ShortcutsDialog.module.css';

function Row({ id }: { id: ShortcutId }) {
  const { keys, description } = SHORTCUTS[id];
  const hint = useShortcutHint(keys);
  return (
    <div className={styles.row}>
      <dt className={styles.description}>{description}</dt>
      <dd className={styles.keys}>
        <kbd className={styles.key}>{hint.text}</kbd>
      </dd>
    </div>
  );
}

/** The list of keyboard shortcuts, opened from Tips, from Help, or with mod+/. */
export function ShortcutsDialog() {
  const open = useEditor((state) => state.shortcutsOpen);
  const setOpen = useEditor((state) => state.setShortcutsOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogBackdrop className={styles.backdrop} />
      <DialogContent className={styles.dialog}>
        <DialogTitle className={styles.title}>Keyboard shortcuts</DialogTitle>
        <DialogDescription className={styles.intro}>
          Letters work while the canvas has focus, not while you are typing.
        </DialogDescription>
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title} aria-label={group.title} className={styles.group}>
            <h3 className={styles.heading}>{group.title}</h3>
            <dl className={styles.list}>
              {group.ids.map((id) => (
                <Row key={id} id={id} />
              ))}
            </dl>
          </section>
        ))}
        <DialogClose className={styles.close}>Done</DialogClose>
      </DialogContent>
    </Dialog>
  );
}
