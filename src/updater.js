// Configures application updates and publishes update state to the main window.
const { autoUpdater, app } = require('electron');
const { updateElectronApp, UpdateSourceType } = require('update-electron-app');

let updateState = { status: 'idle' };
let getMainWindow = () => null;
let configured = false;

function publishUpdateState(status) {
  updateState = { status };
  const mainWindow = getMainWindow();
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('updates:state', updateState);
  }
}

function initializeUpdater(getWindow) {
  getMainWindow = getWindow;
  if (configured) return;
  configured = true;

  autoUpdater.on('update-available', () => publishUpdateState('available'));
  autoUpdater.on('update-not-available', () => publishUpdateState('idle'));
  autoUpdater.on('update-downloaded', () => publishUpdateState('downloaded'));
  autoUpdater.on('error', (error) => console.error('[updater] Update check failed:', error));
}

function checkForUpdates() {
  if (!app.isPackaged || process.platform !== 'win32') return;

  updateElectronApp({
    updateSource: {
      type: UpdateSourceType.ElectronPublicUpdateService,
      repo: 'ErenS3N/Task-Manager',
    },
    notifyUser: false,
  });
}

function getUpdateState() {
  return updateState;
}

function installUpdate() {
  autoUpdater.quitAndInstall();
}

module.exports = { initializeUpdater, checkForUpdates, getUpdateState, installUpdate };
