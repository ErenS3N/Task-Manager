const js = require('@eslint/js');
const prettierConfig = require('eslint-config-prettier');

module.exports = [
  {
    ignores: ['.webpack/**', 'out/**', 'test-results/**', 'playwright-report/**'],
  },

  js.configs.recommended,

  // Main process: Node.js globals
  {
    files: ['src/main.js', 'src/database.js', 'src/ipc.js', 'src/updater.js', 'src/**/preload.js'],
    languageOptions: {
      globals: {
        require: 'readonly',
        module: 'readonly',
        exports: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        process: 'readonly',
        console: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        URL: 'readonly',

        // Webpack-injected constants (Electron Forge)
        MAIN_WINDOW_WEBPACK_ENTRY: 'readonly',
        MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY: 'readonly',
        ADD_WINDOW_WEBPACK_ENTRY: 'readonly',
        ADD_WINDOW_PRELOAD_WEBPACK_ENTRY: 'readonly',
        EDIT_WINDOW_WEBPACK_ENTRY: 'readonly',
        EDIT_WINDOW_PRELOAD_WEBPACK_ENTRY: 'readonly',
        DETAIL_WINDOW_WEBPACK_ENTRY: 'readonly',
        DETAIL_WINDOW_PRELOAD_WEBPACK_ENTRY: 'readonly',
        __non_webpack_require__: 'readonly',
      },
    },
  },

  {
    files: ['eslint.config.cjs', 'forge.config.js', 'webpack*.js', '__tests__/**/*.js'],
    languageOptions: {
      globals: {
        require: 'readonly',
        module: 'readonly',
        exports: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        process: 'readonly',
        console: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
      },
    },
  },

  // Renderer process: browser globals
  {
    files: ['src/**/*.js'],
    ignores: ['src/main.js', 'src/**/preload.js'],
    languageOptions: {
      globals: {
        document: 'readonly',
        getComputedStyle: 'readonly',
        window: 'readonly',
        console: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        requestAnimationFrame: 'readonly',
        ResizeObserver: 'readonly',
        URLSearchParams: 'readonly',
      },
    },
  },

  {
    files: ['e2e/helpers.js'],
    rules: {
      'no-empty-pattern': 'off',
    },
  },

  {
    rules: {
      'no-unused-vars': 'warn',
      eqeqeq: 'error',
      'no-console': 'off',
    },
  },

  prettierConfig, // must be last
];
