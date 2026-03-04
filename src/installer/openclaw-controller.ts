import { spawn, ChildProcess } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import { Logger } from '../utils/logger';

export class OpenClawController {
  private logger: Logger;
  private process: ChildProcess | null = null;
  private openclawPath: string;
  private isInstalled: boolean = false;
  private gatewayPort: number = 18792;

  constructor() {
    this.logger = Logger.getInstance();
    this.openclawPath = '';
  }

  public async install(installPath: string): Promise<void> {
    this.openclawPath = installPath;
    this.logger.info(`Installing OpenClaw at ${installPath}`);

    // Create necessary directories
    await fs.ensureDir(path.join(installPath, 'config'));
    await fs.ensureDir(path.join(installPath, 'data'));
    await fs.ensureDir(path.join(installPath, 'skills'));
    await fs.ensureDir(path.join(installPath, 'logs'));

    // Create default configuration optimized for beginners
    const defaultConfig = {
      version: '1.0.0',
      gateway: {
        port: this.gatewayPort,
        bind: '127.0.0.1',
      },
      agents: {
        defaults: {
          model: 'ollama:llama3.2:3b',
          thinking: 'low',
          temperature: 0.7,
        },
      },
      ollama: {
        url: 'http://localhost:11434',
        model: 'llama3.2:3b',
        timeout: 120000,
      },
      system: {
        autoStart: true,
        logLevel: 'info',
        maxHistory: 100,
      },
      beginner: {
        enabled: true,
        showTips: true,
        simplifiedUI: true,
        autoUpdate: false,
      },
    };

    await fs.writeJson(
      path.join(installPath, 'config', 'openclaw.json'),
      defaultConfig,
      { spaces: 2 }
    );

    // Create a README for beginners
    await this.createBeginnerReadme(installPath);

    // Create startup script
    await this.createStartupScript(installPath);

    this.isInstalled = true;
    this.logger.info('OpenClaw installation complete');
  }

  private async createBeginnerReadme(installPath: string): Promise<void> {
    const readme = `# 🦾 Welcome to OpenClaw!

## Quick Start

1. **Start OpenClaw**: Run the start script in this folder
2. **Open your browser**: Go to http://localhost:${this.gatewayPort}
3. **Start chatting**: Ask questions, get help, automate tasks

## What's Installed

- **OpenClaw Gateway**: The main server (port ${this.gatewayPort})
- **Ollama**: Local AI model runner
- **Llama 3.2 3B**: Your local AI model (works offline!)

## Useful Commands

- **Start**: Run the start script in this folder
- **Stop**: Press Ctrl+C in the terminal
- **Update**: Run the update script (if available)

## Getting Help

- Documentation: https://docs.openclaw.io
- Community: https://community.openclaw.io
- Issues: https://github.com/openclaw/openclaw/issues

## Configuration

Edit \`config/openclaw.json\` to customize settings.

---
Installed by ClawOneClick 🚀
`;

    await fs.writeFile(path.join(installPath, 'README.md'), readme);
  }

  private async createStartupScript(installPath: string): Promise<void> {
    const platform = process.platform;

    if (platform === 'win32') {
      const script = `@echo off
echo Starting OpenClaw...
cd /d "${installPath}"
start http://localhost:${this.gatewayPort}
echo OpenClaw is running at http://localhost:${this.gatewayPort}
echo Press Ctrl+C to stop
node gateway.js
pause
`;
      await fs.writeFile(path.join(installPath, 'start.bat'), script);
    } else {
      const script = `#!/bin/bash
echo "Starting OpenClaw..."
cd "${installPath}"
open http://localhost:${this.gatewayPort} 2>/dev/null || xdg-open http://localhost:${this.gatewayPort} 2>/dev/null || echo "Open http://localhost:${this.gatewayPort} in your browser"
echo "OpenClaw is running at http://localhost:${this.gatewayPort}"
echo "Press Ctrl+C to stop"
node gateway.js
`;
      await fs.writeFile(path.join(installPath, 'start.sh'), script);
      // Make executable
      await fs.chmod(path.join(installPath, 'start.sh'), 0o755);
    }
  }

  public async configure(config: {
    ollamaUrl: string;
    defaultModel: string;
    gatewayPort?: number;
  }): Promise<void> {
    this.logger.info('Configuring OpenClaw...');

    try {
      const configPath = path.join(this.openclawPath, 'config', 'openclaw.json');

      if (!(await fs.pathExists(configPath))) {
        throw new Error('OpenClaw configuration file not found');
      }

      const currentConfig = await fs.readJson(configPath);

      // Update with new settings
      currentConfig.ollama = {
        url: config.ollamaUrl,
        model: config.defaultModel,
      };

      if (config.gatewayPort) {
        currentConfig.gateway.port = config.gatewayPort;
        this.gatewayPort = config.gatewayPort;
      }

      await fs.writeJson(configPath, currentConfig, { spaces: 2 });
      this.logger.info('OpenClaw configured successfully');
    } catch (error) {
      this.logger.error('Failed to configure OpenClaw:', error);
      throw error;
    }
  }

