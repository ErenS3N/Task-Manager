// Owns the application database, task validation constants, and task-file helpers.
const { app } = require('electron');
const path = require('node:path');
const Database = require('better-sqlite3');

const dbPath = path.join(app.getPath('userData'), 'tasks.db');
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'To Do',
    priority    TEXT NOT NULL DEFAULT 'Medium',
    notes       TEXT NOT NULL DEFAULT '',
    createdAt   INTEGER NOT NULL,
    updatedAt   INTEGER NOT NULL
  )
`);

const VALID_PRIORITY = ['Low', 'Medium', 'High'];
const VALID_STATUS = ['To Do', 'In Progress', 'Done'];
const STATUS_ORDER = ['To Do', 'In Progress', 'Done'];

function sanitiseTasks(parsed) {
  if (!Array.isArray(parsed)) {
    throw new Error('The task file must contain a list of tasks.');
  }

  const seenIds = new Set();

  return parsed.map((task) => {
    if (!task || typeof task !== 'object' || Array.isArray(task)) {
      throw new Error('Each task must be an object.');
    }

    const id = Number(task.id);
    if (!Number.isSafeInteger(id) || id <= 0 || seenIds.has(id)) {
      throw new Error('Each task must have a unique positive whole-number ID.');
    }
    seenIds.add(id);

    const now = Date.now();
    const createdAt =
      Number.isSafeInteger(task.createdAt) && task.createdAt >= 0 ? task.createdAt : now;
    const updatedAt =
      Number.isSafeInteger(task.updatedAt) && task.updatedAt >= 0 ? task.updatedAt : createdAt;
    const notes = task.notes === undefined ? '' : task.notes;

    if (typeof notes !== 'string' || notes.length > 500) {
      throw new Error('Task notes must be a string of 500 characters or fewer.');
    }

    return {
      id,
      title: String(task.title).slice(0, 120),
      priority: VALID_PRIORITY.includes(task.priority) ? task.priority : 'Low',
      status: VALID_STATUS.includes(task.status) ? task.status : 'To Do',
      notes,
      createdAt,
      updatedAt,
    };
  });
}

const insertTask = db.prepare(
  'INSERT INTO tasks (id,title,status,priority,notes,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?)'
);

const insertTasks = db.transaction((records) => {
  for (const task of records) {
    insertTask.run(
      task.id,
      task.title,
      task.status,
      task.priority,
      task.notes,
      task.createdAt,
      task.updatedAt
    );
  }
});

const replaceTasks = db.transaction((records) => {
  db.prepare('DELETE FROM tasks').run();
  insertTasks(records);
});

module.exports = {
  db,
  VALID_PRIORITY,
  VALID_STATUS,
  STATUS_ORDER,
  sanitiseTasks,
  replaceTasks,
};
