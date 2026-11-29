import type { ComponentProps, ElementType } from 'react';

/**
 * A UI SDK part's props with a plain string `className`. UI SDK also accepts a function of the
 * part's state there; these components style state with Tailwind's `data-*:` variants instead,
 * so a class name is always a string that `cn` can merge.
 */
export type Styled<T extends ElementType> = Omit<ComponentProps<T>, 'className'> & {
  className?: string;
};
