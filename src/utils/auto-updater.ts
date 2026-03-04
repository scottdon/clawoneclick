import { autoUpdater } from 'electron-updater';
import { Logger } from '../utils/logger';

export class AutoUpdateManager {
  private logger: Logger;
  private updateAvailable: boolean = false;
  private updateDownloaded: boolean = false;

  constructor() {
    this.logger = Logger.getInstance();
    this.setupAutoUpdater();
  }

  private setupAutoUpdater(): void {
    // Configure auto-updater
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;

    // Event handlers
    autoUpdater.on('checking-for-update', () => {
      this.logger.info('Checking for updates...');
    });

    autoUpdater.on('update-available', (info) => {
      this.logger.info('Update available:', info.version);
      this.updateAvailable = true;
    });

    autoUpdater.on('update-not-available', () => {
      this.logger.info('No updates available');
    });

    autoUpdater.on('error', (err) => {
      this.logger.error('Auto-updater error:', err);
    });

    autoUpdater.on('download-progress', (progressObj) => {
      const logMessage = `Download speed: ${progressObj.bytesPerSecond} - Downloaded ${progressObj.percent}%`;
      this.logger.info(logMessage);
    });

    autoUpdater.on('update-downloaded', (info) => {
      this.logger.info('Update downloaded:', info.version);
      this.updateDownloaded = true;
    });
  }

  public async checkForUpdates(): Promise<boolean> {
    try {
      const result = await autoUpdater.checkForUpdates();
      return result?.updateInfo !== undefined;
    } catch (error) {
      this.logger.error('Failed to check for updates:', error);
      return false;
    }
  }

  public async downloadUpdate(): Promise<boolean> {
    if (!this.updateAvailable) {
      this.logger.warn('No update available to download');
      return false;
    }

    try {
      await autoUpdater.downloadUpdate();
      return true;
    } catch (error) {
      this.logger.error('Failed to download update:', error);
      return false;
    }
  }

  public installUpdate(): void {
    if (!this.updateDownloaded) {
      this.logger.warn('No update downloaded to install');
      return;
    }

    this.logger.info('Installing update and restarting...');
    autoUpdater.quitAndInstall();
  }

  public isUpdateAvailable(): boolean {
    return this.updateAvailable;
  }

  public isUpdateDownloaded(): boolean {
    return this.updateDownloaded;
  }
}
