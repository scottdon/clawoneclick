import { spawn, ChildProcess, execFile } from 'child_process';
import { promisify } from 'util';
import { Logger } from '../utils/logger';
import fetch from 'node-fetch';
import fs from 'fs-extra';
import path from 'path';

const execFileAsync = promisify(execFile);

interface PullProgress {
  status: string;
  completed?: number;
  total?: number;
}

export class OllamaController {
  private logger: Logger;
  private process: ChildProcess | null = null;
  private ollamaPath: string;
  private isRunning: boolean = false;
  private ollamaHost: string = 'http://localhost:11434';

  constructor() {
    this.logger = Logger.getInstance();
    this.ollamaPath = '';
  }

  /**
   * Get the Ollama binary path based on platform
   */
  private getOllamaBinary(): string {
    if (this.ollamaPath) {
      return this.ollamaPath;
    }

    // Try to find ollama in common locations
    const platform = process.platform;

    if (platform === 'win32') {
      // On Windows, check common install locations
      const possiblePaths = [
        path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Ollama', 'ollama.exe'),
        path.join(process.env.PROGRAMFILES || '', 'Ollama', 'ollama.exe'),
        'ollama.exe',
      ];

      for (const p of possiblePaths) {
        if (fs.existsSync(p)) {
          return p;
        }
      }

      // Fall back to PATH
      return 'ollama';
    } else {
      // macOS and Linux
      const possiblePaths = [
        '/usr/local/bin/ollama',
        '/opt/homebrew/bin/ollama',  // macOS Homebrew ARM
        '/usr/bin/ollama',
        path.join(process.env.HOME || '', '.ollama', 'bin', 'ollama'),
      ];

      for (const p of possiblePaths) {
        if (fs.existsSync(p)) {
          return p;
        }
      }

      // Fall back to PATH
      return 'ollama';
    }
  }

  public async install(ollamaPath: string): Promise<void> {
    this.ollamaPath = ollamaPath;
    this.logger.info(`Ollama path set to: ${ollamaPath}`);

    // Verify the binary exists
    const exists = await fs.pathExists(ollamaPath);
    if (!exists) {
      this.logger.warn(`Ollama binary not found at: ${ollamaPath}`);
      throw new Error(`Ollama binary not found at: ${ollamaPath}`);
    }

    this.logger.info('Ollama installation verified');
  }

