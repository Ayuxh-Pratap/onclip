'use client';

import { Icon } from '@/components/ui/icon';
import type { Effort, ModelSelection } from '@/data';
import { useDataSource } from '@/data/DataSourceProvider';
import {
  Menu,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuItem,
  MenuGroup,
  MenuSub,
  MenuSubTrigger,
  MenuSubContent,
  MenuContent,
  MenuTrigger,
} from '@/components/ui/menu';
import { useChat } from './ChatStoreProvider';
import { effortLabel, modelLabel } from './format';

const DEFAULT = 'default';

/** Chooses the model and, where the model has levels, its effort. */
export function ModelMenu() {
  const source = useDataSource();
  const models = useChat((state) => state.models);
  const selection = useChat((state) => state.selection);
  const setSelection = useChat((state) => state.setSelection);

  const choose = async (next: ModelSelection): Promise<void> => {
    setSelection(await source.setModel(next));
  };

  return (
    <Menu
      onAction={(modelId) => {
        void choose({ modelId, effort: null });
      }}
    >
      <MenuTrigger
        aria-label={`Model: ${modelLabel(models, selection)}`}
        className="h-control-md min-w-0 gap-2 px-2 py-1 text-label"
      >
        {/* An 18px glyph in a 16px box, so the label keeps its place. */}
        <Icon
          name="model"
          size="lg"
          className="mx-[calc((var(--spacing-icon-md)-var(--spacing-icon-lg))/2)]"
        />
        <span className="truncate">{modelLabel(models, selection)}</span>
      </MenuTrigger>
      <MenuContent side="top" align="start">
        <MenuGroup>
          <MenuGroupLabel>Model</MenuGroupLabel>
          {models.map((model) =>
            model.efforts.length === 0 ? (
              <MenuItem
                key={model.id}
                value={model.id}
                data-checked={selection.modelId === model.id ? '' : undefined}
              >
                {model.name}
              </MenuItem>
            ) : (
              <MenuSub key={model.id}>
                <MenuSubTrigger data-checked={selection.modelId === model.id ? '' : undefined}>
                  {model.name}
                </MenuSubTrigger>
                <MenuSubContent>
                  <MenuRadioGroup
                    value={selection.modelId === model.id ? (selection.effort ?? DEFAULT) : null}
                    onValueChange={(effort) => {
                      void choose({
                        modelId: model.id,
                        effort: effort === DEFAULT ? null : (effort as Effort),
                      });
                    }}
                  >
                    <MenuRadioItem value={DEFAULT}>{effortLabel(null)}</MenuRadioItem>
                    {model.efforts.map((effort) => (
                      <MenuRadioItem key={effort} value={effort}>
                        {effortLabel(effort)}
                      </MenuRadioItem>
                    ))}
                  </MenuRadioGroup>
                </MenuSubContent>
              </MenuSub>
            ),
          )}
        </MenuGroup>
        <MenuGroup>
          <MenuItem disabled>Connect another agent</MenuItem>
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
}
