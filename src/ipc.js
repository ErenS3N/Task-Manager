const { dialog, ipcMain, Menu, Notification } = require('electron');

function registerIpcHandlers({
  taskStore,
  settingsStore,
  updater,
  getMainWindow,
  getAddWindow,
  getEditWindow,
  createAddWindow,
  createEditWindow,
  createDetailWindow,
  pushTasksToRenderer,
  refreshTray,
  openTasksFile,
  saveTasksFile,
}) {
  ipcMain.handle('tasks:get', () => taskStore.getAll());

  ipcMain.handle('updates:get-state', () => updater.getState());
  ipcMain.handle('updates:install', (event) => updater.install(event.sender));

  ipcMain.handle('window:open-add', () => createAddWindow());
  ipcMain.handle('window:close-add', () => {
    const addWindow = getAddWindow();
    if (addWindow) addWindow.close();
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  ipcMain.handle('tasks:add', (_event, task) => {
    console.time('tasks:add');
    const newTask = taskStore.add(task);
    console.timeEnd('tasks:add');
    if (!newTask) return null;

    pushTasksToRenderer();
    return newTask;
  });

  ipcMain.handle('window:open-edit', (_event, taskId) => createEditWindow(taskId));
  ipcMain.handle('window:close-edit', () => {
    const editWindow = getEditWindow();
    if (editWindow) editWindow.close();
  });
  ipcMain.handle('tasks:getOne', (_event, taskId) => taskStore.getById(taskId));
  ipcMain.handle('window:open-detail', (_event, taskId) => createDetailWindow(taskId));
  ipcMain.handle('tasks:getDetail', (_event, taskId) => taskStore.getById(taskId));

  ipcMain.handle('tasks:updateNotes', (_event, taskId, notes) => {
    const task = taskStore.updateNotes(taskId, notes);
    if (!task) return null;

    pushTasksToRenderer();
    return task;
  });

  ipcMain.handle('tasks:update', (_event, updated) => {
    const result = taskStore.update(updated);
    if (!result) return null;

    pushTasksToRenderer();
    refreshTray();
    return result;
  });

  ipcMain.handle('tasks:cycleStatus', (_event, taskId) => {
    const cycled = taskStore.cycleStatus(taskId);
    if (!cycled) return null;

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

    taskStore.clearAll();
    pushTasksToRenderer();
    return true;
  });

  ipcMain.handle('tasks:delete', async (_event, taskId) => {
    if (!Number.isSafeInteger(taskId) || taskId <= 0) return false;
    const task = taskStore.getById(taskId);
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

    taskStore.delete(taskId);
    pushTasksToRenderer();
    refreshTray();
    return true;
  });

  ipcMain.handle('menu:showTaskContext', (_event, taskId) => {
    if (!Number.isSafeInteger(taskId) || taskId <= 0) return false;
    const task = taskStore.getById(taskId);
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
          if (result.response === 0 && taskStore.delete(taskId)) {
            pushTasksToRenderer();
          }
        },
      },
    ]);

    menu.popup({ window: getMainWindow() });
  });

  ipcMain.handle('dialog:openFile', () => openTasksFile());
  ipcMain.handle('dialog:saveFile', () => saveTasksFile());
  ipcMain.on('settings:saveFilter', (_event, filter) => {
    if (['all', 'To Do', 'In Progress', 'Done'].includes(filter)) {
      settingsStore.set('activeFilter', filter);
    }
  });
}

module.exports = { registerIpcHandlers };
