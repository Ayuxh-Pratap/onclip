// Development aid: records the computed style of every element in a set of UI states, so a
// styling rewrite can be compared element by element with scripts/dev/style-diff.mjs.
// usage: node scripts/dev/style-snapshot.mjs <url> <out.json>
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const [url, out] = process.argv.slice(2);

const PROPS = [
  'display',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'width',
  'height',
  'min-width',
  'min-height',
  'max-width',
  'max-height',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-left-radius',
  'border-bottom-right-radius',
  'background-color',
  'background-image',
  'background-clip',
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'font-variant-numeric',
  'text-align',
  'white-space',
  'overflow-x',
  'overflow-y',
  'text-overflow',
  'overflow-wrap',
  'opacity',
  'visibility',
  'z-index',
  'box-shadow',
  'transform',
  'transform-origin',
  'translate',
  'scale',
  'filter',
  'flex-direction',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'align-items',
  'align-self',
  'justify-content',
  'row-gap',
  'column-gap',
  'cursor',
  'pointer-events',
  'outline-style',
  'outline-width',
  'outline-color',
  'outline-offset',
  'transition-property',
  'transition-duration',
  'transition-timing-function',
  'transition-delay',
  'animation-name',
  'animation-duration',
  'stroke',
  'stroke-width',
  'fill',
  'list-style-type',
  'text-decoration-line',
  'content',
  'user-select',
  'resize',
  'touch-action',
  'vertical-align',
  'box-sizing',
  'appearance',
  'scrollbar-width',
  'scrollbar-color',
];

/** Runs in the page. `only` limits the dump to one element (for hover states). */
const dump = ({ props, only }) => {
  const read = (element, pseudo) => {
    const style = getComputedStyle(element, pseudo);
    if (pseudo && (style.content === 'none' || style.content === 'normal')) return undefined;
    const result = {};
    for (const prop of props) result[prop] = style.getPropertyValue(prop);
    return result;
  };
  const describe = (element) =>
    [
      element.tagName.toLowerCase(),
      element.getAttribute('role') ?? '',
      element.getAttribute('data-slot') ?? '',
      element.getAttribute('aria-label') ?? '',
      element.children.length === 0 ? (element.textContent ?? '').slice(0, 24) : '',
    ]
      .filter(Boolean)
      .join('|');
  const elements = only
    ? [document.querySelector('[data-snapshot-target]')].filter(Boolean)
    : [...document.querySelectorAll('body *')].filter(
        (element) =>
          !['SCRIPT', 'STYLE', 'LINK', 'NEXT-ROUTE-ANNOUNCER', 'TEMPLATE'].includes(
            element.tagName,
          ) && !element.closest('next-route-announcer'),
      );
  return elements.map((element) => {
    const box = element.getBoundingClientRect();
    return {
      id: describe(element),
      box: [box.x, box.y, box.width, box.height].map((value) => Math.round(value * 100) / 100),
      style: read(element),
      before: read(element, '::before'),
      after: read(element, '::after'),
    };
  });
};

const button = (page, name) => page.getByRole('button', { name, exact: true }).first();

/** Whole-page states: each starts from a fresh load. */
const STATES = {
  default: async () => {},
  'logo-menu': async (page) => {
    await button(page, 'Editor Shell').click();
    await page.getByRole('menuitem', { name: 'View' }).hover();
    await page.getByRole('menuitem', { name: 'Zoom In' }).waitFor();
  },
  'help-menu': async (page) => {
    await button(page, 'Help').click();
    await page.getByRole('menuitem', { name: 'Keyboard shortcuts' }).hover();
  },
  'model-menu': async (page) => {
    await page.getByRole('button', { name: /^Model:/ }).click();
    await page.getByRole('menuitem').first().hover();
    await page.waitForTimeout(300);
  },
  'add-menu': async (page) => {
    await button(page, 'Add').click();
  },
  usage: async (page) => {
    await button(page, 'Context and plan usage').click();
  },
  shortcuts: async (page) => {
    await button(page, 'Tips').click();
  },
  artifacts: async (page) => {
    await button(page, 'Artifacts').click();
    await page.getByRole('searchbox').fill('zzz');
  },
  preview: async (page) => {
    await page.getByRole('radio', { name: 'Preview' }).click();
  },
  'frame-selected': async (page) => {
    await button(page, 'Home').click();
  },
  tooltip: async (page) => {
    await button(page, 'New chat').hover();
    await page.getByRole('tooltip').first().waitFor();
  },
  'tool-preview': async (page) => {
    await page.getByRole('toolbar').getByRole('button', { name: 'Pan' }).hover();
  },
  'keyboard-focus': async (page) => {
    await button(page, 'New chat').focus();
    await page.keyboard.press('Shift+Tab');
  },
  'sent-message': async (page) => {
    await page.getByRole('textbox', { name: 'Message' }).fill('Make the header taller');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    await page.getByRole('log').evaluate((log) => log.parentElement?.scrollTo(0, 0));
  },
};

