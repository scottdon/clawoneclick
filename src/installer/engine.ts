import { EventEmitter } from 'events';
import fs from 'fs-extra';
import path from 'path';
import { Logger } from '../utils/logger';
import { checkSystemRequirements } from '../utils/system-info';
import { DownloadManager } from './download-manager';
import { OllamaController } from './ollama-controller';
import { OpenClawController } from './openclaw-controller';

export interface InstallationOptions {
  installDir: string;
  components: {
    openclaw: boolean;
    ollama: boolean;
    llamaModel: boolean;
  };
  settings: {
    autoStart: boolean;
    createDesktopShortcut: boolean;
    createStartMenuShortcut: boolean;
  };
}

export interface InstallationProgress {
  stage: 'checking' | 'downloading' | 'installing' | 'configuring' | 'complete' | 'error';
  component?: 'openclaw' | 'ollama' | 'llama-model';
  progress: number; // 0-100
  message: string;
  details?: string;
}

export class InstallerEngine extends EventEmitter {
  private logger: Logger;
  private downloadManager: DownloadManager;
  private ollamaController: OllamaController;
  private openclawController: OpenClawController;
  private progress: InstallationProgress;
  private isInstalling: boolean = false;
  private isCancelled: boolean = false;

  constructor() {
    super();
    this.logger = Logger.getInstance();
    this.downloadManager = new DownloadManager();
    this.ollamaController = new OllamaController();
    this.openclawController = new OpenClawController();
    
    this.progress = {
      stage: 'checking',
      progress: 0,
      message: 'Initializing installer...',
    };
  }

  public async checkSystemRequirements(): Promise<{
    meetsRequirements: boolean;
    warnings: string[];
    issues: string[];
    details: {
      platform: string;
      arch: string;
      memory: number;
      diskSpace: number;
      nodeVersion?: string;
    };
  }> {
    this.logger.info('Checking system requirements...');
    
    // Use systeminformation for accurate system detection
    const sysInfo = await checkSystemRequirements();
    
    return {
      meetsRequirements: sysInfo.meetsRequirements,
      warnings: sysInfo.warnings,
      issues: sysInfo.issues,
      details: {
        platform: sysInfo.details.platform,
        arch: sysInfo.details.arch,
        memory: sysInfo.details.memory,
        diskSpace: sysInfo.details.diskSpace,
      },
    };
  }

  public async startInstallation(options: InstallationOptions): Promise<{ success: boolean; message: string }> {
    if (this.isInstalling) {
      throw new Error('Installation already in progress');
    }

    this.isInstalling = true;
    this.isCancelled = false;
    
    try {
      this.updateProgress('checking', 0, 'Checking system requirements...');
      
      // Check requirements
      const requirements = await this.checkSystemRequirements();
      if (!requirements.meetsRequirements) {
        throw new Error(`System requirements not met: ${requirements.issues.join(', ')}`);
      }

      // Create installation directory
      this.updateProgress('checking', 10, 'Creating installation directory...');
      await fs.ensureDir(options.installDir);

      // Install components based on selection
      let componentIndex = 0;
      const totalComponents = Object.values(options.components).filter(Boolean).length;

      if (options.components.ollama) {
        if (this.isCancelled) throw new Error('Installation cancelled');
        await this.installOllama(options.installDir, componentIndex++, totalComponents);
      }

      if (options.components.llamaModel) {
        if (this.isCancelled) throw new Error('Installation cancelled');
        await this.installLlamaModel(options.installDir, componentIndex++, totalComponents);
      }

      if (options.components.openclaw) {
        if (this.isCancelled) throw new Error('Installation cancelled');
        await this.installOpenClaw(options.installDir, componentIndex++, totalComponents);
      }

      // Configure settings
      this.updateProgress('configuring', 90, 'Configuring settings...');
      await this.configureSettings(options);

      this.updateProgress('complete', 100, 'Installation complete!');
      
      this.logger.info('Installation completed successfully');
      return { success: true, message: 'OpenClick installed successfully!' };

    } catch (error) {
      this.logger.error('Installation failed:', error);
      this.updateProgress('error', 0, `Installation failed: ${error.message}`);
      throw error;
    } finally {
      this.isInstalling = false;
    }
  }

