const { app } = require('electron');
const path = require('node:path');
const Database = app.isPackaged
  ? __non_webpack_require__(path.join(process.resourcesPath, 'better-sqlite3'))
  : require('better-sqlite3');
const { createTaskStore, VALID_PRIORITY, VALID_STATUS } = require('./task-store');

const dbPath = path.join(app.getPath('userData'), 'tasks.db');
const db = new Database(dbPath);
const taskStore = createTaskStore(db);

module.exports = { db, taskStore, VALID_PRIORITY, VALID_STATUS };