/** Hover states: only the hovered element is recorded. */
const HOVERS = {
  'tool-select': (page) => page.getByRole('toolbar').getByRole('button', { name: 'Select' }),
  'tool-pan': (page) => page.getByRole('toolbar').getByRole('button', { name: 'Pan' }),
  'tool-text': (page) => page.getByRole('toolbar').getByRole('button', { name: 'Text' }),
  'tool-start': (page) => page.getByRole('toolbar').getByRole('button', { name: 'Start' }),
  'rail-files': (page) => button(page, 'Files'),
  'rail-artifacts': (page) => button(page, 'Artifacts'),
  'rail-help': (page) => button(page, 'Help'),
  'rail-logo': (page) => button(page, 'Editor Shell'),
  'page-row': (page) => page.getByRole('region', { name: 'Pages' }).getByRole('button').nth(1),
  'page-current': (page) => page.getByRole('region', { name: 'Pages' }).getByRole('button').nth(2),
  'design-row': (page) => page.getByRole('region', { name: 'Designs' }).getByRole('button').nth(1),
  'new-page': (page) => button(page, 'New page'),
  'new-chat': (page) => button(page, 'New chat'),
  'agent-sound': (page) => button(page, 'Agent sound'),
  send: (page) => button(page, 'Send'),
  model: (page) => page.getByRole('button', { name: /^Model:/ }),
  add: (page) => button(page, 'Add'),
  pick: (page) => button(page, 'Select an element'),
  auto: (page) => button(page, 'Auto'),
  usage: (page) => button(page, 'Context and plan usage'),
  'mode-preview': (page) => page.getByRole('radio', { name: 'Preview' }),
  'mode-design': (page) => page.getByRole('radio', { name: 'Design' }),
  tips: (page) => button(page, 'Tips'),
  branch: (page) => page.getByRole('button', { name: /^Branch/ }),
  'handle-sidebar': (page) => page.getByRole('separator', { name: 'Resize sidebar' }),
  'handle-chat': (page) => page.getByRole('separator', { name: 'Resize chat' }),
  'handle-split': (page) => page.getByRole('separator', { name: 'Resize pages and designs' }),
  frame: (page) =>
    page.getByRole('group', { name: 'Canvas' }).getByRole('button', { name: 'Pricing' }),
  'message-copy': (page) => page.getByRole('article').last().getByRole('button', { name: 'Copy' }),
  'prompt-copy': (page) => page.getByRole('article').first().getByRole('button', { name: 'Copy' }),
};

const browser = await chromium.launch();
const result = { states: {}, hovers: {} };

const open = async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.getByRole('group', { name: 'Canvas' }).and(page.locator('[data-placed]')).waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
};

for (const [name, prepare] of Object.entries(STATES)) {
  const page = await open();
  await prepare(page);
  await page.waitForTimeout(700);
  result.states[name] = await page.evaluate(dump, { props: PROPS, only: false });
  await page.close();
  console.log(`state ${name}: ${result.states[name].length} elements`);
}

const page = await open();
for (const [name, locate] of Object.entries(HOVERS)) {
  const target = locate(page);
  try {
    // The copy buttons only show while their message is hovered.
    await target.scrollIntoViewIfNeeded({ timeout: 3000 });
    await target.hover({ timeout: 3000, force: true });
    await page.waitForTimeout(350);
    await target.evaluate((element) => element.setAttribute('data-snapshot-target', ''));
    result.hovers[name] = await page.evaluate(dump, { props: PROPS, only: true });
    await target.evaluate((element) => element.removeAttribute('data-snapshot-target'));
  } catch (error) {
    result.hovers[name] = [{ id: `MISSING: ${String(error).slice(0, 80)}` }];
  }
  await page.mouse.move(700, 450);
  await page.waitForTimeout(150);
}
console.log(`hovers: ${Object.keys(result.hovers).length}`);
await browser.close();
writeFileSync(out, JSON.stringify(result));