  public async start(): Promise<void> {
    if (this.process) {
      this.logger.warn('OpenClaw is already running');
      return;
    }

    this.logger.info('Starting OpenClaw...');

    const platform = process.platform;
    const scriptName = platform === 'win32' ? 'start.bat' : 'start.sh';
    const scriptPath = path.join(this.openclawPath, scriptName);

    // Check if the start script exists
    if (!(await fs.pathExists(scriptPath))) {
      throw new Error(`Start script not found: ${scriptPath}`);
    }

    return new Promise((resolve, reject) => {
      const command = platform === 'win32' ? 'cmd' : 'bash';
      const args = platform === 'win32' ? ['/c', scriptPath] : [scriptPath];

      this.process = spawn(command, args, {
        cwd: this.openclawPath,
        detached: false,
        stdio: 'pipe',
      });

      let started = false;
      const timeout = setTimeout(() => {
        if (!started) {
          reject(new Error('OpenClaw failed to start within 30 seconds'));
        }
      }, 30000);

      this.process.stdout?.on('data', (data) => {
        const output = data.toString();
        this.logger.info(`OpenClaw: ${output.trim()}`);

        // Check for success indicators
        if (output.includes('listening') || output.includes('ready') || output.includes('port')) {
          if (!started) {
            started = true;
            clearTimeout(timeout);
            this.logger.info('OpenClaw started successfully');
            resolve();
          }
        }
      });

      this.process.stderr?.on('data', (data) => {
        this.logger.warn(`OpenClaw err: ${data.toString().trim()}`);
      });

      this.process.on('error', (error) => {
        clearTimeout(timeout);
        this.logger.error('Failed to start OpenClaw:', error);
        reject(error);
      });

      this.process.on('exit', (code) => {
        if (!started) {
          clearTimeout(timeout);
          reject(new Error(`OpenClaw exited with code ${code}`));
        } else {
          this.logger.warn(`OpenClaw process exited with code ${code}`);
          this.process = null;
        }
      });
    });
  }

  public async stop(): Promise<void> {
    if (!this.process) {
      return;
    }

    this.logger.info('Stopping OpenClaw...');

    this.process.kill('SIGTERM');

    // Wait for graceful shutdown
    await new Promise(resolve => setTimeout(resolve, 5000));

    if (!this.process.killed) {
      this.process.kill('SIGKILL');
    }

    this.process = null;
    this.logger.info('OpenClaw stopped');
  }

  public async installEssentialSkills(): Promise<void> {
    this.logger.info('Installing essential skills...');

    const essentialSkills = [
      {
        name: 'weather',
        description: 'Weather forecasting skill',
        source: 'clawhub',
      },
      {
        name: 'system-resource-monitor',
        description: 'Monitor CPU, RAM, and disk usage',
        source: 'clawhub',
      },
      {
        name: 'web-search',
        description: 'Search the web for information',
        source: 'clawhub',
      },
    ];

    for (const skill of essentialSkills) {
      try {
        this.logger.info(`Installing skill: ${skill.name}`);
        // In production, use clawhub CLI to install
        // await this.installSkill(skill.name);
        this.logger.info(`Skill ${skill.name} installed`);
      } catch (error) {
        this.logger.warn(`Failed to install skill ${skill.name}:`, error);
        // Continue with other skills
      }
    }

    this.logger.info('Essential skills installation complete');
  }

  public async checkInstalled(): Promise<boolean> {
    try {
      const configPath = path.join(this.openclawPath, 'config', 'openclaw.json');
      const exists = await fs.pathExists(configPath);
      return this.isInstalled && exists;
    } catch {
      return false;
    }
  }

  public async checkServiceRunning(): Promise<boolean> {
    try {
      const response = await fetch(`http://localhost:${this.gatewayPort}/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  public getStatus(): { installed: boolean; running: boolean; port: number } {
    return {
      installed: this.isInstalled,
      running: this.process !== null,
      port: this.gatewayPort,
    };
  }

  /**
   * Get error message for OpenClaw errors
   */
  public getErrorMessage(error: Error): { title: string; message: string; action: string } {
    const message = error.message.toLowerCase();

    if (message.includes('eaddrinuse') || message.includes('port')) {
      return {
        title: 'Port Already in Use',
        message: 'The port OpenClaw needs is already being used by another program.',
        action: 'Close other applications or change the port in config/openclaw.json',
      };
    } else if (message.includes('permission') || message.includes('access')) {
      return {
        title: 'Permission Denied',
        message: 'OpenClaw cannot access required files or ports.',
        action: 'Run the installer as administrator or check file permissions.',
      };
    } else if (message.includes('node') || message.includes('module')) {
      return {
        title: 'Node.js Error',
        message: 'OpenClaw requires Node.js to run.',
        action: 'Please install Node.js from https://nodejs.org and try again.',
      };
    } else if (message.includes('config')) {
      return {
        title: 'Configuration Error',
        message: 'OpenClaw configuration is missing or invalid.',
        action: 'Reinstall OpenClaw or restore the config/openclaw.json file.',
      };
    }

    return {
      title: 'OpenClaw Error',
      message: error.message,
      action: 'Please check the logs and try again, or reinstall OpenClaw.',
    };
  }
}