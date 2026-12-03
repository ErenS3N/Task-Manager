const { app, BrowserWindow, Menu, dialog, Tray, nativeImage } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const Store = require('electron-store').default;
const { db, sanitiseTasks, replaceTasks } = require('./database');
const { registerIpcHandlers } = require('./ipc');
const { initializeUpdater, checkForUpdates, getUpdateState } = require('./updater');

// Create a store instance for managing application settings.
const settingsStore = new Store({
  name: 'settings',
  defaults: {
    windowState: { width: 800, height: 623 },
    activeFilter: 'All',
  },
});

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (require('electron-squirrel-startup')) {
  app.quit();
}

// ── Module-scope window / tray references ─────────────────────────────────────
// IMPORTANT: must be module-scope — a local variable would be GC'd silently.
let mainWindow = null;
let addWindow = null;
let editWindow = null; // NEW in v3
let detailWindow = null;
let tray = null; // NEW in v3 — module-scope prevents the GC footgun - GC footgun is when the tray gets garbage collected if not referenced.
let activePriorityFilter = 'All';
const validStatusFilters = new Set(['all', 'To Do', 'In Progress', 'Done']);

function saveWindowSize(window, settingsKey) {
  if (!window || window.isDestroyed()) return;
  const { width, height } = window.getBounds();
  settingsStore.set(settingsKey, { width, height });
}

// ── Helper: push current task list to the main window ─────────────────────────
function pushTasksToRenderer() {
  console.time('tasks:get');
  const allTasks = db.prepare('SELECT * FROM tasks ORDER BY createdAt DESC').all();
  console.timeEnd('tasks:get');

  if (mainWindow) {
    mainWindow.webContents.send('tasks:updated', allTasks);
  }

  if (detailWindow && !detailWindow.isDestroyed()) {
    detailWindow.webContents.send('tasks:updated', allTasks);
  }
  refreshTray();
}

function getIncompleteCount() {
  return db.prepare("SELECT COUNT(*) AS cnt FROM tasks WHERE status != 'Done'").get().cnt;
}

function refreshTray() {
  if (!tray) return;

  tray.setToolTip(`Task Manager - ${getIncompleteCount()} incomplete`);

  const taskStatusCounts = db
    .prepare(
      `
    SELECT
      EXISTS(SELECT 1 FROM tasks WHERE status = 'Done') AS hasDoneTasks,
      EXISTS(SELECT 1 FROM tasks WHERE status != 'Done') AS hasIncompleteTasks
  `
    )
    .get();

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show Tasks',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Mark All Done',
      enabled: Boolean(taskStatusCounts.hasIncompleteTasks),
      click: async () => {
        const confirm = await dialog.showMessageBox(mainWindow, {
          type: 'warning',
          title: 'Mark All Done',
          message: 'Mark every task as Done?',
          detail: 'You can still cycle statuses later if needed.',
          buttons: ['Mark All', 'Cancel'],
          defaultId: 1,
          cancelId: 1,
        });

        if (confirm.response !== 0) return;

        db.prepare("UPDATE tasks SET status='Done', updatedAt=? WHERE status != 'Done'").run(
          Date.now()
        );

        pushTasksToRenderer();
      },
    },
    {
      label: 'Clear Done Tasks',
      enabled: Boolean(taskStatusCounts.hasDoneTasks),
      click: async () => {
        const confirm = await dialog.showMessageBox(mainWindow, {
          type: 'warning',
          title: 'Clear Done Tasks',
          message: 'Remove all completed tasks?',
          detail: 'This action cannot be undone.',
          buttons: ['Clear Done', 'Cancel'],
          defaultId: 1,
          cancelId: 1,
        });

        if (confirm.response !== 0) return;

        db.prepare("DELETE FROM tasks WHERE status = 'Done'").run();

        pushTasksToRenderer();
      },
    },
    { type: 'separator' },
    { role: 'quit' },
  ]);

  tray.setContextMenu(contextMenu);
}

registerIpcHandlers({
  getMainWindow: () => mainWindow,
  getAddWindow: () => addWindow,
  getEditWindow: () => editWindow,
  createAddWindow,
  createEditWindow,
  createDetailWindow,
  pushTasksToRenderer,
  refreshTray,
  settingsStore,
});

