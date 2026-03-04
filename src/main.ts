/// <reference types="vite/client" />

import { app, BrowserWindow, ipcMain, dialog, Tray, Menu, nativeImage } from 'electron';
import path from 'path';
import { InstallerEngine } from './installer/engine';
import { ShortcutManager } from './utils/shortcuts';
import { Logger } from './utils/logger';

// Vite exposes these in development
declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
declare const MAIN_WINDOW_VITE_NAME: string;

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (require('electron-squirrel-startup')) {
  app.quit();
}

const logger = Logger.getInstance();

class ClawOneClickApp {
  private mainWindow: BrowserWindow | null = null;
  private tray: Tray | null = null;
  private installer: InstallerEngine;
  private shortcutManager: ShortcutManager;

  constructor() {
    this.installer = new InstallerEngine();
    this.shortcutManager = new ShortcutManager();
    this.setupIPC();
  }

  private setupIPC(): void {
    // Installation commands
    ipcMain.handle('install:start', async (event, options) => {
      try {
        logger.info('Starting installation...', options);
        return await this.installer.startInstallation(options);
      } catch (error) {
        logger.error('Installation failed:', error);
        throw error;
      }
    });

    ipcMain.handle('install:check-requirements', async () => {
      return await this.installer.checkSystemRequirements();
    });

    ipcMain.handle('install:get-progress', () => {
      return this.installer.getProgress();
    });

    ipcMain.handle('install:cancel', () => {
      this.installer.cancelInstallation();
      return { cancelled: true };
    });

    // System dialogs
    ipcMain.handle('dialog:select-directory', async () => {
      const result = await dialog.showOpenDialog(this.mainWindow!, {
        properties: ['openDirectory'],
        title: 'Select Installation Directory',
      });
      return result.filePaths[0] || null;
    });

    // Shortcut management
    ipcMain.handle('shortcuts:create-desktop', async () => {
      return await this.shortcutManager.createDesktopShortcut();
    });

    ipcMain.handle('shortcuts:create-start-menu', async () => {
      return await this.shortcutManager.createStartMenuShortcut();
    });

    ipcMain.handle('shortcuts:open-desktop-folder', async () => {
      await this.shortcutManager.openDesktopFolder();
      return true;
    });
  }

  private createTray(): void {
    // Create a simple tray icon
    const iconPath = path.join(__dirname, '../assets/icon.png');
    let trayIcon: Electron.NativeImage;
    
    try {
      trayIcon = nativeImage.createFromPath(iconPath);
    } catch {
      // Create a simple colored icon if file doesn't exist
      trayIcon = nativeImage.createEmpty();
    }

    this.tray = new Tray(trayIcon.isEmpty() ? nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAA7AAAAOwBeShxvQAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAGKSURBVFiF7ZY9TsNAEIXfJE5DRUFFSwMlLRwB9JRwC1yCxoWGI7BQUXADGgoKKCiIiKL4qSDixDbk2I4TF4kU2bve7M7svLMrQgghhBBCCCGE+EdR1Z2Z7czsqqqqx5m9OAA8A98D3gLeA88qAHgF7ANXwCHwHfgE7AP3wDlwDlwD58AjMAvcALdADeBmZhdm1gEuVPVQVR+Anap6ArwAn4EHVX0E7lT1EbhV1XvVq+4D96r6ANwCN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wAN6p6D9wA/wH7IbeM1R5uQAAAAASUVORK5CYII=') : trayIcon);
    
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Show ClawOneClick',
        click: () => {
          this.mainWindow?.show();
          this.mainWindow?.focus();
        }
      },
      {
        label: 'Chat with AI',
        click: () => {
          this.mainWindow?.show();
          this.mainWindow?.webContents.send('open-chat');
        }
      },
      { type: 'separator' },
      {
        label: 'Check for Updates',
        click: () => {
          this.mainWindow?.webContents.send('check-updates');
        }
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => {
          app.quit();
        }
      }
    ]);

    this.tray.setToolTip('ClawOneClick');
    this.tray.setContextMenu(contextMenu);

    // Double-click to show window
    this.tray.on('double-click', () => {
      this.mainWindow?.show();
      this.mainWindow?.focus();
    });
  }

  private createWindow(): void {
    this.mainWindow = new BrowserWindow({
      width: 1200,
      height: 800,
      minWidth: 800,
      minHeight: 600,
      frame: false,
      titleBarStyle: 'hiddenInset',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        nodeIntegration: false,
        contextIsolation: true,
      },
      icon: path.join(__dirname, '../assets/icon.png'),
    });

    if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
      this.mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
    } else {
      this.mainWindow.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
    }

    // Open DevTools in development
    if (process.env.NODE_ENV === 'development') {
      this.mainWindow.webContents.openDevTools();
    }

    this.mainWindow.on('closed', () => {
      this.mainWindow = null;
    });
  }

  public async init(): Promise<void> {
    await app.whenReady();
    this.createWindow();
    this.createTray();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createWindow();
      }
    });

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    // Minimize to tray instead of closing
    app.on('window-all-closed', () => {
      // On macOS, keep app running in tray
      if (process.platform === 'darwin') {
        // Don't quit, just hide
      } else {
        app.quit();
      }
    });

    app.on('before-quit', () => {
      // Actually quit when user explicitly chooses quit
      this.tray?.destroy();
    });

    logger.info('OpenClick application started');
  }
}

// Start the application
const mainApp = new ClawOneClickApp();
mainApp.init().catch((error) => {
  logger.error('Failed to start ClawOneClick:', error);
  app.quit();
});