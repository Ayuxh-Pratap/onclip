'use client';

import type { Effort, ModelSelection } from '@/data';
import { useDataSource } from '@/data/DataSourceProvider';
import { Icon } from '@/design-system/icons';
import {
  Menu,
  MenuHeading,
  MenuRadioGroup,
  MenuRadioRow,
  MenuRow,
  MenuSection,
  MenuSub,
  MenuSubRow,
  MenuSubSurface,
  MenuSurface,
  MenuTrigger,
} from '@/design-system/ui/Menu';
import styles from './Chat.module.css';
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
      <MenuTrigger aria-label={`Model: ${modelLabel(models, selection)}`} className={styles.model}>
        <Icon name="model" size="lg" className={styles.modelIcon} />
        <span className={styles.modelName}>{modelLabel(models, selection)}</span>
      </MenuTrigger>
      <MenuSurface aria-label="Model and effort" side="top" align="start">
        <MenuSection>
          <MenuHeading>Model</MenuHeading>
          {models.map((model) =>
            model.efforts.length === 0 ? (
              <MenuRow
                key={model.id}
                value={model.id}
                data-checked={selection.modelId === model.id ? '' : undefined}
              >
                {model.name}
              </MenuRow>
            ) : (
              <MenuSub key={model.id}>
                <MenuSubRow data-checked={selection.modelId === model.id ? '' : undefined}>
                  {model.name}
                </MenuSubRow>
                <MenuSubSurface aria-label={`${model.name} effort`}>
                  <MenuRadioGroup
                    value={selection.modelId === model.id ? (selection.effort ?? DEFAULT) : null}
                    onValueChange={(effort) => {
                      void choose({
                        modelId: model.id,
                        effort: effort === DEFAULT ? null : (effort as Effort),
                      });
                    }}
                  >
                    <MenuRadioRow value={DEFAULT}>{effortLabel(null)}</MenuRadioRow>
                    {model.efforts.map((effort) => (
                      <MenuRadioRow key={effort} value={effort}>
                        {effortLabel(effort)}
                      </MenuRadioRow>
                    ))}
                  </MenuRadioGroup>
                </MenuSubSurface>
              </MenuSub>
            ),
          )}
        </MenuSection>
        <MenuSection>
          <MenuRow disabled>Connect another agent</MenuRow>
        </MenuSection>
      </MenuSurface>
    </Menu>
  );
}
