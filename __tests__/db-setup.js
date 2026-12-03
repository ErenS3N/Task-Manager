const Database = require("better-sqlite3");

// Valid constants: copied from src/main.js
const VALID_STATUS = ["To Do", "In Progress", "Done"];
const VALID_PRIORITY = ["Low", "Medium", "High"];
const STATUS_ORDER = ["To Do", "In Progress", "Done"];

/**
 * Creates a fresh in-memory SQLite database with the tasks table.
 * Call this inside beforeEach() so every test gets a clean database.
 */
function createTestDb() {
  const db = new Database(":memory:");

  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      status TEXT DEFAULT 'To Do',
      priority TEXT DEFAULT 'Medium',
      notes TEXT DEFAULT '',
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER
    )
  `);

  return db;
}

function addTask(db, task) {
  const notes = task?.notes === undefined ? "" : task.notes;

  if (
    !task ||
    typeof task.title !== "string" ||
    task.title.trim().length === 0 ||
    task.title.length > 120 ||
    !VALID_PRIORITY.includes(task.priority) ||
    !VALID_STATUS.includes(task.status) ||
    typeof notes !== "string" ||
    notes.length > 500
  ) {
    return null;
  }

  const now = Date.now();
  const info = db
    .prepare(
      "INSERT INTO tasks (title, status, priority, notes, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)",
    )
    .run(task.title, task.status, task.priority, notes, now, now);

  return db
    .prepare("SELECT * FROM tasks WHERE id = ?")
    .get(info.lastInsertRowid);
}

function updateTask(db, taskId, updates) {
  const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(taskId);

  if (!task) return null;

  const title = updates.title !== undefined ? updates.title : task.title;
  const priority =
    updates.priority !== undefined ? updates.priority : task.priority;
  const status = updates.status !== undefined ? updates.status : task.status;

  if (
    typeof title !== "string" ||
    title.trim().length === 0 ||
    title.length > 120 ||
    !VALID_PRIORITY.includes(priority) ||
    !VALID_STATUS.includes(status)
  ) {
    return null;
  }

  db.prepare(
    "UPDATE tasks SET title = ?, priority = ?, status = ?, updatedAt = ? WHERE id = ?",
  ).run(title, priority, status, Date.now(), taskId);

  return db.prepare("SELECT * FROM tasks WHERE id = ?").get(taskId);
}

function cycleStatus(db, taskId) {
  const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(taskId);

  if (!task) return null;

  const idx = STATUS_ORDER.indexOf(task.status);
  const nextStatus = STATUS_ORDER[(idx + 1) % STATUS_ORDER.length];

  db.prepare("UPDATE tasks SET status = ?, updatedAt = ? WHERE id = ?").run(
    nextStatus,
    Date.now(),
    taskId,
  );

  return db.prepare("SELECT * FROM tasks WHERE id = ?").get(taskId);
}

function deleteTask(db, taskId) {
  const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(taskId);

  if (!task) return null;

  db.prepare("DELETE FROM tasks WHERE id = ?").run(taskId);

  return taskId;
}

module.exports = {
  createTestDb,
  addTask,
  updateTask,
  cycleStatus,
  deleteTask,
  VALID_STATUS,
  VALID_PRIORITY,
  STATUS_ORDER,
};
