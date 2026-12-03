// Registers task, window, update, and file-dialog IPC handlers.
const { ipcMain, dialog, Menu, Notification } = require('electron');
const fs = require('node:fs');
const { db, VALID_PRIORITY, VALID_STATUS, sanitiseTasks, replaceTasks } = require('./database');
const updater = require('./updater');

const validStatusFilters = new Set(['all', 'To Do', 'In Progress', 'Done']);

function registerIpcHandlers({
  getMainWindow,
  getAddWindow,
  getEditWindow,
  createAddWindow,
  createEditWindow,
  createDetailWindow,
  pushTasksToRenderer,
  refreshTray,
  settingsStore,
}) {
  ipcMain.handle('tasks:get', () => {
    return db.prepare('SELECT * FROM tasks ORDER BY createdAt DESC').all();
  });

  ipcMain.handle('updates:get-state', () => updater.getUpdateState());
  ipcMain.handle('updates:install', (event) => {
    if (
      event.sender !== getMainWindow()?.webContents ||
      updater.getUpdateState().status !== 'downloaded'
    ) {
      return false;
    }

    updater.installUpdate();
    return true;
  });

  ipcMain.handle('window:open-add', () => {
    createAddWindow();
  });

  ipcMain.handle('window:close-add', () => {
    const addWindow = getAddWindow();
    const mainWindow = getMainWindow();
    if (addWindow) addWindow.close();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  ipcMain.handle('tasks:add', (_event, task) => {
    if (!task || typeof task !== 'object' || Array.isArray(task)) return null;

    if (
      typeof task.title !== 'string' ||
      task.title.trim().length === 0 ||
      task.title.length > 120 ||
      !VALID_PRIORITY.includes(task.priority) ||
      !VALID_STATUS.includes(task.status)
    ) {
      return null;
    }

    const now = Date.now();
    console.time('tasks:add');
    const info = db
      .prepare(
        'INSERT INTO tasks (title,status,priority,notes,createdAt,updatedAt) VALUES (?,?,?,?,?,?)'
      )
      .run(task.title, task.status, task.priority, '', now, now);
    console.timeEnd('tasks:add');

    const newTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid);
    pushTasksToRenderer();
    return newTask;
  });

  ipcMain.handle('window:open-edit', (_event, taskId) => {
    createEditWindow(taskId);
  });

  ipcMain.handle('window:close-edit', () => {
    const editWindow = getEditWindow();
    if (editWindow) editWindow.close();
  });

  ipcMain.handle('tasks:getOne', (_event, taskId) => {
    if (!Number.isSafeInteger(taskId) || taskId <= 0) return null;
    return db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) ?? null;
  });

  ipcMain.handle('window:open-detail', (_event, taskId) => {
    createDetailWindow(taskId);
  });

  ipcMain.handle('tasks:getDetail', (_event, taskId) => {
    if (!Number.isSafeInteger(taskId) || taskId <= 0) return null;
    return db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) ?? null;
  });

  ipcMain.handle('tasks:updateNotes', (_event, taskId, notes) => {
    if (
      !Number.isInteger(taskId) ||
      taskId <= 0 ||
      typeof notes !== 'string' ||
      notes.length > 500
    ) {
      return null;
    }

    db.prepare('UPDATE tasks SET notes=?, updatedAt=? WHERE id=?').run(notes, Date.now(), taskId);
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!task) return null;

    pushTasksToRenderer();
    return task;
  });

  ipcMain.handle('tasks:update', (_event, updated) => {
    if (
      !updated ||
      typeof updated !== 'object' ||
      Array.isArray(updated) ||
      typeof updated.title !== 'string' ||
      !Number.isInteger(updated.id) ||
      updated.id <= 0 ||
      updated.title.trim().length === 0 ||
      updated.title.length > 120 ||
      !VALID_PRIORITY.includes(updated.priority) ||
      !VALID_STATUS.includes(updated.status)
    ) {
      return null;
    }

    const updateResult = db
      .prepare('UPDATE tasks SET title=?,status=?,priority=?,updatedAt=? WHERE id=?')
      .run(updated.title, updated.status, updated.priority, Date.now(), updated.id);
    if (updateResult.changes === 0) return null;

    const result = db.prepare('SELECT * FROM tasks WHERE id = ?').get(updated.id);
    pushTasksToRenderer();
    refreshTray();
    return result;
  });

  ipcMain.handle('tasks:cycleStatus', (_event, taskId) => {
    if (!Number.isSafeInteger(taskId) || taskId <= 0) return null;
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!task) return null;

    const next = VALID_STATUS[(VALID_STATUS.indexOf(task.status) + 1) % VALID_STATUS.length];
    db.prepare('UPDATE tasks SET status=?,updatedAt=? WHERE id=?').run(next, Date.now(), taskId);
    const cycled = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);

    if (cycled.status === 'Done') {
      new Notification({ title: 'Task complete', body: cycled.title }).show();
    }

    pushTasksToRenderer();
    refreshTray();
    return cycled;
  });

  ipcMain.handle('tasks:clearAll', async () => {
    const result = await dialog.showMessageBox(getMainWindow(), {
      type: 'warning',
      title: 'Clear All Tasks',
      message: 'Clear every task?',
      detail: 'This action cannot be undone.',
      buttons: ['Clear All', 'Cancel'],
      defaultId: 1,
      cancelId: 1,
    });

    if (result.response !== 0) return false;
    db.prepare('DELETE FROM tasks').run();
    pushTasksToRenderer();
    return true;
  });

  ipcMain.handle('tasks:delete', async (_event, taskId) => {
    if (!Number.isSafeInteger(taskId) || taskId <= 0) return false;
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!task) return false;

    const result = await dialog.showMessageBox(getMainWindow(), {
      type: 'warning',
      title: 'Delete Task',
      message: `Delete "${task.title}"?`,
      detail: 'This action cannot be undone.',
      buttons: ['Delete', 'Cancel'],
      defaultId: 1,
      cancelId: 1,
    });

    if (result.response !== 0) return false;
    db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);
    pushTasksToRenderer();
    refreshTray();
    return true;
  });

  ipcMain.handle('menu:showTaskContext', (_event, taskId) => {
    if (!Number.isSafeInteger(taskId) || taskId <= 0) return false;
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!task) return false;

    const menu = Menu.buildFromTemplate([
      {
        label: 'Edit Task',
        click: () => createEditWindow(taskId),
      },
      { type: 'separator' },
      {
        label: `Delete "${task.title}"`,
        click: async () => {
          const result = await dialog.showMessageBox(getMainWindow(), {
            type: 'warning',
            title: 'Delete Task',
            message: `Delete "${task.title}"?`,
            detail: 'This action cannot be undone.',
            buttons: ['Delete', 'Cancel'],
            defaultId: 1,
            cancelId: 1,
          });
          if (result.response === 0) {
            const deleteResult = db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);
            if (deleteResult.changes > 0) pushTasksToRenderer();
          }
        },
      },
    ]);

    menu.popup({ window: getMainWindow() });
  });

  ipcMain.handle('dialog:openFile', async () => {
    const mainWindow = getMainWindow();
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return false;
    try {
      const loaded = JSON.parse(fs.readFileSync(result.filePaths[0], 'utf8'));
      replaceTasks(sanitiseTasks(loaded));
      pushTasksToRenderer();
      return true;
    } catch (err) {
      dialog.showMessageBox(mainWindow, {
        type: 'error',
        message: 'Could not read file',
        detail: err.message,
      });
      return false;
    }
  });

  ipcMain.handle('dialog:saveFile', async () => {
    const mainWindow = getMainWindow();
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: 'tasks.json',
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
    });
    if (result.canceled || !result.filePath) return false;
    try {
      const taskRows = db.prepare('SELECT * FROM tasks ORDER BY createdAt DESC').all();
      fs.writeFileSync(result.filePath, JSON.stringify(taskRows, null, 2), 'utf8');
      return true;
    } catch (err) {
      dialog.showMessageBox(mainWindow, {
        type: 'error',
        message: 'Could not save file',
        detail: err.message,
      });
      return false;
    }
  });

  ipcMain.on('settings:saveFilter', (_event, filter) => {
    if (!validStatusFilters.has(filter)) return;
    settingsStore.set('activeFilter', filter);
  });
}

module.exports = { registerIpcHandlers };
