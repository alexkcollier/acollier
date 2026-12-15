// @ts-check
import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/.astro/**', '**/dist/**', '.netlify/**', '.data/**']),
  eslint.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['astro/src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    rules: {
      'prefer-template': 'error',
      // TypeScript already checks these, and knows about Node and the browser.
      'no-undef': 'off',
    },
  },
  prettier,
);