  private async installOllama(installDir: string, componentIndex: number, totalComponents: number): Promise<void> {
    const baseProgress = 20 + (componentIndex * (60 / totalComponents));
    
    this.updateProgress('downloading', baseProgress, 'Downloading Ollama...', 'ollama');
    
    // Download Ollama
    const ollamaPath = path.join(installDir, 'ollama');
    await this.downloadManager.downloadOllama(ollamaPath, (progress) => {
      const overallProgress = baseProgress + (progress * 0.3); // Download is 30% of this component
      this.updateProgress('downloading', overallProgress, `Downloading Ollama: ${Math.round(progress)}%`, 'ollama');
    });

    this.updateProgress('installing', baseProgress + 30, 'Installing Ollama...', 'ollama');
    
    // Install Ollama
    await this.ollamaController.install(ollamaPath);

    this.updateProgress('configuring', baseProgress + 60, 'Configuring Ollama...', 'ollama');
    
    // Start Ollama service
    await this.ollamaController.start();

    this.updateProgress('complete', baseProgress + 90, 'Ollama installed successfully', 'ollama');
  }

  private async installLlamaModel(installDir: string, componentIndex: number, totalComponents: number): Promise<void> {
    const baseProgress = 20 + (componentIndex * (60 / totalComponents));
    
    this.updateProgress('downloading', baseProgress, 'Downloading Llama 3.2 3B model...', 'llama-model');
    
    // Download Llama model
    await this.ollamaController.pullModel('llama3.2:3b', (progress) => {
      const overallProgress = baseProgress + (progress * 0.8); // Model download is 80% of this component
      this.updateProgress('downloading', overallProgress, `Downloading model: ${Math.round(progress)}%`, 'llama-model');
    });

    this.updateProgress('configuring', baseProgress + 80, 'Configuring model...', 'llama-model');
    
    // Verify model
    const isModelLoaded = await this.ollamaController.verifyModel('llama3.2:3b');
    if (!isModelLoaded) {
      throw new Error('Failed to load Llama 3.2 3B model');
    }

    this.updateProgress('complete', baseProgress + 95, 'Model installed successfully', 'llama-model');
  }

  private async installOpenClaw(installDir: string, componentIndex: number, totalComponents: number): Promise<void> {
    const baseProgress = 20 + (componentIndex * (60 / totalComponents));
    
    this.updateProgress('downloading', baseProgress, 'Downloading OpenClaw...', 'openclaw');
    
    // Download OpenClaw
    const openclawPath = path.join(installDir, 'openclaw');
    await this.downloadManager.downloadOpenClaw(openclawPath, (progress) => {
      const overallProgress = baseProgress + (progress * 0.4); // Download is 40% of this component
      this.updateProgress('downloading', overallProgress, `Downloading OpenClaw: ${Math.round(progress)}%`, 'openclaw');
    });

    this.updateProgress('installing', baseProgress + 40, 'Installing OpenClaw...', 'openclaw');
    
    // Install OpenClaw
    await this.openclawController.install(openclawPath);

    this.updateProgress('configuring', baseProgress + 70, 'Configuring OpenClaw...', 'openclaw');
    
    // Configure OpenClaw with Ollama
    await this.openclawController.configure({
      ollamaUrl: 'http://localhost:11434',
      defaultModel: 'llama3.2:3b',
    });

    // Install essential skills
    await this.openclawController.installEssentialSkills();

    this.updateProgress('complete', baseProgress + 95, 'OpenClaw installed successfully', 'openclaw');
  }

  private async configureSettings(options: InstallationOptions): Promise<void> {
    // Create shortcuts if requested
    if (options.settings.createDesktopShortcut) {
      // Platform-specific shortcut creation would go here
      this.logger.info('Creating desktop shortcut...');
    }

    if (options.settings.createStartMenuShortcut) {
      // Platform-specific shortcut creation would go here
      this.logger.info('Creating start menu shortcut...');
    }

    // Configure auto-start
    if (options.settings.autoStart) {
      // Platform-specific auto-start configuration would go here
      this.logger.info('Configuring auto-start...');
    }

    // Save installation configuration
    const config = {
      version: '1.0.0',
      installDir: options.installDir,
      installedAt: new Date().toISOString(),
      components: options.components,
    };

    const configPath = path.join(options.installDir, 'openclick-config.json');
    await fs.writeJson(configPath, config, { spaces: 2 });
  }

  private updateProgress(
    stage: InstallationProgress['stage'],
    progress: number,
    message: string,
    component?: InstallationProgress['component'],
    details?: string
  ): void {
    this.progress = {
      stage,
      component,
      progress: Math.min(100, Math.max(0, progress)),
      message,
      details,
    };

    this.emit('progress', this.progress);
    this.logger.info(`Installation progress: ${stage} - ${progress}% - ${message}`);
  }

  public getProgress(): InstallationProgress {
    return { ...this.progress };
  }

  public cancelInstallation(): void {
    this.isCancelled = true;
    this.logger.info('Installation cancelled by user');
    
    // Cancel downloads
    this.downloadManager.cancelAll();
    
    // Stop services
    this.ollamaController.stop().catch(err => 
      this.logger.error('Failed to stop Ollama:', err)
    );
    
    this.updateProgress('error', 0, 'Installation cancelled by user');
  }
}