// ── Window creation ───────────────────────────────────────────────────────────

const createWindow = () => {
  const saved = settingsStore.get('windowState', {});
  mainWindow = new BrowserWindow({
    width: saved.width || 800,
    height: saved.height || 623,
    x: saved.x,
    y: saved.y,
    title: 'Task Manager',
    icon: path.join(app.getAppPath(), 'assets', 'icon.png'), //<a href="https://www.flaticon.com/free-icons/execution" title="execution icons">Execution icons created by kliwir art - Flaticon</a>
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: MAIN_WINDOW_PRELOAD_WEBPACK_ENTRY,
    },
  });

  //***v5 update - save window state on resize and move */
  function saveWindowState() {
    if (!mainWindow || mainWindow.isMinimized()) return;
    const { x, y, width, height } = mainWindow.getBounds();
    settingsStore.set('windowState', { x, y, width, height });
  }

  /***v5 update:agttach saveWindowState to events */
  mainWindow.on('resize', saveWindowState);
  mainWindow.on('move', saveWindowState);
  mainWindow.on('close', saveWindowState);

  mainWindow.loadURL(MAIN_WINDOW_WEBPACK_ENTRY);

  mainWindow.webContents.on('did-finish-load', () => {
    pushTasksToRenderer();
    mainWindow.webContents.send('tasks:filter', activePriorityFilter);
    mainWindow.webContents.send('updates:state', getUpdateState());

    const activeFilter = settingsStore.get('activeFilter');
    if (validStatusFilters.has(activeFilter)) {
      mainWindow.webContents.send('tasks:restoreFilter', activeFilter);
    }
  });

  // NEW in v3: 'close' fires BEFORE the window closes — we can cancel it
  // and hide to tray instead of quitting.
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault(); // cancel the close
      mainWindow.hide(); // hide to tray
    }
  });

  // 'closed' fires AFTER the window is destroyed — null the reference.
  // (Same pattern as v2, but now meaningful because hide-to-tray keeps
  // the window alive most of the time.)
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
};

function createAddWindow() {
  if (addWindow) {
    addWindow.focus();
    return;
  }
  const savedSize = settingsStore.get('addWindowSize', {});

  addWindow = new BrowserWindow({
    width: savedSize.width || 500,
    height: savedSize.height || 623,
    parent: mainWindow,
    modal: true,
    title: 'Add Task',
    icon: path.join(app.getAppPath(), 'assets', 'icon.png'),
    resizable: true,
    minimizable: false,
    maximizable: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: ADD_WINDOW_PRELOAD_WEBPACK_ENTRY,
    },
  });

  addWindow.loadURL(ADD_WINDOW_WEBPACK_ENTRY);
  addWindow.on('resize', () => saveWindowSize(addWindow, 'addWindowSize'));
  addWindow.on('close', () => saveWindowSize(addWindow, 'addWindowSize'));
  addWindow.on('closed', () => {
    addWindow = null;
  });
}

// NEW in v3: Edit window — pre-filled form for an existing task
function createEditWindow(taskId) {
  if (editWindow) {
    editWindow.focus();
    return;
  }
  const savedSize = settingsStore.get('editWindowSize', {});

  editWindow = new BrowserWindow({
    width: savedSize.width || 500,
    height: savedSize.height || 623,
    parent: mainWindow,
    modal: true,
    title: 'Edit Task',
    icon: path.join(app.getAppPath(), 'assets', 'icon.png'),
    resizable: true,
    minimizable: false,
    maximizable: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: EDIT_WINDOW_PRELOAD_WEBPACK_ENTRY,
    },
  });

  editWindow.loadURL(EDIT_WINDOW_WEBPACK_ENTRY);
  editWindow.on('resize', () => saveWindowSize(editWindow, 'editWindowSize'));
  editWindow.on('close', () => saveWindowSize(editWindow, 'editWindowSize'));

  editWindow.webContents.on('did-finish-load', () => {
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId) ?? null;
    editWindow.webContents.send('edit:loadTask', task);
  });

  editWindow.on('closed', () => {
    editWindow = null;
  });
}

