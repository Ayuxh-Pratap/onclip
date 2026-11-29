'use client';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useEditor } from '@/features/editor/EditorStoreProvider';

/** Opens the list of keyboard shortcuts. */
export function TipsButton() {
  const setShortcutsOpen = useEditor((state) => state.setShortcutsOpen);

  return (
    <Button
      variant="raised"
      className="h-pill gap-0-75 rounded-full py-2 ps-2-25 pe-3-5 text-body-strong shadow-float"
      onClick={() => setShortcutsOpen(true)}
    >
      <span className="inline-flex size-icon-xl items-center justify-center">
        <Icon name="tips" size="md" />
      </span>
      Tips
    </Button>
  );
}
