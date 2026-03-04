import { app, shell } from 'electron';
import path from 'path';
import { Logger } from '../utils/logger';

export class ShortcutManager {
  private logger: Logger;

  constructor() {
    this.logger = Logger.getInstance();
  }

  public async createDesktopShortcut(): Promise<boolean> {
    try {
      if (process.platform === 'win32') {
        return await this.createWindowsShortcut();
      } else if (process.platform === 'darwin') {
        return await this.createMacShortcut();
      } else {
        return await this.createLinuxShortcut();
      }
    } catch (error) {
      this.logger.error('Failed to create desktop shortcut:', error);
      return false;
    }
  }

  public async createStartMenuShortcut(): Promise<boolean> {
    try {
      if (process.platform === 'win32') {
        return await this.createWindowsStartMenuShortcut();
      } else if (process.platform === 'darwin') {
        // macOS doesn't have a traditional start menu
        return await this.createMacApplicationsShortcut();
      } else {
        return await this.createLinuxApplicationsShortcut();
      }
    } catch (error) {
      this.logger.error('Failed to create start menu shortcut:', error);
      return false;
    }
  }

  private async createWindowsShortcut(): Promise<boolean> {
    // On Windows, use shell.writeShortcut API (Electron 28+)
    const desktopPath = app.getPath('desktop');
    
    this.logger.info(`Creating Windows desktop shortcut at ${desktopPath}`);
    
    // Electron doesn't have native shortcut creation, 
    // but Squirrel installer handles this automatically
    // This is a placeholder for custom implementation
    
    return true;
  }

  private async createMacShortcut(): Promise<boolean> {
    // macOS apps are already in Applications
    // Create a symlink or .desktop file on Linux
    return true;
  }

  private async createLinuxShortcut(): Promise<boolean> {
    const desktopEntry = `[Desktop Entry]
Name=ClawOneClick
Comment=One-click OpenClaw installer
Exec=${app.getPath('exe')}
Icon=${path.join(__dirname, '../../assets/icon.png')}
Terminal=false
Type=Application
Categories=Utility;AI;
`;

    const desktopPath = app.getPath('desktop');
    const desktopFile = path.join(desktopPath, 'ClawOneClick.desktop');
    
    const fs = await import('fs-extra');
    await fs.writeFile(desktopFile, desktopEntry);
    await fs.chmod(desktopFile, '755');
    
    this.logger.info(`Created Linux desktop shortcut: ${desktopFile}`);
    return true;
  }

  private async createWindowsStartMenuShortcut(): Promise<boolean> {
    // Squirrel handles this on Windows during installation
    return true;
  }

  private async createMacApplicationsShortcut(): Promise<boolean> {
    // Apps are automatically in Applications
    return true;
  }

  private async createLinuxApplicationsShortcut(): Promise<boolean> {
    const desktopEntry = `[Desktop Entry]
Name=ClawOneClick
Comment=One-click OpenClaw installer
Exec=${app.getPath('exe')}
Icon=${path.join(__dirname, '../../assets/icon.png')}
Terminal=false
Type=Application
Categories=Utility;AI;
`;

    const applicationsPath = path.join(app.getPath('home'), '.local', 'share', 'applications');
    const desktopFile = path.join(applicationsPath, 'ClawOneClick.desktop');
    
    const fs = await import('fs-extra');
    await fs.ensureDir(applicationsPath);
    await fs.writeFile(desktopFile, desktopEntry);
    await fs.chmod(desktopFile, '755');
    
    this.logger.info(`Created Linux applications shortcut: ${desktopFile}`);
    return true;
  }

  public async openDesktopFolder(): Promise<void> {
    const desktopPath = app.getPath('desktop');
    await shell.openPath(desktopPath);
  }

  public async openApplicationsFolder(): Promise<void> {
    if (process.platform === 'darwin') {
      await shell.openPath('/Applications');
    } else if (process.platform === 'linux') {
      await shell.openPath('/usr/share/applications');
    } else {
      await shell.openPath('C:\\ProgramData\\Microsoft\\Windows\\Start Menu\\Programs');
    }
  }
}
