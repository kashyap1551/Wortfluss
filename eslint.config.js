import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/', 'legacy/', 'local/', 'test-results/', 'eval-runs/', 'playwright-report/', 'node_modules/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { files: ['src/**/*.ts'], languageOptions: { globals: globals.browser } },
  { files: ['scripts/**/*.ts', 'server/**/*.ts', 'api/**/*.ts', 'tests/**/*.ts', 'e2e/**/*.ts', '*.ts', '*.js'], languageOptions: { globals: globals.node } },
);