  public async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Ollama is already running');
      return;
    }

    // Check if already running on port 11434
    const isAlreadyRunning = await this.checkServiceRunning();
    if (isAlreadyRunning) {
      this.logger.info('Ollama service is already running');
      this.isRunning = true;
      return;
    }

    this.logger.info('Starting Ollama service...');

    const binary = this.getOllamaBinary();

    return new Promise((resolve, reject) => {
      this.process = spawn(binary, ['serve'], {
        detached: false,
        stdio: 'pipe',
        env: {
          ...process.env,
          OLLAMA_HOST: '127.0.0.1:11434',
        },
      });

      let started = false;
      const timeout = setTimeout(() => {
        if (!started) {
          reject(new Error('Ollama failed to start within 30 seconds'));
        }
      }, 30000);

      this.process.stdout?.on('data', (data) => {
        this.logger.info(`Ollama: ${data.toString().trim()}`);
      });

      this.process.stderr?.on('data', (data) => {
        this.logger.warn(`Ollama err: ${data.toString().trim()}`);
      });

      this.process.on('error', (error) => {
        clearTimeout(timeout);
        this.logger.error('Failed to start Ollama:', error);
        reject(error);
      });

      this.process.on('exit', (code) => {
        if (!started) {
          clearTimeout(timeout);
          reject(new Error(`Ollama exited with code ${code}`));
        } else {
          this.isRunning = false;
          this.logger.warn(`Ollama process exited with code ${code}`);
        }
      });

      // Wait a bit and check if service is running
      setTimeout(async () => {
        const running = await this.checkServiceRunning();
        if (running) {
          started = true;
          this.isRunning = true;
          clearTimeout(timeout);
          this.logger.info('Ollama service started successfully');
          resolve();
        }
      }, 3000);
    });
  }

  public async stop(): Promise<void> {
    if (!this.isRunning && !this.process) {
      return;
    }

    this.logger.info('Stopping Ollama service...');

    if (this.process) {
      this.process.kill('SIGTERM');

      // Wait for graceful shutdown
      await new Promise(resolve => setTimeout(resolve, 5000));

      if (!this.process.killed) {
        this.process.kill('SIGKILL');
      }

      this.process = null;
    }

    this.isRunning = false;
    this.logger.info('Ollama service stopped');
  }

  /**
   * Pull a model from Ollama with real progress tracking
   */
  public async pullModel(
    modelName: string,
    onProgress?: (progress: number, message?: string) => void
  ): Promise<void> {
    this.logger.info(`Pulling model: ${modelName}`);

    if (onProgress) {
      onProgress(0, 'Starting download...');
    }

    const binary = this.getOllamaBinary();

    return new Promise((resolve, reject) => {
      const pullProcess = spawn(binary, ['pull', modelName], {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: {
          ...process.env,
          OLLAMA_HOST: '127.0.0.1:11434',
        },
      });

      let buffer = '';

      pullProcess.stdout?.on('data', (data: Buffer) => {
        buffer += data.toString();

        // Parse JSON progress lines
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line

        for (const line of lines) {
          if (line.trim()) {
            try {
              const progress: PullProgress = JSON.parse(line);
              this.logger.info(`Pull progress: ${progress.status}`);

              if (progress.completed !== undefined && progress.total !== undefined) {
                const percent = Math.min(
                  (progress.completed / progress.total) * 100,
                  99
                );

                if (onProgress) {
                  const downloaded = (progress.completed / 1024 / 1024).toFixed(1);
                  const total = (progress.total / 1024 / 1024).toFixed(1);
                  onProgress(
                    percent,
                    `${percent.toFixed(0)}% (${downloaded} MB / ${total} MB) - ${progress.status}`
                  );
                }
              } else {
                if (onProgress) {
                  onProgress(0, progress.status);
                }
              }
            } catch {
              // Not JSON, just log it
              this.logger.info(`Pull output: ${line}`);
            }
          }
        }
      });

      pullProcess.stderr?.on('data', (data) => {
        this.logger.warn(`Pull stderr: ${data.toString().trim()}`);
      });

      pullProcess.on('error', (error) => {
        this.logger.error('Failed to pull model:', error);
        reject(error);
      });

      pullProcess.on('close', (code) => {
        if (code === 0) {
          if (onProgress) {
            onProgress(100, 'Download complete');
          }
          this.logger.info(`Model ${modelName} pulled successfully`);
          resolve();
        } else {
          reject(new Error(`Failed to pull model: exited with code ${code}`));
        }
      });
    });
  }

  public async verifyModel(modelName: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.ollamaHost}/api/tags`);
      if (!response.ok) {
        return false;
      }

      const data = await response.json() as { models?: Array<{ name: string }> };
      const models = data.models || [];

      return models.some((m) => m.name === modelName);
    } catch (error) {
      this.logger.error('Failed to verify model:', error);
      return false;
    }
  }

  public async checkServiceRunning(): Promise<boolean> {
    try {
      const response = await fetch(`${this.ollamaHost}/api/tags`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  public async isInstalled(): Promise<boolean> {
    try {
      const binary = this.getOllamaBinary();
      const result = await execFileAsync(binary, ['--version']);
      return result.stdout.includes('ollama');
    } catch {
      return false;
    }
  }

  public getStatus(): { running: boolean; modelLoaded: string | null } {
    return {
      running: this.isRunning,
      modelLoaded: null,
    };
  }

  /**
   * Get error message for Ollama errors
   */
  public getErrorMessage(error: Error): { title: string; message: string; action: string } {
    const message = error.message.toLowerCase();

    if (message.includes('connection refused')) {
      return {
        title: 'Ollama Not Running',
        message: 'Could not connect to Ollama service.',
        action: 'Please start Ollama first or reinstall it.',
      };
    } else if (message.includes('not found') || message.includes('no such file')) {
      return {
        title: 'Ollama Not Found',
        message: 'Ollama binary could not be found.',
        action: 'Please install Ollama or specify the correct path.',
      };
    } else if (message.includes('permission denied')) {
      return {
        title: 'Permission Denied',
        message: 'Cannot access Ollama due to permission restrictions.',
        action: 'Please run the installer as administrator or check file permissions.',
      };
    } else if (message.includes('disk')) {
      return {
        title: 'Insufficient Disk Space',
        message: 'Not enough disk space to download the model.',
        action: 'Please free up disk space (at least 5GB recommended) and try again.',
      };
    }

    return {
      title: 'Ollama Error',
      message: error.message,
      action: 'Please check your installation and try again.',
    };
  }
}