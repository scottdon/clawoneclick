import { app } from 'electron';
import path from 'path';
import fs from 'fs-extra';
import { Logger } from '../utils/logger';

export type SubscriptionTier = 'free' | 'pro' | 'enterprise';

export interface LicenseInfo {
  tier: SubscriptionTier;
  expiresAt: Date | null;
  startedAt: Date;
  features: string[];
  trialUsed: boolean;
}

export interface UsageMetrics {
  dailyAPICalls: number;
  tokenUsage: number;
  costThisMonth: number;
  modelSwitches: number;
}

export class LicenseManager {
  private logger: Logger;
  private licensePath: string;
  private license: LicenseInfo;

  constructor() {
    this.logger = Logger.getInstance();
    this.licensePath = path.join(app.getPath('userData'), 'license.json');
    this.license = this.getDefaultLicense();
  }

  private getDefaultLicense(): LicenseInfo {
    return {
      tier: 'free',
      expiresAt: null,
      startedAt: new Date(),
      features: this.getFeaturesForTier('free'),
      trialUsed: false
    };
  }

  private getFeaturesForTier(tier: SubscriptionTier): string[] {
    const allFeatures = {
      free: [
        'basic-chat',
        'llama-3.2-3b',
        'local-processing'
      ],
      pro: [
        'basic-chat',
        'llama-3.2-3b',
        'local-processing',
        'cost-optimizer',
        'skill-marketplace',
        'auto-updates',
        'priority-support',
        'usage-analytics',
        'multi-agent-tools'
      ],
      enterprise: [
        'basic-chat',
        'llama-3.2-3b',
        'local-processing',
        'cost-optimizer',
        'skill-marketplace',
        'auto-updates',
        'priority-support',
        'usage-analytics',
        'multi-agent-tools',
        'team-management',
        'custom-integrations',
        'dedicated-support',
        'sla-guarantee'
      ]
    };
    return allFeatures[tier];
  }

  public async load(): Promise<void> {
    try {
      if (await fs.pathExists(this.licensePath)) {
        const data = await fs.readJson(this.licensePath);
        // Parse date strings back to Date objects
        if (data.expiresAt) {
          data.expiresAt = new Date(data.expiresAt);
        }
        data.startedAt = new Date(data.startedAt);
        this.license = data;
        this.logger.info('License loaded:', this.license.tier);
      } else {
        this.logger.info('No license file, using free tier');
      }
    } catch (error) {
      this.logger.error('Failed to load license:', error);
      this.license = this.getDefaultLicense();
    }
  }

  public async save(): Promise<void> {
    try {
      await fs.ensureDir(path.dirname(this.licensePath));
      await fs.writeJson(this.licensePath, this.license, { spaces: 2 });
      this.logger.info('License saved');
    } catch (error) {
      this.logger.error('Failed to save license:', error);
    }
  }

  public getLicense(): LicenseInfo {
    return { ...this.license };
  }

  public getTier(): SubscriptionTier {
    return this.license.tier;
  }

  public hasFeature(feature: string): boolean {
    return this.license.features.includes(feature);
  }

  public isTrialAvailable(): boolean {
    return !this.license.trialUsed && this.license.tier === 'free';
  }

  public async startTrial(): Promise<boolean> {
    if (!this.isTrialAvailable()) {
      return false;
    }

    this.license.tier = 'pro';
    this.license.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    this.license.trialUsed = true;
    this.license.features = this.getFeaturesForTier('pro');
    
    await this.save();
    this.logger.info('Pro trial started, expires:', this.license.expiresAt);
    return true;
  }

  public async activatePro(licenseKey: string): Promise<boolean> {
    // In production, this would validate against a license server
    // For now, accept any key that starts with "PRO-"
    if (!licenseKey.startsWith('PRO-') || licenseKey.length < 10) {
      this.logger.warn('Invalid license key');
      return false;
    }

    this.license.tier = 'pro';
    this.license.expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year
    this.license.features = this.getFeaturesForTier('pro');
    
    await this.save();
    this.logger.info('Pro license activated');
    return true;
  }

  public async activateEnterprise(licenseKey: string): Promise<boolean> {
    if (!licenseKey.startsWith('ENT-') || licenseKey.length < 10) {
      this.logger.warn('Invalid enterprise license key');
      return false;
    }

    this.license.tier = 'enterprise';
    this.license.expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    this.license.features = this.getFeaturesForTier('enterprise');
    
    await this.save();
    this.logger.info('Enterprise license activated');
    return true;
  }

  public async checkAndDowngrade(): Promise<void> {
    if (this.license.tier === 'free') return;
    
    if (this.license.expiresAt && new Date() > this.license.expiresAt) {
      this.logger.info('License expired, downgrading to free');
      this.license.tier = 'free';
      this.license.expiresAt = null;
      this.license.features = this.getFeaturesForTier('free');
      await this.save();
    }
  }

  public getTrialDaysRemaining(): number {
    if (this.license.tier !== 'pro' || !this.license.expiresAt) {
      return 0;
    }
    const remaining = this.license.expiresAt.getTime() - Date.now();
    return Math.max(0, Math.ceil(remaining / (1000 * 60 * 60 * 24)));
  }

  public getUsageMetrics(): UsageMetrics {
    // In production, these would be tracked and stored
    return {
      dailyAPICalls: 0,
      tokenUsage: 0,
      costThisMonth: 0,
      modelSwitches: 0
    };
  }
}
