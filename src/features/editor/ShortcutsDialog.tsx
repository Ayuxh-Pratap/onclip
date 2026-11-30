'use client';

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/kbd';
import { useShortcutHint } from '@/components/ui/shortcuts';
import { useEditor } from './EditorStoreProvider';
import { SHORTCUT_GROUPS, SHORTCUTS, shortcutColumns, type ShortcutId } from './shortcuts';

function Row({ id }: { id: ShortcutId }) {
  const { keys, description } = SHORTCUTS[id];
  const hint = useShortcutHint(keys);
  return (
    <div className="flex min-h-control-md items-center justify-between gap-4">
      <dt className="text-text-secondary">{description}</dt>
      <dd className="m-0">
        <Kbd>{hint.text}</Kbd>
      </dd>
    </div>
  );
}

const COLUMNS = shortcutColumns(SHORTCUT_GROUPS);

/**
 * The list of keyboard shortcuts in two columns, opened from Tips, from Help, or with mod+/.
 */
export function ShortcutsDialog() {
  const open = useEditor((state) => state.shortcutsOpen);
  const setOpen = useEditor((state) => state.setShortcutsOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-shortcuts">
        <DialogTitle>Keyboard shortcuts</DialogTitle>
        <DialogDescription>
          Letters work anywhere in the editor, not while you are typing.
        </DialogDescription>
        <div className="grid grid-cols-2 gap-x-6">
          {COLUMNS.map((column, index) => (
            <div key={index} className="flex min-w-0 flex-col gap-4">
              {column.map((group) => (
                <section key={group.title} aria-label={group.title} className="flex flex-col gap-1">
                  <h3 className="m-0 text-label text-text-tertiary">{group.title}</h3>
                  <dl className="m-0 flex flex-col">
                    {group.ids.map((id) => (
                      <Row key={id} id={id} />
                    ))}
                  </dl>
                </section>
              ))}
            </div>
          ))}
        </div>
        <DialogClose>Done</DialogClose>
      </DialogContent>
    </Dialog>
  );
}
