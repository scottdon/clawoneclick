import { app } from 'electron';
import path from 'path';
import fs from 'fs-extra';
import { Logger } from '../utils/logger';

export interface Skill {
  id: string;
  name: string;
  description: string;
  author: string;
  version: string;
  category: SkillCategory;
  tags: string[];
  installed: boolean;
  installedVersion?: string;
  size: number; // bytes
  rating: number;
  downloads: number;
  lastUpdated: Date;
}

export type SkillCategory = 
  | 'productivity'
  | 'marketing'
  | 'development'
  | 'analytics'
  | 'integration'
  | 'communication'
  | 'utilities'
  | 'automation';

export class SkillManager {
  private logger: Logger;
  private skillsDir: string;
  private installedSkills: Map<string, Skill> = new Map();

  constructor() {
    this.logger = Logger.getInstance();
    this.skillsDir = path.join(app.getPath('userData'), 'skills');
  }

  public async initialize(): Promise<void> {
    await fs.ensureDir(this.skillsDir);
    await this.loadInstalledSkills();
    this.logger.info('Skill manager initialized');
  }

  private async loadInstalledSkills(): Promise<void> {
    try {
      const dirs = await fs.readdir(this.skillsDir);
      for (const dir of dirs) {
        const skillPath = path.join(this.skillsDir, dir);
        const stat = await fs.stat(skillPath);
        
        if (stat.isDirectory()) {
          const skillFile = path.join(skillPath, 'skill.json');
          if (await fs.pathExists(skillFile)) {
            const skillData = await fs.readJson(skillFile);
            this.installedSkills.set(skillData.id, skillData);
          }
        }
      }
    } catch (error) {
      this.logger.error('Failed to load installed skills:', error);
    }
  }

  public getAvailableSkills(): Skill[] {
    // This would normally fetch from a server, return mock data for demo
    return [
      {
        id: 'seo-quick-fix',
        name: 'SEO Quick Fix',
        description: 'Automate common SEO fixes with safety checks',
        author: 'OpenClick Team',
        version: '1.0.0',
        category: 'marketing',
        tags: ['seo', 'marketing', 'automation'],
        installed: this.installedSkills.has('seo-quick-fix'),
        installedVersion: this.installedSkills.get('seo-quick-fix')?.version,
        size: 250000,
        rating: 4.5,
        downloads: 1250,
        lastUpdated: new Date('2026-02-15')
      },
      {
        id: 'email-finder',
        name: 'Email Finder',
        description: 'Find and verify email addresses for businesses',
        author: 'OpenClick Team',
        version: '1.2.0',
        category: 'productivity',
        tags: ['email', 'lead-generation', 'outreach'],
        installed: this.installedSkills.has('email-finder'),
        installedVersion: this.installedSkills.get('email-finder')?.version,
        size: 180000,
        rating: 4.8,
        downloads: 890,
        lastUpdated: new Date('2026-03-01')
      },
      {
        id: 'github',
        name: 'GitHub Integration',
        description: 'Manage GitHub issues, PRs, and workflows',
        author: 'OpenClick Team',
        version: '2.0.0',
        category: 'development',
        tags: ['github', 'devops', 'automation'],
        installed: this.installedSkills.has('github'),
        installedVersion: this.installedSkills.get('github')?.version,
        size: 320000,
        rating: 4.7,
        downloads: 2100,
        lastUpdated: new Date('2026-02-28')
      },
      {
        id: 'gog',
        name: 'Google Workspace',
        description: 'Manage Gmail, Calendar, Drive, and more',
        author: 'OpenClick Team',
        version: '1.5.0',
        category: 'integration',
        tags: ['google', 'gmail', 'calendar', 'productivity'],
        installed: this.installedSkills.has('gog'),
        installedVersion: this.installedSkills.get('gog')?.version,
        size: 450000,
        rating: 4.6,
        downloads: 1560,
        lastUpdated: new Date('2026-02-20')
      },
      {
        id: 'weather',
        name: 'Weather Checker',
        description: 'Get weather forecasts and current conditions',
        author: 'OpenClick Team',
        version: '1.0.0',
        category: 'utilities',
        tags: ['weather', 'forecast', 'utilities'],
        installed: this.installedSkills.has('weather'),
        installedVersion: this.installedSkills.get('weather')?.version,
        size: 80000,
        rating: 4.2,
        downloads: 3200,
        lastUpdated: new Date('2026-01-15')
      },
      {
        id: 'pdf',
        name: 'PDF Toolkit',
        description: 'Create, edit, and analyze PDF documents',
        author: 'OpenClick Team',
        version: '1.3.0',
        category: 'utilities',
        tags: ['pdf', 'documents', 'utilities'],
        installed: this.installedSkills.has('pdf'),
        installedVersion: this.installedSkills.get('pdf')?.version,
        size: 520000,
        rating: 4.4,
        downloads: 980,
        lastUpdated: new Date('2026-02-10')
      },
      {
        id: 'docker',
        name: 'Docker Assistant',
        description: 'Build, run, and manage Docker containers',
        author: 'Community',
        version: '0.9.0',
        category: 'development',
        tags: ['docker', 'devops', 'containers'],
        installed: this.installedSkills.has('docker'),
        installedVersion: this.installedSkills.get('docker')?.version,
        size: 280000,
        rating: 4.1,
        downloads: 450,
        lastUpdated: new Date('2026-02-05')
      },
      {
        id: 'critical-code-reviewer',
        name: 'Code Reviewer',
        description: 'Conduct rigorous code reviews with security analysis',
        author: 'OpenClick Team',
        version: '1.0.0',
        category: 'development',
        tags: ['code', 'security', 'review'],
        installed: this.installedSkills.has('critical-code-reviewer'),
        installedVersion: this.installedSkills.get('critical-code-reviewer')?.version,
        size: 410000,
        rating: 4.9,
        downloads: 720,
        lastUpdated: new Date('2026-03-02')
      }
    ];
  }

