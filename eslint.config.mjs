// @ts-check
import eslintConfigPrettierFlat from 'eslint-config-prettier/flat';
import withNuxt from './.nuxt/eslint.config.mjs';

export default withNuxt([
  eslintConfigPrettierFlat,
  {
    // Astro's generated types and build output
    ignores: ['astro/.astro/**', 'astro/dist/**'],
  },
  {
    rules: {
      'prefer-template': 'error',
      'vue/html-self-closing': 'off',
    },
  },
  {
    files: ['**/*.vue'],
    rules: {
      'import/first': 'off',
    },
  },
  {
    files: ['app/pages/**/*.vue'],
    rules: {
      'vue/multi-word-component-names': 'off',
    },
  },
]);