function createDetailWindow(taskId) {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);

  if (!task) return;

  const detailUrl = new URL(DETAIL_WINDOW_WEBPACK_ENTRY);
  detailUrl.searchParams.set('taskId', String(taskId));

  if (detailWindow) {
    detailWindow.loadURL(detailUrl.toString());
    detailWindow.focus();
    return;
  }

  const savedSize = settingsStore.get('detailWindowSize', {});
  detailWindow = new BrowserWindow({
    width: savedSize.width || 475,
    height: savedSize.height || 623,
    parent: mainWindow,
    modal: false,
    title: 'Task Detail',
    icon: path.join(app.getAppPath(), 'assets', 'icon.png'),
    resizable: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: DETAIL_WINDOW_PRELOAD_WEBPACK_ENTRY,
    },
  });

  detailWindow.on('resize', () => saveWindowSize(detailWindow, 'detailWindowSize'));
  detailWindow.on('close', () => saveWindowSize(detailWindow, 'detailWindowSize'));
  detailWindow.on('closed', () => {
    detailWindow = null;
  });
  detailWindow.loadURL(detailUrl.toString());
}

// ── App menu ──────────────────────────────────────────────────────────────────
function buildMenu() {
  const priorityFilterItems = ['All', 'High', 'Medium', 'Low'].map((priority) => ({
    label: priority,
    type: 'radio',
    checked: priority === activePriorityFilter,
    click: () => {
      activePriorityFilter = priority;
      if (mainWindow) {
        mainWindow.webContents.send('tasks:filter', priority);
      }
    },
  }));

  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Add Task',
          accelerator: 'CmdOrCtrl+N',
          click: () => createAddWindow(),
        },
        { type: 'separator' },
        {
          label: 'Open Tasks…', // NEW in v3
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            const result = await dialog.showOpenDialog(mainWindow, {
              properties: ['openFile'],
              filters: [{ name: 'JSON Files', extensions: ['json'] }],
            });
            if (result.canceled || result.filePaths.length === 0) return;
            try {
              const loaded = JSON.parse(fs.readFileSync(result.filePaths[0], 'utf8'));
              replaceTasks(sanitiseTasks(loaded));

              pushTasksToRenderer();
            } catch (err) {
              dialog.showMessageBox(mainWindow, {
                type: 'error',
                message: 'Could not read file',
                detail: err.message,
              });
            }
          },
        },
        {
          label: 'Save Tasks…', // NEW in v3
          accelerator: 'CmdOrCtrl+S',
          click: async () => {
            const result = await dialog.showSaveDialog(mainWindow, {
              defaultPath: 'tasks.json',
              filters: [{ name: 'JSON Files', extensions: ['json'] }],
            });
            if (result.canceled || !result.filePath) return;

            const taskRows = db.prepare('SELECT * FROM tasks ORDER BY createdAt DESC').all();

            fs.writeFileSync(result.filePath, JSON.stringify(taskRows, null, 2), 'utf8');
          },
        },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Filter by Priority',
          submenu: priorityFilterItems,
        },
        { type: 'separator' },
        { role: 'reload' },
        {
          role: 'toggleDevTools',
          visible: !app.isPackaged,
        },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
      ],
    },
  ];

  if (process.platform === 'darwin') {
    template.unshift({
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    });
  }

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ── NEW in v3 — Tray ──────────────────────────────────────────────────────────
function createTray() {
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, 'icon.png')
    : path.resolve(__dirname, '..', '..', 'assets', 'icon.png');
  const icon = nativeImage.createFromPath(iconPath);

  tray = new Tray(icon); // assigned to module-scope let (not const!)
  refreshTray();

  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

// ── App lifecycle ─────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  initializeUpdater(() => mainWindow);
  buildMenu();
  createWindow();
  createTray(); // NEW in v3
  checkForUpdates();

  // macOS: re-open the window when the Dock icon is clicked
  app.on('activate', () => {
    if (mainWindow === null) {
      createWindow();
    } else {
      mainWindow.show();
    }
  });
});

// Windows / Linux: quit when the last window closes.
// macOS: the app stays alive (Dock icon remains; 'activate' re-opens it).
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// NEW in v3: signal the 'close' handler that we really are quitting,
// so it doesn't intercept and hide the window to tray again.
app.on('before-quit', () => {
  app.isQuitting = true;
  if (tray) tray.destroy();
  if (db.open) db.close();
});
