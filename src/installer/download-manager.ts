import fs from 'fs-extra';
import path from 'path';
import { Logger } from '../utils/logger';
import fetch from 'node-fetch';
import { createWriteStream, createReadStream } from 'fs';
import { Extract } from 'unzipper';
import * as tar from 'tar';

interface PlatformInfo {
  platform: 'win32' | 'darwin' | 'linux';
  arch: 'x64' | 'arm64' | 'unknown';
  isValid: boolean;
  errorMessage?: string;
}

interface DownloadError extends Error {
  code: string;
  url?: string;
  recoverable: boolean;
}

export class DownloadManager {
  private logger: Logger;
  private activeDownloads: Map<string, AbortController> = new Map();

  constructor() {
    this.logger = Logger.getInstance();
  }

  private detectPlatform(): PlatformInfo {
    const platform = process.platform as string;
    const arch = process.arch as string;

    // Supported platforms: win32, darwin, linux
    if (!['win32', 'darwin', 'linux'].includes(platform)) {
      return {
        platform: 'linux',
        arch: 'unknown',
        isValid: false,
        errorMessage: `Unsupported platform: ${platform}. ClawOneClick supports Windows, macOS, and Linux only.`,
      };
    }

    // Supported architectures: x64, arm64
    if (!['x64', 'arm64'].includes(arch)) {
      return {
        platform: platform as 'win32' | 'darwin' | 'linux',
        arch: 'unknown',
        isValid: false,
        errorMessage: `Unsupported architecture: ${arch}. ClawOneClick requires 64-bit (x64) or ARM64 processor.`,
      };
    }

    return {
      platform: platform as 'win32' | 'darwin' | 'linux',
      arch: arch as 'x64' | 'arm64',
      isValid: true,
    };
  }

  public async downloadOllama(
    targetDir: string,
    onProgress?: (progress: number, message?: string) => void
  ): Promise<string> {
    const platformInfo = this.detectPlatform();

    if (!platformInfo.isValid) {
      const error = new Error(platformInfo.errorMessage) as DownloadError;
      error.code = 'PLATFORM_UNSUPPORTED';
      error.recoverable = false;
      throw error;
    }

    // Determine download URL based on platform and architecture
    let downloadUrl: string;
    let filename: string;

    switch (platformInfo.platform) {
      case 'win32':
        filename = 'OllamaSetup.exe';
        downloadUrl = `https://ollama.com/download/${filename}`;
        break;
      case 'darwin':
        // macOS uses universal binary now
        filename = 'Ollama-darwin.zip';
        downloadUrl = `https://ollama.com/download/${filename}`;
        break;
      case 'linux':
        if (platformInfo.arch === 'arm64') {
          filename = 'ollama-linux-arm64';
        } else {
          filename = 'ollama-linux-amd64';
        }
        downloadUrl = `https://ollama.com/download/${filename}`;
        break;
    }

    this.logger.info(`Platform detected: ${platformInfo.platform} (${platformInfo.arch})`);
    this.logger.info(`Downloading Ollama from: ${downloadUrl}`);

    await fs.ensureDir(targetDir);
    const filePath = path.join(targetDir, filename);

    try {
      return await this.downloadFile(downloadUrl, filePath, onProgress);
    } catch (error) {
      const downloadError = error as DownloadError;
      downloadError.code = downloadError.code || 'DOWNLOAD_FAILED';
      downloadError.recoverable = true;
      throw downloadError;
    }
  }

  public async downloadOpenClaw(
    targetDir: string,
    onProgress?: (progress: number, message?: string) => void
  ): Promise<string> {
    // Try multiple sources for OpenClaw
    const sources = [
      {
        url: 'https://github.com/openclaw/openclaw/releases/latest/download/openclaw.tar.gz',
        filename: 'openclaw.tar.gz',
      },
      {
        // Fallback to local build if available
        url: 'https://openclaw.io/downloads/openclaw-latest.tar.gz',
        filename: 'openclaw.tar.gz',
      },
    ];

    await fs.ensureDir(targetDir);

    let lastError: Error | null = null;

    for (const source of sources) {
      const filePath = path.join(targetDir, source.filename);

      try {
        if (onProgress) {
          onProgress(0, `Trying download source: ${source.url}`);
        }

        const downloadedPath = await this.downloadFile(source.url, filePath, onProgress);

        // Verify the download
        const isValid = await this.verifyDownload(downloadedPath);
        if (!isValid) {
          throw new Error('Downloaded file verification failed');
        }

        // Extract the archive
        if (onProgress) {
          onProgress(100, 'Extracting files...');
        }

        const extractedPath = await this.extractTarGz(downloadedPath, targetDir);

        // Clean up the archive
        await fs.unlink(downloadedPath).catch(() => {
          this.logger.warn('Failed to clean up archive file');
        });

        return extractedPath;
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(`Failed to download from ${source.url}:`, lastError);

        // Try next source
        continue;
      }
    }

    // All sources failed
    const downloadError = new Error(
      `Failed to download OpenClaw from all sources. Last error: ${lastError?.message}`
    ) as DownloadError;
    downloadError.code = 'DOWNLOAD_FAILED_ALL_SOURCES';
    downloadError.recoverable = false;
    throw downloadError;
  }

