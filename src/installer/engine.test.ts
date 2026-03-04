import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InstallerEngine } from '../installer/engine';

// Mock dependencies
vi.mock('fs-extra', () => ({
  default: {
    ensureDir: vi.fn().mockResolvedValue(undefined),
    ensureDirSync: vi.fn(),
    writeJson: vi.fn().mockResolvedValue(undefined),
    writeJsonSync: vi.fn(),
    pathExists: vi.fn().mockResolvedValue(false)
  }
}));

vi.mock('../utils/logger', () => ({
  Logger: {
    getInstance: vi.fn().mockReturnValue({
      info: vi.fn(),
      error: vi.fn(),
      warn: vi.fn()
    })
  }
}));

vi.mock('../utils/system-info', () => ({
  checkSystemRequirements: vi.fn().mockResolvedValue({
    meetsRequirements: true,
    warnings: [],
    issues: [],
    details: {
      platform: 'linux',
      arch: 'x64',
      memory: 16 * 1024 * 1024 * 1024,
      diskSpace: 500 * 1024 * 1024 * 1024
    }
  }),
  getSystemInfo: vi.fn().mockResolvedValue({
    platform: 'linux',
    arch: 'x64',
    memory: 16 * 1024 * 1024 * 1024,
    diskSpace: 500 * 1024 * 1024 * 1024
  })
}));

vi.mock('./download-manager', () => ({
  DownloadManager: vi.fn().mockImplementation(() => ({
    downloadOllama: vi.fn().mockResolvedValue(undefined),
    downloadOpenClaw: vi.fn().mockResolvedValue(undefined),
    cancelAll: vi.fn()
  }))
}));

vi.mock('./ollama-controller', () => ({
  OllamaController: vi.fn().mockImplementation(() => ({
    install: vi.fn().mockResolvedValue(undefined),
    start: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn().mockResolvedValue(undefined),
    pullModel: vi.fn().mockResolvedValue(undefined),
    verifyModel: vi.fn().mockResolvedValue(true)
  }))
}));

vi.mock('./openclaw-controller', () => ({
  OpenClawController: vi.fn().mockImplementation(() => ({
    install: vi.fn().mockResolvedValue(undefined),
    configure: vi.fn().mockResolvedValue(undefined),
    installEssentialSkills: vi.fn().mockResolvedValue(undefined)
  }))
}));

describe('InstallerEngine', () => {
  let engine: InstallerEngine;

  beforeEach(() => {
    engine = new InstallerEngine();
  });

  describe('checkSystemRequirements', () => {
    it('should return success for supported platforms', async () => {
      const result = await engine.checkSystemRequirements();
      
      expect(result).toHaveProperty('meetsRequirements');
      expect(result).toHaveProperty('issues');
      expect(result).toHaveProperty('details');
      expect(result.details).toHaveProperty('platform');
      expect(result.details).toHaveProperty('arch');
      expect(result.details).toHaveProperty('memory');
      expect(result.details).toHaveProperty('diskSpace');
    });

    it('should include platform in details', async () => {
      const result = await engine.checkSystemRequirements();
      
      expect(['win32', 'darwin', 'linux']).toContain(result.details.platform);
    });
  });

  describe('getProgress', () => {
    it('should return initial progress state', () => {
      const progress = engine.getProgress();
      
      expect(progress).toHaveProperty('stage');
      expect(progress).toHaveProperty('progress');
      expect(progress).toHaveProperty('message');
      expect(progress.stage).toBe('checking');
      expect(progress.progress).toBe(0);
    });
  });

  describe('cancelInstallation', () => {
    it('should set cancelled flag', () => {
      engine.cancelInstallation();
      const progress = engine.getProgress();
      
      expect(progress.stage).toBe('error');
    });
  });
});
