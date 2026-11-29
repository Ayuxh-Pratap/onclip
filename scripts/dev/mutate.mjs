// Development aid: breaks one rule at a time and checks that a unit test notices.
// A test suite that stays green on broken code is testing nothing.
// usage: node scripts/dev/mutate.mjs
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const MUTATIONS = [
  {
    name: 'camera fit ignores the rail',
    file: 'src/features/canvas/camera.ts',
    find: 'left: layout.rail + panels.sidebar + layout.fitMargin,',
    replace: 'left: panels.sidebar + layout.fitMargin,',
  },
  {
    name: 'camera fit is not pushed clear of the padding',
    file: 'src/features/canvas/camera.ts',
    find: 'x: x - offset.left + offset.right,',
    replace: 'x,',
  },
  {
    name: 'a frame title shows at any zoom',
    file: 'src/features/canvas/camera.ts',
    find: 'zoom >= layout.frameTitleMinZoom',
    replace: 'zoom >= 0',
  },
  {
    name: 'panel clearance forgets its gap',
    file: 'src/features/editor/panels.ts',
    find: '? windowWidth - switchBox.right - layout.clearanceGap',
    replace: '? windowWidth - switchBox.right',
  },
  {
    name: 'panel width is not held above its minimum',
    file: 'src/features/editor/panels.ts',
    find: 'Math.round(Math.min(max, Math.max(PANEL_LIMITS[panel].min, width)))',
    replace: 'Math.round(Math.min(max, width))',
  },
  {
    name: 'Pages may be dragged under its floor',
    file: 'src/features/left-panel/page-split.ts',
    find: 'Math.max(height, SECTION_FLOOR),',
    replace: 'height,',
  },
  {
    name: 'a prompt pins only at the very top',
    file: 'src/features/chat/sticky-plan.ts',
    find: 'top <= pinTop',
    replace: 'top <= 0',
  },
  {
    name: 'the next prompt does not push the pinned one',
    file: 'src/features/chat/sticky-plan.ts',
    find: 'nextTop < pinTop + height + pinGap ? nextTop - pinGap - height - pinTop : null',
    replace: 'null',
  },
  {
    name: 'the spring has no damping',
    file: 'src/lib/spring.ts',
    find: '- damping * spring.velocity',
    replace: '',
  },
  {
    name: 'a folded group keeps its width',
    file: 'src/features/canvas/fold.ts',
    find: 'width: geometry.natural * c,',
    replace: 'width: geometry.natural,',
  },
  {
    name: 'a pressed toolbar control still shows its card',
    file: 'src/features/canvas/tool-preview.ts',
    find: 'if (state.dismissed === id || state.current === id) return state;',
    replace: 'if (state.current === id) return state;',
  },
  {
    name: 'Preview leaves the panels shown',
    file: 'src/features/editor/store.ts',
    find: "const hidden = state.mode === 'preview' || state.chromeHidden;",
    replace: 'const hidden = state.chromeHidden;',
  },
  {
    name: 'an empty message is sent',
    file: 'src/data/memory/memory-data-source.ts',
    find: "if (trimmed === '') throw new DataSourceError('A message needs some text.');",
    replace: '',
  },
  {
    name: 'a share loses its half layout unit',
    file: 'src/lib/share.ts',
    find: '(pixels + LAYOUT_UNIT / 2)',
    replace: '(pixels - LAYOUT_UNIT / 2)',
  },
  {
    name: 'any key counts as keyboard navigation, so a shortcut draws the focus ring',
    file: 'src/lib/focus-modality.ts',
    find: 'NAVIGATION_KEYS.has(key);',
    replace: 'key.length > 0;',
  },
  {
    name: 'a tool chosen with the pointer keeps focus',
    file: 'src/features/canvas/Toolbar.tsx',
    find: "if (event.detail > 0) runCanvasCommand('focus');",
    replace: "if (event.detail < 0) runCanvasCommand('focus');",
  },
  {
    name: 'a selected frame ignores a second press instead of refusing it',
    file: 'src/features/canvas/Frame.tsx',
    find: 'else details.cancel();',
    replace: '',
  },
  {
    name: 'the class merger forgets that transparent is a colour',
    file: 'src/lib/cn.ts',
    find: ", 'transparent', 'current', 'inherit'],",
    replace: '],',
  },
];

let caught = 0;
for (const mutation of MUTATIONS) {
  const original = readFileSync(mutation.file, 'utf8');
  if (!original.includes(mutation.find)) {
    console.log(`SKIPPED  ${mutation.name}: the code to break was not found`);
    continue;
  }
  writeFileSync(mutation.file, original.replace(mutation.find, mutation.replace));
  let failed = false;
  try {
    execSync('npx vitest run src', { stdio: 'pipe' });
  } catch {
    failed = true;
  } finally {
    writeFileSync(mutation.file, original);
  }
  if (failed) caught += 1;
  console.log(`${failed ? 'caught ' : 'MISSED '}  ${mutation.name}`);
}
console.log(
  `\n${caught} of ${MUTATIONS.length} breaks were caught by the unit and component tests.`,
);
process.exit(caught === MUTATIONS.length ? 0 : 1);
