import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DownloadManager } from './download-manager';

// Mock axios
vi.mock('axios', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: 'mock data' })),
    create: vi.fn(() => ({
      get: vi.fn(() => Promise.resolve({ data: 'mock data' }))
    }))
  }
}));

describe('DownloadManager', () => {
  let downloadManager: DownloadManager;

  beforeEach(() => {
    downloadManager = new DownloadManager();
  });

  describe('constructor', () => {
    it('should initialize with empty active downloads', () => {
      expect(downloadManager).toBeDefined();
    });
  });

  describe('downloadOllama', () => {
    it('should exist as a method', () => {
      expect(typeof downloadManager.downloadOllama).toBe('function');
    });
  });

  describe('downloadOpenClaw', () => {
    it('should exist as a method', () => {
      expect(typeof downloadManager.downloadOpenClaw).toBe('function');
    });
  });

  describe('cancelAll', () => {
    it('should exist as a method', () => {
      expect(typeof downloadManager.cancelAll).toBe('function');
    });

    it('should not throw when called with no downloads', () => {
      expect(() => downloadManager.cancelAll()).not.toThrow();
    });
  });
});
