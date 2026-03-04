import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock Electron app
vi.mock('electron', () => ({
  app: {
    getPath: vi.fn(() => '/tmp/test'),
    getName: vi.fn(() => 'ClawOneClick')
  }
}));

vi.mock('./logger', () => ({
  Logger: {
    getInstance: vi.fn().mockReturnValue({
      info: vi.fn(),
      error: vi.fn(),
      warn: vi.fn()
    })
  }
}));

import { LicenseManager } from './license-manager';

describe('LicenseManager', () => {
  let licenseManager: LicenseManager;

  beforeEach(() => {
    licenseManager = new LicenseManager();
  });

  describe('getTier', () => {
    it('should return free tier by default', () => {
      expect(licenseManager.getTier()).toBe('free');
    });
  });

  describe('hasFeature', () => {
    it('should have basic features for free tier', () => {
      expect(licenseManager.hasFeature('basic-chat')).toBe(true);
      expect(licenseManager.hasFeature('local-processing')).toBe(true);
    });

    it('should not have pro features for free tier', () => {
      expect(licenseManager.hasFeature('cost-optimizer')).toBe(false);
      expect(licenseManager.hasFeature('skill-marketplace')).toBe(false);
    });
  });

  describe('isTrialAvailable', () => {
    it('should return true for unused free tier', () => {
      expect(licenseManager.isTrialAvailable()).toBe(true);
    });
  });

  describe('activatePro', () => {
    it('should reject invalid license keys', async () => {
      const result = await licenseManager.activatePro('INVALID');
      expect(result).toBe(false);
    });

    it('should accept valid PRO- license keys', async () => {
      const result = await licenseManager.activatePro('PRO-ABC123');
      expect(result).toBe(true);
      expect(licenseManager.getTier()).toBe('pro');
    });
  });

  describe('getUsageMetrics', () => {
    it('should return metrics object', () => {
      const metrics = licenseManager.getUsageMetrics();
      expect(metrics).toHaveProperty('dailyAPICalls');
      expect(metrics).toHaveProperty('tokenUsage');
      expect(metrics).toHaveProperty('costThisMonth');
    });
  });
});
