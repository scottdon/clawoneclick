import { Logger } from '../utils/logger';
import axios from 'axios';
import fs from 'fs-extra';
import path from 'path';
import { pipeline } from 'stream/promises';
import { createWriteStream } from 'fs';

export interface ModelDownloadProgress {
  downloaded: number;
  total: number;
  percentage: number;
  speed: number; // bytes per second
  eta: number; // seconds remaining
}

// Model download URLs (these would be configured for actual hosting)
const MODEL_URLS = {
  // HuggingFace or other hosting - these are placeholder URLs
  'llama-3.2-3b': 'https://huggingface.co/QuantFactory/Llama-3.2-3B-Instruct-GGUF/resolve/main/llama-3.2-3b-instruct-q4_k_m.gguf',
};

export class ModelDownloader {
  private logger: Logger;
  private modelDir: string;

  constructor(modelDir: string) {
    this.logger = Logger.getInstance();
    this.modelDir = modelDir;
  }

  public async downloadModel(
    modelName: string = 'llama-3.2-3b',
    onProgress?: (progress: ModelDownloadProgress) => void
  ): Promise<string> {
    const modelPath = path.join(this.modelDir, `${modelName}.gguf`);
    
    // Check if model already exists
    if (await fs.pathExists(modelPath)) {
      this.logger.info('Model already exists at ' + modelPath);
      return modelPath;
    }

    const url = MODEL_URLS[modelName as keyof typeof MODEL_URLS];
    if (!url) {
      throw new Error(`Unknown model: ${modelName}`);
    }

    this.logger.info('Downloading model from ' + url);
    
    // Ensure directory exists
    await fs.ensureDir(this.modelDir);

    let downloadedBytes = 0;
    let totalBytes = 0;
    let lastUpdate = Date.now();
    let lastBytes = 0;

    try {
      const response = await axios({
        method: 'get',
        url: url,
        responseType: 'stream',
        timeout: 300000 // 5 minute timeout
      });

      totalBytes = parseInt(response.headers['content-length'] || '0', 10);
      
      const writer = createWriteStream(modelPath);
      
      await pipeline(response.data, writer);

      this.logger.info('Model download complete');
      
      return modelPath;
    } catch (error: any) {
      // Clean up partial download
      if (await fs.pathExists(modelPath)) {
        await fs.remove(modelPath);
      }
      
      if (error.code === 'ECONNABORTED') {
        throw new Error('Download timed out. Please check your internet connection.');
      }
      throw error;
    }
  }

  public async verifyModel(modelPath: string): Promise<boolean> {
    try {
      const stats = await fs.stat(modelPath);
      
      // Basic sanity check - GGUF files should be at least 100MB
      if (stats.size < 100 * 1024 * 1024) {
        this.logger.warn('Model file too small, may be corrupted');
        return false;
      }

      // Check file is readable
      const fd = await fs.open(modelPath, 'r');
      await fd.close();
      
      return true;
    } catch (error) {
      this.logger.error('Model verification failed:', error);
      return false;
    }
  }

  public async getModelPath(modelName: string = 'llama-3.2-3b'): Promise<string | null> {
    const modelPath = path.join(this.modelDir, `${modelName}.gguf`);
    
    if (await fs.pathExists(modelPath)) {
      if (await this.verifyModel(modelPath)) {
        return modelPath;
      }
    }
    
    return null;
  }

  public async deleteModel(modelName: string = 'llama-3.2-3b'): Promise<void> {
    const modelPath = path.join(this.modelDir, `${modelName}.gguf`);
    
    if (await fs.pathExists(modelPath)) {
      await fs.remove(modelPath);
      this.logger.info('Model deleted: ' + modelPath);
    }
  }
}
