const js = require('@eslint/js');
const prettierConfig = require('eslint-config-prettier');

const readonlyGlobals = (names) => Object.fromEntries(names.map((name) => [name, 'readonly']));

const nodeGlobals = readonlyGlobals([
  'Buffer',
  'clearImmediate',
  'clearInterval',
  'clearTimeout',
  'console',
  '__dirname',
  '__filename',
  '__non_webpack_require__',
  'process',
  'require',
  'setImmediate',
  'setInterval',
  'setTimeout',
  'module',
  'URL',
]);

const rendererGlobals = readonlyGlobals([
  'cancelAnimationFrame',
  'console',
  'document',
  'getComputedStyle',
  'HTMLElement',
  'localStorage',
  'location',
  'navigator',
  'requestAnimationFrame',
  'ResizeObserver',
  'sessionStorage',
  'setTimeout',
  'URL',
  'URLSearchParams',
  'process',
  'window',
]);

module.exports = [
  {
    ignores: [
      '.webpack/**',
      'out/**',
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['src/**/*.js', '__tests__/**/*.js', 'e2e/**/*.js', 'scripts/**/*.js', '*.{js,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: {
      eqeqeq: 'error',
      'no-console': 'off',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
    },
  },
  {
    files: [
      'src/main.js',
      'src/database.js',
      'src/ipc.js',
      'src/updater.js',
      'src/task-store.js',
      'src/**/preload.js',
      '__tests__/**/*.js',
      'e2e/**/*.js',
      'scripts/**/*.js',
      '*.{js,mjs,cjs}',
    ],
    languageOptions: {
      globals: nodeGlobals,
    },
  },
  {
    files: ['src/main.js'],
    languageOptions: {
      globals: readonlyGlobals([
        'ADD_WINDOW_PRELOAD_WEBPACK_ENTRY',
        'ADD_WINDOW_WEBPACK_ENTRY',
        'DETAIL_WINDOW_PRELOAD_WEBPACK_ENTRY',
        'DETAIL_WINDOW_WEBPACK_ENTRY',
        'EDIT_WINDOW_PRELOAD_WEBPACK_ENTRY',
        'EDIT_WINDOW_WEBPACK_ENTRY',
        'MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY',
        'MAIN_WINDOW_WEBPACK_ENTRY',
      ]),
    },
  },
  {
    files: [
      'src/renderer.js',
      'src/main-window/renderer.js',
      'src/add-window/add.js',
      'src/edit-window/edit.js',
      'src/detail-window/detail.js',
    ],
    languageOptions: {
      globals: rendererGlobals,
    },
  },
  prettierConfig,
];
