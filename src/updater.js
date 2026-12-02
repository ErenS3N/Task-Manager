const { autoUpdater } = require('electron');
const { updateElectronApp, UpdateSourceType } = require('update-electron-app');

function createUpdater({ app, getMainWindow }) {
  let state = { status: 'idle' };

  function publishState(status) {
    state = { status };
    const mainWindow = getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('updates:state', state);
    }
  }

  autoUpdater.on('update-available', () => publishState('available'));
  autoUpdater.on('update-not-available', () => publishState('idle'));
  autoUpdater.on('update-downloaded', () => publishState('downloaded'));
  autoUpdater.on('error', (error) => console.error('[updater] Update check failed:', error));

  return {
    getState() {
      return state;
    },

    install(sender) {
      const mainWindow = getMainWindow();
      if (sender !== mainWindow?.webContents || state.status !== 'downloaded') {
        return false;
      }

      autoUpdater.quitAndInstall();
      return true;
    },

    checkForUpdates() {
      if (!app.isPackaged || process.platform !== 'win32') return;

      updateElectronApp({
        updateSource: {
          type: UpdateSourceType.ElectronPublicUpdateService,
          repo: 'ErenS3N/Task-Manager',
        },
        notifyUser: false,
      });
    },
  };
}

module.exports = { createUpdater };
