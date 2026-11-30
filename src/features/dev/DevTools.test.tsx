import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DevTools, devToolsEnabled } from './DevTools';

describe('dev tools', () => {
  it('are on only in development', () => {
    expect(devToolsEnabled('development')).toBe(true);
    expect(devToolsEnabled('production')).toBe(false);
    expect(devToolsEnabled('test')).toBe(false);
    expect(devToolsEnabled(undefined)).toBe(false);
  });

  it('render nothing outside development', () => {
    const { container } = render(<DevTools />);
    expect(container).toBeEmptyDOMElement();
  });
});