  private async downloadFile(
    url: string,
    filePath: string,
    onProgress?: (progress: number, message?: string) => void
  ): Promise<string> {
    const controller = new AbortController();
    const downloadId = `${url}-${Date.now()}`;
    this.activeDownloads.set(downloadId, controller);

    try {
      this.logger.info(`Downloading ${url} to ${filePath}`);

      if (onProgress) {
        onProgress(0, 'Connecting...');
      }

      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'ClawOneClick/1.0 (https://clawoneclick.io)',
          'Accept': '*/*',
        },
      });

      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}: ${response.statusText}`) as DownloadError;
        error.code = `HTTP_${response.status}`;
        error.url = url;
        error.recoverable = response.status >= 500; // Server errors are potentially recoverable
        throw error;
      }

      const contentLength = response.headers.get('content-length');
      const totalBytes = contentLength ? parseInt(contentLength, 10) : 0;
      let downloadedBytes = 0;
      let lastProgress = 0;
      const startTime = Date.now();

      const fileStream = createWriteStream(filePath);
      const reader = response.body;

      if (!reader) {
        const error = new Error('Response body is null') as DownloadError;
        error.code = 'EMPTY_RESPONSE';
        error.recoverable = true;
        throw error;
      }

      // Track download progress
      for await (const chunk of reader) {
        if (controller.signal.aborted) {
          fileStream.close();
          fs.unlink(filePath).catch(() => {});
          const error = new Error('Download cancelled by user') as DownloadError;
          error.code = 'CANCELLED';
          error.recoverable = true;
          throw error;
        }

        downloadedBytes += chunk.length;
        fileStream.write(chunk);

        if (totalBytes > 0 && onProgress) {
          const progress = Math.min((downloadedBytes / totalBytes) * 100, 99);

          // Only update if progress changed significantly (1% or more)
          if (progress - lastProgress >= 1) {
            const elapsed = (Date.now() - startTime) / 1000;
            const speed = downloadedBytes / elapsed;
            const speedMB = (speed / 1024 / 1024).toFixed(2);
            const downloadedMB = (downloadedBytes / 1024 / 1024).toFixed(1);
            const totalMB = (totalBytes / 1024 / 1024).toFixed(1);

            onProgress(
              progress,
              `${progress.toFixed(0)}% (${downloadedMB} MB / ${totalMB} MB) - ${speedMB} MB/s`
            );
            lastProgress = progress;
          }
        }
      }

      fileStream.end();
      await new Promise<void>((resolve, reject) => {
        fileStream.on('finish', () => resolve());
        fileStream.on('error', (err) => {
          const error = err as DownloadError;
          error.code = 'WRITE_ERROR';
          error.recoverable = false;
          reject(error);
        });
      });

      if (onProgress) {
        onProgress(100, 'Download complete');
      }

      this.logger.info(`Download completed: ${filePath}`);
      return filePath;

    } catch (error) {
      // Clean up partial download
      if (await fs.pathExists(filePath)) {
        await fs.unlink(filePath).catch(() => {});
      }
      throw error;
    } finally {
      this.activeDownloads.delete(downloadId);
    }
  }

  private async extractTarGz(sourcePath: string, targetDir: string): Promise<string> {
    this.logger.info(`Extracting ${sourcePath} to ${targetDir}`);

    // Check if file exists
    if (!(await fs.pathExists(sourcePath))) {
      const error = new Error(`Archive not found: ${sourcePath}`) as DownloadError;
      error.code = 'ARCHIVE_NOT_FOUND';
      error.recoverable = false;
      throw error;
    }

    try {
      // Extract using the tar library
      await tar.extract({
        file: sourcePath,
        cwd: targetDir,
        strip: 1, // Remove top-level directory from archive
      });

      this.logger.info(`Extraction completed: ${targetDir}`);

      // Return the extraction directory
      return targetDir;
    } catch (error) {
      const extractError = new Error(
        `Failed to extract archive: ${(error as Error).message}`
      ) as DownloadError;
      extractError.code = 'EXTRACTION_FAILED';
      extractError.recoverable = false;
      throw extractError;
    }
  }

  public async extractZip(sourcePath: string, targetDir: string): Promise<string> {
    this.logger.info(`Extracting ZIP ${sourcePath} to ${targetDir}`);

    // Check if file exists
    if (!(await fs.pathExists(sourcePath))) {
      const error = new Error(`ZIP archive not found: ${sourcePath}`) as DownloadError;
      error.code = 'ARCHIVE_NOT_FOUND';
      error.recoverable = false;
      throw error;
    }

    await fs.ensureDir(targetDir);

    return new Promise((resolve, reject) => {
      createReadStream(sourcePath)
        .pipe(Extract({ path: targetDir }))
        .on('close', () => {
          this.logger.info(`ZIP extraction completed: ${targetDir}`);
          resolve(targetDir);
        })
        .on('error', (error) => {
          this.logger.error(`ZIP extraction failed:`, error);
          const extractError = error as DownloadError;
          extractError.code = 'ZIP_EXTRACTION_FAILED';
          extractError.recoverable = false;
          reject(extractError);
        });
    });
  }

  /**
   * Extract archive based on file extension
   */
  public async extractArchive(sourcePath: string, targetDir: string): Promise<string> {
    const ext = path.extname(sourcePath).toLowerCase();

    if (ext === '.zip') {
      return this.extractZip(sourcePath, targetDir);
    } else if (ext === '.gz' || sourcePath.endsWith('.tar.gz') || sourcePath.endsWith('.tgz')) {
      return this.extractTarGz(sourcePath, targetDir);
    } else {
      const error = new Error(`Unsupported archive format: ${ext}`) as DownloadError;
      error.code = 'UNSUPPORTED_ARCHIVE';
      error.recoverable = false;
      throw error;
    }
  }

  public cancelAll(): void {
    this.logger.info('Cancelling all downloads');
    for (const [id, controller] of this.activeDownloads) {
      controller.abort();
      this.activeDownloads.delete(id);
    }
  }

  public async verifyDownload(filePath: string, expectedSize?: number): Promise<boolean> {
    try {
      const stats = await fs.stat(filePath);

      if (stats.size === 0) {
        this.logger.error(`Downloaded file is empty: ${filePath}`);
        return false;
      }

      if (expectedSize && stats.size !== expectedSize) {
        this.logger.warn(`File size mismatch: ${stats.size} vs ${expectedSize}`);
        // Don't fail for size mismatch - could be updated release
        return true;
      }

      return true;
    } catch (error) {
      this.logger.error(`Failed to verify download:`, error);
      return false;
    }
  }

  /**
   * Get human-readable error message for download errors
   */
  public getErrorMessage(error: Error): { title: string; message: string; action: string } {
    const downloadError = error as DownloadError;

    switch (downloadError.code) {
      case 'PLATFORM_UNSUPPORTED':
        return {
          title: 'Unsupported Platform',
          message: error.message,
          action: 'Please use Windows, macOS, or Linux with a 64-bit processor.',
        };
      case 'HTTP_404':
        return {
          title: 'Download Not Found',
          message: 'The download file could not be found on the server.',
          action: 'Please check your internet connection or try again later.',
        };
      case 'HTTP_503':
      case 'HTTP_502':
      case 'HTTP_504':
        return {
          title: 'Server Error',
          message: 'The download server is temporarily unavailable.',
          action: 'Please wait a few minutes and try again.',
        };
      case 'DOWNLOAD_FAILED_ALL_SOURCES':
        return {
          title: 'Download Failed',
          message: 'Unable to download from any available source.',
          action: 'Please check your internet connection and try again.',
        };
      case 'CANCELLED':
        return {
          title: 'Download Cancelled',
          message: 'The download was cancelled.',
          action: 'You can restart the download from the previous step.',
        };
      case 'EXTRACTION_FAILED':
        return {
          title: 'Extraction Failed',
          message: 'Failed to extract the downloaded files.',
          action: 'Please ensure you have enough disk space and try again.',
        };
      case 'WRITE_ERROR':
        return {
          title: 'Disk Write Error',
          message: 'Failed to write files to disk.',
          action: 'Please check that you have sufficient disk space and permissions.',
        };
      default:
        return {
          title: 'Download Error',
          message: error.message || 'An unknown error occurred during download.',
          action: 'Please try again. If the problem persists, check your internet connection.',
        };
    }
  }
}