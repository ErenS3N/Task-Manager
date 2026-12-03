import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node', // run tests in Node.js, not jsdom
    include: ['__tests__/**/*.test.js'],
    globals: false, // we import describe/it/expect explicitly
    singleFork: true, // better-sqlite3 is a native module
  },
});