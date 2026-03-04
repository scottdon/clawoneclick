import { Logger } from '../utils/logger';
import fs from 'fs-extra';

// Dynamic import for node-llama-cpp (native module)
let llamaCpp: any = null;

async function getLlamaModule() {
  if (!llamaCpp) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    llamaCpp = require('node-llama-cpp');
  }
  return llamaCpp;
}

export class LlamaRunner {
  private logger: Logger;
  private llama: any = null;
  private context: any = null;
  private session: any = null;
  private modelPath: string;
  private isLoaded: boolean = false;

  constructor(modelPath: string) {
    this.logger = Logger.getInstance();
    this.modelPath = modelPath;
  }

  public async initialize(): Promise<void> {
    try {
      this.logger.info('Initializing Llama runner...');
      
      const llamaModule = await getLlamaModule();
      const getLlama = llamaModule.getLlama;
      this.llama = await getLlama();
      
      // Check if model exists, if not throw error
      if (!await fs.pathExists(this.modelPath)) {
        throw new Error(`Model not found at ${this.modelPath}. Please download Llama 3.2 3B GGUF model.`);
      }

      this.logger.info(`Loading model from ${this.modelPath}...`);
      
      const model = await this.llama.loadModel({
        modelPath: this.modelPath,
      });

      this.context = await model.createContext();

      // Create chat session
      this.session = new llamaModule.LlamaChatSession({
        contextSequence: this.context.getSequence()
      });

      this.isLoaded = true;
      this.logger.info('Llama model loaded successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Llama:', error);
      throw error;
    }
  }

  public async chat(message: string): Promise<string> {
    if (!this.isLoaded || !this.session) {
      throw new Error('Llama not initialized. Call initialize() first.');
    }

    try {
      const response = await this.session.prompt(message);
      return response;
    } catch (error) {
      this.logger.error('Chat error:', error);
      throw error;
    }
  }

  public async *chatStream(message: string): AsyncGenerator<string> {
    if (!this.isLoaded || !this.session) {
      throw new Error('Llama not initialized. Call initialize() first.');
    }

    try {
      const response = await this.session.prompt(message);
      
      // Simulate streaming by yielding in chunks
      const words = response.split(' ');
      for (const word of words) {
        yield word + ' ';
      }
    } catch (error) {
      this.logger.error('Chat stream error:', error);
      throw error;
    }
  }

  public isReady(): boolean {
    return this.isLoaded;
  }

  public async dispose(): Promise<void> {
    if (this.context) {
      this.context.dispose();
      this.context = null;
    }
    this.session = null;
    this.isLoaded = false;
    this.logger.info('Llama runner disposed');
  }
}
