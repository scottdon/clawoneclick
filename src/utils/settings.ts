import { app } from 'electron';
import path from 'path';
import fs from 'fs-extra';
import { Logger } from '../utils/logger';

export interface Settings {
  autoStart: boolean;
  createDesktopShortcut: boolean;
  createStartMenuShortcut: boolean;
  installDirectory: string;
  defaultModel: string;
  theme: 'light' | 'dark' | 'system';
  language: string;
}

export class SettingsManager {
  private logger: Logger;
  private settings: Settings;
  private settingsPath: string;

  constructor() {
    this.logger = Logger.getInstance();
    this.settingsPath = path.join(app.getPath('userData'), 'settings.json');
    this.settings = this.getDefaultSettings();
  }

  private getDefaultSettings(): Settings {
    return {
      autoStart: false,
      createDesktopShortcut: true,
      createStartMenuShortcut: true,
      installDirectory: this.getDefaultInstallDirectory(),
      defaultModel: 'llama3.2:3b',
      theme: 'system',
      language: app.getLocale() || 'en-US'
    };
  }

  private getDefaultInstallDirectory(): string {
    if (process.platform === 'win32') {
      return path.join(app.getPath('appData'), 'ClawOneClick');
    } else if (process.platform === 'darwin') {
      return path.join(app.getPath('home'), 'Applications', 'ClawOneClick');
    } else {
      return path.join(app.getPath('home'), '.clawoneclick');
    }
  }

  public async load(): Promise<void> {
    try {
      if (await fs.pathExists(this.settingsPath)) {
        const data = await fs.readJson(this.settingsPath);
        this.settings = { ...this.getDefaultSettings(), ...data };
        this.logger.info('Settings loaded:', this.settingsPath);
      } else {
        this.logger.info('No settings file found, using defaults');
      }
    } catch (error) {
      this.logger.error('Failed to load settings:', error);
      this.settings = this.getDefaultSettings();
    }
  }

  public async save(): Promise<void> {
    try {
      await fs.ensureDir(path.dirname(this.settingsPath));
      await fs.writeJson(this.settingsPath, this.settings, { spaces: 2 });
      this.logger.info('Settings saved:', this.settingsPath);
    } catch (error) {
      this.logger.error('Failed to save settings:', error);
    }
  }

  public getSettings(): Settings {
    return { ...this.settings };
  }

  public async updateSettings(newSettings: Partial<Settings>): Promise<void> {
    this.settings = { ...this.settings, ...newSettings };
    await this.save();
    
    // Apply settings that need immediate action
    if (newSettings.autoStart !== undefined) {
      await this.updateAutoStart(newSettings.autoStart);
    }
  }

  private async updateAutoStart(enabled: boolean): Promise<void> {
    try {
      const appName = app.getName();
      const appPath = app.getPath('exe');
      
      if (process.platform === 'win32') {
        // Windows auto-start
        const Registry = await import('winreg');
        const key = new Registry({
          hive: Registry.HKCU,
          key: '\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'
        });
        
        if (enabled) {
          key.set(appName, Registry.REG_SZ, appPath, (err) => {
            if (err) this.logger.error('Failed to set auto-start:', err);
          });
        } else {
          key.remove(appName, (err) => {
            if (err) this.logger.error('Failed to remove auto-start:', err);
          });
        }
      } else if (process.platform === 'darwin') {
        // macOS LaunchAgents
        const launchAgentPath = path.join(
          app.getPath('home'),
          'Library',
          'LaunchAgents',
          `com.${appName.toLowerCase()}.plist`
        );
        
        if (enabled) {
          const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.${appName.toLowerCase()}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${appPath}</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <false/>
</dict>
</plist>`;
          
          await fs.writeFile(launchAgentPath, plist);
        } else {
          await fs.remove(launchAgentPath);
        }
      } else {
        // Linux autostart (.desktop file)
        const autostartPath = path.join(
          app.getPath('home'),
          '.config',
          'autostart',
          `${appName}.desktop`
        );
        
        if (enabled) {
          const desktopEntry = `[Desktop Entry]
Type=Application
Name=${appName}
Exec=${appPath}
Hidden=false
NoDisplay=false
X-GNOME-Autostart-enabled=true`;
          
          await fs.ensureDir(path.dirname(autostartPath));
          await fs.writeFile(autostartPath, desktopEntry);
        } else {
          await fs.remove(autostartPath);
        }
      }
      
      this.logger.info(`Auto-start ${enabled ? 'enabled' : 'disabled'}`);
    } catch (error) {
      this.logger.error('Failed to update auto-start:', error);
    }
  }

  public resetToDefaults(): void {
    this.settings = this.getDefaultSettings();
  }
}
