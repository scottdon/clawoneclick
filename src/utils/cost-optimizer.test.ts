import { describe, it, expect, beforeEach } from 'vitest';
import { CostOptimizer } from './cost-optimizer';

describe('CostOptimizer', () => {
  let optimizer: CostOptimizer;

  beforeEach(() => {
    optimizer = new CostOptimizer();
  });

  describe('selectModel', () => {
    it('should return a model ID', () => {
      const modelId = optimizer.selectModel('simple');
      expect(modelId).toBeDefined();
      expect(typeof modelId).toBe('string');
    });

    it('should prefer local models for simple tasks', () => {
      const modelId = optimizer.selectModel('simple');
      expect(modelId).toMatch(/^(llama|mistral)/);
    });
  });

  describe('trackAPICall', () => {
    it('should track API calls without error', () => {
      expect(() => {
        optimizer.trackAPICall('openai', 'gpt-4o', 100, 50, 1500, true);
      }).not.toThrow();
    });
  });

  describe('getMonthlyCost', () => {
    it('should return a number', () => {
      const cost = optimizer.getMonthlyCost();
      expect(typeof cost).toBe('number');
    });
  });

  describe('getAllModels', () => {
    it('should return array of models', () => {
      const models = optimizer.getAllModels();
      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);
    });
  });

  describe('calculateSavings', () => {
    it('should return savings report', () => {
      const report = optimizer.calculateSavings();
      expect(report).toHaveProperty('totalSpent');
      expect(report).toHaveProperty('localSaved');
      expect(report).toHaveProperty('savingsPercent');
    });
  });
});
