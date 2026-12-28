// @ts-check
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/dist/', '**/coverage/', '**/playwright-report/', '**/test-results/']),
  {
    files: ['**/*.{js,ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: { parserOptions: { projectService: true } },
  },
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
  },
  {
    // Components read and write through hooks and repositories only.
    files: ['apps/web/src/**/*.tsx'],
    rules: {
      'no-restricted-globals': ['error', 'fetch'],
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: ['dexie', 'dexie-react-hooks'],
          patterns: [{ group: ['**/db/database.ts'], allowTypeImports: true }],
        },
      ],
    },
  },
  {
    // Routes speak HTTP, services decide and repositories talk to the database.
    files: ['apps/api/src/modules/**/*-routes.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        { patterns: ['drizzle-orm*', 'pg', '**/db/*', '**/*-repository.ts'] },
      ],
    },
  },
  {
    files: ['apps/api/src/modules/**/*-service.ts', 'apps/api/src/modules/**/*-repository.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        { patterns: ['express*', '**/middleware/*'] },
      ],
    },
  },
);
