import Fastify, { FastifyInstance } from 'fastify';
import { LlamaRunner } from './llama-runner';
import { Logger } from '../utils/logger';

export class InferenceServer {
  private logger: Logger;
  private server: FastifyInstance | null = null;
  private llamaRunner: LlamaRunner | null = null;
  private port: number = 8080;
  private modelPath: string;
  private isRunning: boolean = false;

  constructor(modelPath: string) {
    this.logger = Logger.getInstance();
    this.modelPath = modelPath;
  }

  public async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Inference server already running');
      return;
    }

    try {
      this.logger.info('Starting inference server on port ' + this.port);
      
      // Initialize Llama runner
      this.llamaRunner = new LlamaRunner(this.modelPath);
      await this.llamaRunner.initialize();

      // Create Fastify server
      this.server = Fastify({ logger: false });

      // OpenAI-compatible /v1/chat/completions endpoint
      this.server.post('/v1/chat/completions', async (request: any, reply) => {
        try {
          const body = request.body as any;
          const { messages, model, stream } = body;

          if (!messages || !Array.isArray(messages)) {
            return reply.status(400).send({ error: 'Invalid messages format' });
          }

          // Get the last user message
          const userMessage = messages.filter((m: any) => m.role === 'user').pop()?.content || '';

          this.logger.info('Processing chat request, message: ' + userMessage.substring(0, 50) + '...');

          // Non-streaming only for now
          const response = await this.llamaRunner!.chat(userMessage);
          
          return {
            id: 'chatcmpl-' + Math.random().toString(36).substring(7),
            object: 'chat.completion',
            created: Math.floor(Date.now() / 1000),
            model: model || 'llama-3.2-3b',
            choices: [{
              index: 0,
              message: {
                role: 'assistant',
                content: response
              },
              finish_reason: 'stop'
            }],
            usage: {
              prompt_tokens: userMessage.length,
              completion_tokens: response.length,
              total_tokens: userMessage.length + response.length
            }
          };
        } catch (error: any) {
          this.logger.error('Chat completion error:', error);
          return reply.status(500).send({ error: error.message });
        }
      });

      // Health check endpoint
      this.server.get('/health', async () => {
        return {
          status: 'ok',
          model_loaded: this.llamaRunner?.isReady() || false
        };
      });

      // Models list endpoint
      this.server.get('/v1/models', async () => {
        return {
          object: 'list',
          data: [{
            id: 'llama-3.2-3b',
            object: 'model',
            created: Math.floor(Date.now() / 1000),
            owned_by: 'local'
          }]
        };
      });

      // Start listening
      await this.server.listen({ port: this.port, host: '127.0.0.1' });
      this.isRunning = true;
      
      this.logger.info('Inference server started at http://127.0.0.1:' + this.port);
    } catch (error) {
      this.logger.error('Failed to start inference server:', error);
      throw error;
    }
  }

  public async stop(): Promise<void> {
    if (this.server) {
      await this.server.close();
      this.server = null;
    }
    
    if (this.llamaRunner) {
      await this.llamaRunner.dispose();
      this.llamaRunner = null;
    }
    
    this.isRunning = false;
    this.logger.info('Inference server stopped');
  }

  public isReady(): boolean {
    return this.isRunning && this.llamaRunner?.isReady() || false;
  }

  public getPort(): number {
    return this.port;
  }
}
