const Database = require('better-sqlite3');
const { createTaskStore } = require('../src/task-store');

function createTestDatabase() {
  const db = new Database(':memory:');
  const store = createTaskStore(db);
  return { db, store };
}

function validTask(overrides = {}) {
  return {
    title: 'Review unit testing guide',
    status: 'To Do',
    priority: 'Medium',
    ...overrides,
  };
}

module.exports = { createTestDatabase, validTask };
