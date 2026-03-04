import { Logger } from '../utils/logger';
import * as fs from 'fs-extra';
import * as path from 'path';

export interface BackupConfig {
  version: string;
  createdAt: string;
  settings: Record<string, any>;
  skills: string[];
}

export class ConfigBackupManager {
  private logger: Logger;
  private backupDir: string;

  constructor(backupDir: string) {
    this.logger = Logger.getInstance();
    this.backupDir = backupDir;
  }

  public async createBackup(
    settings: Record<string, any>,
    installedSkills: string[]
  ): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupName = `backup-${timestamp}`;
    const backupPath = path.join(this.backupDir, backupName);

    await fs.ensureDir(backupPath);

    const backup: BackupConfig = {
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      settings,
      skills: installedSkills
    };

    await fs.writeJson(
      path.join(backupPath, 'config.json'),
      backup,
      { spaces: 2 }
    );

    this.logger.info('Backup created:', backupPath);
    return backupPath;
  }

  public async listBackups(): Promise<string[]> {
    try {
      const entries = await fs.readdir(this.backupDir);
      const backups = entries
        .filter(e => e.startsWith('backup-'))
        .map(e => path.join(this.backupDir, e));
      
      return backups;
    } catch (error) {
      this.logger.error('Failed to list backups:', error);
      return [];
    }
  }

  public async restoreBackup(backupPath: string): Promise<BackupConfig | null> {
    try {
      const configPath = path.join(backupPath, 'config.json');
      
      if (!(await fs.pathExists(configPath))) {
        this.logger.error('Backup config not found:', configPath);
        return null;
      }

      const backup: BackupConfig = await fs.readJson(configPath);
      this.logger.info('Backup restored from:', backupPath);
      return backup;
    } catch (error) {
      this.logger.error('Failed to restore backup:', error);
      return null;
    }
  }

  public async deleteBackup(backupPath: string): Promise<boolean> {
    try {
      await fs.remove(backupPath);
      this.logger.info('Backup deleted:', backupPath);
      return true;
    } catch (error) {
      this.logger.error('Failed to delete backup:', error);
      return false;
    }
  }

  public async exportToFile(
    settings: Record<string, any>,
    filePath: string
  ): Promise<boolean> {
    try {
      await fs.writeJson(filePath, settings, { spaces: 2 });
      this.logger.info('Config exported to:', filePath);
      return true;
    } catch (error) {
      this.logger.error('Failed to export config:', error);
      return false;
    }
  }

  public async importFromFile(filePath: string): Promise<Record<string, any> | null> {
    try {
      if (!(await fs.pathExists(filePath))) {
        this.logger.error('Config file not found:', filePath);
        return null;
      }

      const settings = await fs.readJson(filePath);
      this.logger.info('Config imported from:', filePath);
      return settings;
    } catch (error) {
      this.logger.error('Failed to import config:', error);
      return null;
    }
  }
}
