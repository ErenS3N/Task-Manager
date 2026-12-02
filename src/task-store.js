const VALID_PRIORITY = ['Low', 'Medium', 'High'];
const VALID_STATUS = ['To Do', 'In Progress', 'Done'];

function createTaskStore(db) {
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
  const replaceAll = db.transaction((records) => {
    db.prepare('DELETE FROM tasks').run();
    insertTasks(records);
  });

  return {
    getAll() {
      return db.prepare('SELECT * FROM tasks ORDER BY createdAt DESC').all();
    },

    getById(taskId) {
      if (!Number.isSafeInteger(taskId) || taskId <= 0) return null;
      return db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) ?? null;
    },

    add(task) {
      const notes = task?.notes === undefined ? '' : task.notes;
      if (
        !task ||
        typeof task !== 'object' ||
        Array.isArray(task) ||
        typeof task.title !== 'string' ||
        task.title.trim().length === 0 ||
        task.title.length > 120 ||
        typeof notes !== 'string' ||
        notes.length > 500 ||
        !VALID_PRIORITY.includes(task.priority) ||
        !VALID_STATUS.includes(task.status)
      ) {
        return null;
      }

      const now = Date.now();
      const result = db
        .prepare(
          'INSERT INTO tasks (title,status,priority,notes,createdAt,updatedAt) VALUES (?,?,?,?,?,?)'
        )
        .run(task.title, task.status, task.priority, notes, now, now);

      return db.prepare('SELECT * FROM tasks WHERE id = ?').get(result.lastInsertRowid);
    },

    update(updated) {
      if (
        !updated ||
        typeof updated !== 'object' ||
        Array.isArray(updated) ||
        !Number.isSafeInteger(updated.id) ||
        updated.id <= 0
      ) {
        return null;
      }

      const current = db.prepare('SELECT * FROM tasks WHERE id = ?').get(updated.id);
      if (!current) return null;

      const title = updated.title === undefined ? current.title : updated.title;
      const priority = updated.priority === undefined ? current.priority : updated.priority;
      const status = updated.status === undefined ? current.status : updated.status;
      if (
        typeof title !== 'string' ||
        title.trim().length === 0 ||
        title.length > 120 ||
        !VALID_PRIORITY.includes(priority) ||
        !VALID_STATUS.includes(status)
      ) {
        return null;
      }

      const result = db
        .prepare('UPDATE tasks SET title=?,status=?,priority=?,updatedAt=? WHERE id=?')
        .run(title, status, priority, Date.now(), updated.id);

      if (result.changes === 0) return null;
      return db.prepare('SELECT * FROM tasks WHERE id = ?').get(updated.id);
    },

    updateNotes(taskId, notes) {
      if (
        !Number.isSafeInteger(taskId) ||
        taskId <= 0 ||
        typeof notes !== 'string' ||
        notes.length > 500
      ) {
        return null;
      }

      db.prepare('UPDATE tasks SET notes=?, updatedAt=? WHERE id=?').run(notes, Date.now(), taskId);

      return db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) ?? null;
    },

    cycleStatus(taskId) {
      if (!Number.isSafeInteger(taskId) || taskId <= 0) return null;
      const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
      if (!task) return null;

      const next = VALID_STATUS[(VALID_STATUS.indexOf(task.status) + 1) % VALID_STATUS.length];
      db.prepare('UPDATE tasks SET status=?,updatedAt=? WHERE id=?').run(next, Date.now(), taskId);

      return db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    },

    delete(taskId) {
      if (!Number.isSafeInteger(taskId) || taskId <= 0) return null;
      const result = db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);
      return result.changes > 0 ? taskId : null;
    },

    replaceAll(records) {
      replaceAll(records);
    },

    clearAll() {
      db.prepare('DELETE FROM tasks').run();
    },

    markAllDone() {
      db.prepare("UPDATE tasks SET status='Done', updatedAt=? WHERE status != 'Done'").run(
        Date.now()
      );
    },

    deleteDone() {
      db.prepare("DELETE FROM tasks WHERE status = 'Done'").run();
    },

    getIncompleteCount() {
      return db.prepare("SELECT COUNT(*) AS cnt FROM tasks WHERE status != 'Done'").get().cnt;
    },

    getTrayStatusCounts() {
      return db
        .prepare(
          `
        SELECT
          EXISTS(SELECT 1 FROM tasks WHERE status = 'Done') AS hasDoneTasks,
          EXISTS(SELECT 1 FROM tasks WHERE status != 'Done') AS hasIncompleteTasks
      `
        )
        .get();
    },
  };
}

module.exports = { createTaskStore, VALID_PRIORITY, VALID_STATUS };
