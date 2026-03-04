import { Logger } from '../utils/logger';

export type ModelProvider = 'local' | 'anthropic' | 'openai' | 'google' | 'deepseek' | 'xai';

export interface ModelInfo {
  id: string;
  name: string;
  provider: ModelProvider;
  costPer1kInput: number;  // USD
  costPer1kOutput: number; // USD
  latency: number;          // ms (average)
  quality: number;         // 1-10
  contextLength: number;    // tokens
  bestFor: string[];
}

export interface APICall {
  id: string;
  timestamp: Date;
  provider: ModelProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  latency: number;
  success: boolean;
}

export interface CostSavingsReport {
  totalSpent: number;
  localSaved: number;
  cloudSpent: number;
  savingsPercent: number;
  apiCallsByProvider: Record<ModelProvider, number>;
  topModels: { model: string; calls: number; cost: number }[];
}

export class CostOptimizer {
  private logger: Logger;
  private apiCalls: APICall[] = [];
  private budgetLimit: number = 100; // USD per month
  private autoSwitch: boolean = true;
  
  // Model registry with pricing
  private models: ModelInfo[] = [
    // Local models (free)
    { id: 'llama3.2:3b', name: 'Llama 3.2 3B', provider: 'local', costPer1kInput: 0, costPer1kOutput: 0, latency: 500, quality: 7, contextLength: 128000, bestFor: ['simple', 'fast'] },
    { id: 'llama3.1:8b', name: 'Llama 3.1 8B', provider: 'local', costPer1kInput: 0, costPer1kOutput: 0, latency: 1200, quality: 8, contextLength: 128000, bestFor: ['balanced'] },
    { id: 'mistral', name: 'Mistral 7B', provider: 'local', costPer1kInput: 0, costPer1kOutput: 0, latency: 800, quality: 7, contextLength: 8192, bestFor: ['fast', 'coding'] },
    
    // Anthropic models
    { id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5', provider: 'anthropic', costPer1kInput: 0.003, costPer1kOutput: 0.015, latency: 1500, quality: 10, contextLength: 200000, bestFor: ['complex', 'reasoning'] },
    { id: 'claude-opus-4-6', name: 'Claude Opus 4.6', provider: 'anthropic', costPer1kInput: 0.015, costPer1kOutput: 0.075, latency: 2000, quality: 10, contextLength: 200000, bestFor: ['complex', 'reasoning', 'writing'] },
    { id: 'claude-flash', name: 'Claude Flash', provider: 'anthropic', costPer1kInput: 0.00025, costPer1kOutput: 0.00125, latency: 500, quality: 8, contextLength: 200000, bestFor: ['fast', 'simple'] },
    
    // OpenAI models
    { id: 'gpt-4o', name: 'GPT-4o', provider: 'openai', costPer1kInput: 0.0025, costPer1kOutput: 0.01, latency: 1500, quality: 9, contextLength: 128000, bestFor: ['balanced', 'coding'] },
    { id: 'gpt-4o-mini', name: 'GPT-4o Mini', provider: 'openai', costPer1kInput: 0.00015, costPer1kOutput: 0.0006, latency: 400, quality: 7, contextLength: 128000, bestFor: ['fast', 'simple'] },
    
    // Google models
    { id: 'gemini-2.5-pro', name: 'Gemini 2.5 Pro', provider: 'google', costPer1kInput: 0.00125, costPer1kOutput: 0.005, latency: 1000, quality: 9, contextLength: 1000000, bestFor: ['long-context', 'multimodal'] },
    { id: 'gemini-3-flash', name: 'Gemini 3 Flash', provider: 'google', costPer1kInput: 0.000075, costPer1kOutput: 0.0003, latency: 300, quality: 7, contextLength: 1000000, bestFor: ['fast', 'simple'] },
    
    // DeepSeek models
    { id: 'deepseek-chat', name: 'DeepSeek Chat', provider: 'deepseek', costPer1kInput: 0.00014, costPer1kOutput: 0.00028, latency: 800, quality: 7, contextLength: 64000, bestFor: ['coding', 'balanced'] },
    { id: 'deepseek-reasoner', name: 'DeepSeek R1', provider: 'deepseek', costPer1kInput: 0.00055, costPer1kOutput: 0.00219, latency: 1500, quality: 8, contextLength: 64000, bestFor: ['reasoning', 'complex'] },
    
    // xAI Grok
    { id: 'grok-3', name: 'Grok 3', provider: 'xai', costPer1kInput: 0.005, costPer1kOutput: 0.015, latency: 1200, quality: 8, contextLength: 131072, bestFor: ['creative', 'balanced'] },
    { id: 'grok-vision', name: 'Grok Vision', provider: 'xai', costPer1kInput: 0.005, costPer1kOutput: 0.015, latency: 1500, quality: 8, contextLength: 32768, bestFor: ['vision', 'multimodal'] },
  ];

  constructor() {
    this.logger = Logger.getInstance();
  }

  public setBudgetLimit(limit: number): void {
    this.budgetLimit = limit;
    this.logger.info('Budget limit set to:', limit);
  }

  public setAutoSwitch(enabled: boolean): void {
    this.autoSwitch = enabled;
    this.logger.info('Auto-switch:', enabled);
  }

  public trackAPICall(
    provider: ModelProvider,
    model: string,
    inputTokens: number,
    outputTokens: number,
    latency: number,
    success: boolean
  ): void {
    const modelInfo = this.models.find(m => m.id === model);
    const costPer1kInput = modelInfo?.costPer1kInput || 0;
    const costPer1kOutput = modelInfo?.costPer1kOutput || 0;
    
    const cost = (inputTokens / 1000) * costPer1kInput + 
                 (outputTokens / 1000) * costPer1kOutput;

    const apiCall: APICall = {
      id: `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      provider,
      model,
      inputTokens,
      outputTokens,
      cost,
      latency,
      success
    };

    this.apiCalls.push(apiCall);
    
    // Check budget
    const monthlyCost = this.getMonthlyCost();
    if (monthlyCost > this.budgetLimit) {
      this.logger.warn('Monthly cost exceeds budget:', monthlyCost);
    }
  }

  public selectModel(taskComplexity: 'simple' | 'balanced' | 'complex' | 'creative'): string {
    // Task complexity analysis for model selection
    const complexityMap: Record<string, ModelProvider[]> = {
      simple: ['local', 'deepseek', 'google', 'openai'],
      balanced: ['local', 'deepseek', 'openai', 'google'],
      complex: ['anthropic', 'deepseek', 'openai'],
      creative: ['xai', 'anthropic', 'openai']
    };

    const preferredProviders = complexityMap[taskComplexity] || ['local'];
    
    // Find best model among preferred providers
    for (const provider of preferredProviders) {
      const availableModels = this.models
        .filter(m => m.provider === provider)
        .sort((a, b) => a.costPer1kInput - b.costPer1kInput);
      
      if (availableModels.length > 0) {
        const selected = availableModels[0];
        this.logger.info(`Selected model: ${selected.name} for ${taskComplexity} task`);
        return selected.id;
      }
    }

    // Fallback to local model
    return 'llama3.2:3b';
  }

  public getModelInfo(modelId: string): ModelInfo | undefined {
    return this.models.find(m => m.id === modelId);
  }

  public getAllModels(): ModelInfo[] {
    return [...this.models];
  }

  public getModelsByProvider(provider: ModelProvider): ModelInfo[] {
    return this.models.filter(m => m.provider === provider);
  }

  public getMonthlyCost(): number {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    return this.apiCalls
      .filter(call => call.timestamp >= startOfMonth)
      .reduce((sum, call) => sum + call.cost, 0);
  }

  public calculateSavings(): CostSavingsReport {
    const monthlyCalls = this.apiCalls.filter(call => {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      return call.timestamp >= startOfMonth;
    });

    const totalSpent = monthlyCalls.reduce((sum, call) => sum + call.cost, 0);
    
    const localCalls = monthlyCalls.filter(call => call.provider === 'local');
    const localSaved = localCalls.reduce((sum, call) => {
      // Calculate what it would have cost with cheapest cloud model
      const cloudCost = (call.inputTokens + call.outputTokens) / 1000 * 0.00015;
      return sum + cloudCost;
    }, 0);

    const cloudCalls = monthlyCalls.filter(call => call.provider !== 'local');
    const cloudSpent = cloudCalls.reduce((sum, call) => sum + call.cost, 0);

    const apiCallsByProvider = {} as Record<ModelProvider, number>;
    monthlyCalls.forEach(call => {
      apiCallsByProvider[call.provider] = (apiCallsByProvider[call.provider] || 0) + 1;
    });

    // Top models
    const modelCounts: Record<string, { calls: number; cost: number }> = {};
    monthlyCalls.forEach(call => {
      if (!modelCounts[call.model]) {
        modelCounts[call.model] = { calls: 0, cost: 0 };
      }
      modelCounts[call.model].calls++;
      modelCounts[call.model].cost += call.cost;
    });

    const topModels = Object.entries(modelCounts)
      .map(([model, data]) => ({ model, ...data }))
      .sort((a, b) => b.cost - a.cost)
      .slice(0, 5);

    return {
      totalSpent,
      localSaved,
      cloudSpent,
      savingsPercent: totalSpent > 0 ? (localSaved / (totalSpent + localSaved)) * 100 : 0,
      apiCallsByProvider,
      topModels
    };
  }

  public suggestOptimizations(): string[] {
    const suggestions: string[] = [];
    const savings = this.calculateSavings();

    if (savings.savingsPercent < 50) {
      suggestions.push('Consider using local models for simple tasks to save costs');
    }

    const expensiveCalls = this.apiCalls.filter(call => call.cost > 0.10);
    if (expensiveCalls.length > 10) {
      suggestions.push(`Found ${expensiveCalls.length} expensive API calls. Consider using cheaper models for routine tasks`);
    }

    const failedCalls = this.apiCalls.filter(call => !call.success);
    if (failedCalls.length > 5) {
      suggestions.push(`${failedCalls.length} failed API calls detected. Check error logs for issues`);
    }

    if (this.getMonthlyCost() > this.budgetLimit * 0.8) {
      suggestions.push(`Approaching monthly budget limit (${this.budgetLimit}). Enable auto-switch to stay under budget`);
    }

    return suggestions;
  }

  public clearHistory(): void {
    this.apiCalls = [];
    this.logger.info('API call history cleared');
  }
}