  public getInstalledSkills(): Skill[] {
    return Array.from(this.installedSkills.values());
  }

  public async installSkill(skillId: string): Promise<boolean> {
    const availableSkills = this.getAvailableSkills();
    const skill = availableSkills.find(s => s.id === skillId);
    
    if (!skill) {
      this.logger.error('Skill not found:', skillId);
      return false;
    }

    if (skill.installed) {
      this.logger.info('Skill already installed:', skillId);
      return true;
    }

    try {
      // In production, this would download from a server
      // For now, just create the skill directory
      const skillPath = path.join(this.skillsDir, skillId);
      await fs.ensureDir(skillPath);
      
      const installedSkill: Skill = {
        ...skill,
        installed: true,
        installedVersion: skill.version
      };
      
      await fs.writeJson(path.join(skillPath, 'skill.json'), installedSkill);
      this.installedSkills.set(skillId, installedSkill);
      
      this.logger.info('Skill installed:', skillId);
      return true;
    } catch (error) {
      this.logger.error('Failed to install skill:', error);
      return false;
    }
  }

  public async uninstallSkill(skillId: string): Promise<boolean> {
    if (!this.installedSkills.has(skillId)) {
      return true;
    }

    try {
      const skillPath = path.join(this.skillsDir, skillId);
      await fs.remove(skillPath);
      this.installedSkills.delete(skillId);
      
      this.logger.info('Skill uninstalled:', skillId);
      return true;
    } catch (error) {
      this.logger.error('Failed to uninstall skill:', error);
      return false;
    }
  }

  public isSkillInstalled(skillId: string): boolean {
    return this.installedSkills.has(skillId);
  }

  public searchSkills(query: string): Skill[] {
    const availableSkills = this.getAvailableSkills();
    const lowerQuery = query.toLowerCase();
    
    return availableSkills.filter(skill => 
      skill.name.toLowerCase().includes(lowerQuery) ||
      skill.description.toLowerCase().includes(lowerQuery) ||
      skill.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  }

  public getSkillsByCategory(category: SkillCategory): Skill[] {
    const availableSkills = this.getAvailableSkills();
    return availableSkills.filter(skill => skill.category === category);
  }
}
