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

vi.mock('fs-extra', () => ({
  default: {
    ensureDir: vi.fn().mockResolvedValue(undefined),
    readdir: vi.fn().mockResolvedValue([]),
    stat: vi.fn().mockResolvedValue({ isDirectory: () => false }),
    pathExists: vi.fn().mockResolvedValue(false),
    readJson: vi.fn().mockResolvedValue({}),
    writeJson: vi.fn().mockResolvedValue(undefined),
    remove: vi.fn().mockResolvedValue(undefined)
  }
}));

import { SkillManager } from './skill-manager';

describe('SkillManager', () => {
  let skillManager: SkillManager;

  beforeEach(() => {
    skillManager = new SkillManager();
  });

  describe('getAvailableSkills', () => {
    it('should return array of skills', () => {
      const skills = skillManager.getAvailableSkills();
      expect(Array.isArray(skills)).toBe(true);
      expect(skills.length).toBeGreaterThan(0);
    });

    it('should have required skill properties', () => {
      const skills = skillManager.getAvailableSkills();
      const skill = skills[0];
      expect(skill).toHaveProperty('id');
      expect(skill).toHaveProperty('name');
      expect(skill).toHaveProperty('description');
      expect(skill).toHaveProperty('category');
    });
  });

  describe('searchSkills', () => {
    it('should find skills by name', () => {
      const results = skillManager.searchSkills('SEO');
      expect(results.length).toBeGreaterThan(0);
    });

    it('should find skills by tag', () => {
      const results = skillManager.searchSkills('email');
      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe('getSkillsByCategory', () => {
    it('should filter by category', () => {
      const devSkills = skillManager.getSkillsByCategory('development');
      expect(Array.isArray(devSkills)).toBe(true);
      devSkills.forEach(skill => {
        expect(skill.category).toBe('development');
      });
    });
  });
});
