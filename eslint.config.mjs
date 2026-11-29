import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

/**
 * How the code is layered (AGENTS.md, "How we build UI"). Each rule names the one place a
 * dependency may be imported, so there is one place to look and one place to change.
 */
const UI_SDK = {
  group: ['@ui-sdk/*', '@ui-sdk/*/**'],
  message:
    'Import UI SDK only in src/components/ui. Use the wrapper from @/components/ui/<component>; if there is none yet, add one there (AGENTS.md, "Adding a UI SDK component").',
};
const CSS_MODULES = {
  group: ['*.module.css', '**/*.module.css'],
  message:
    'Style with Tailwind classes made of DESIGN.md tokens, not CSS Modules (AGENTS.md, "Styling").',
};
const ICONS = {
  group: ['lucide-react'],
  message: 'Icons come from @/components/ui/icon: add the icon to its `icons` map and use <Icon>.',
};
const CLASS_MERGE = {
  group: ['tailwind-merge', 'clsx', 'classnames'],
  message: 'Join class names with cn from @/lib/cn.',
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // A leading underscore marks a parameter kept for its type or position.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-restricted-imports': ['error', { patterns: [UI_SDK, CSS_MODULES, ICONS, CLASS_MERGE] }],
    },
  },
  {
    // The one place UI SDK and the icon set are imported.
    files: ['src/components/ui/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [CSS_MODULES, CLASS_MERGE] }],
    },
  },
  {
    files: ['src/lib/cn.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [UI_SDK, CSS_MODULES, ICONS] }],
    },
  },
  {
    // Features use components/ui and each other; components/ui never reaches into a feature.
    files: ['src/components/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            CSS_MODULES,
            CLASS_MERGE,
            {
              group: ['@/features/*', '@/features/**', '@/data', '@/data/**'],
              message:
                'src/components/ui is shared by every feature, so it cannot depend on one, or on the data layer.',
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'playwright-report/**',
    'test-results/**',
  ]),
]);

export default eslintConfig;
