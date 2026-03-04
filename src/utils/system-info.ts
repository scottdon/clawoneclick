import * as si from 'systeminformation';

export interface SystemInfo {
  platform: string;
  arch: string;
  memory: number;
  diskSpace: number;
}

export async function getSystemInfo(): Promise<SystemInfo> {
  const [osInfo, mem, disk] = await Promise.all([
    si.osInfo(),
    si.mem(),
    si.fsSize()
  ]);

  // Get total disk space from the root filesystem
  const rootDisk = disk.find(d => d.mount === '/' || d.mount === 'C:') || disk[0];

  return {
    platform: osInfo.platform,
    arch: osInfo.arch,
    memory: mem.total,
    diskSpace: rootDisk ? rootDisk.size : 0
  };
}

export async function checkSystemRequirements(): Promise<{
  meetsRequirements: boolean;
  warnings: string[];
  issues: string[];
  details: SystemInfo;
}> {
  const info = await getSystemInfo();
  const issues: string[] = [];
  const warnings: string[] = [];

  // Minimum requirements (simplified - no Ollama needed)
  const minMemory = 8 * 1024 * 1024 * 1024; // 8GB (required for GGUF model)
  const minDiskSpace = 8 * 1024 * 1024 * 1024; // 8GB (actual install ~4GB with model)

  // Check memory
  if (info.memory < minMemory) {
    const availableGB = Math.round(info.memory / (1024 * 1024 * 1024));
    issues.push(`Insufficient memory: ${availableGB}GB available, 8GB required`);
  }

  // Check disk space (actual install is ~4GB total with model)
  if (info.diskSpace < minDiskSpace) {
    const availableGB = Math.round(info.diskSpace / (1024 * 1024 * 1024));
    issues.push(`Insufficient disk space: ${availableGB}GB available, 8GB required`);
  }

  // Platform check
  const supportedPlatforms = ['win32', 'darwin', 'linux'];
  if (!supportedPlatforms.includes(info.platform)) {
    issues.push(`Unsupported platform: ${info.platform}. Supported: Windows, macOS, Linux`);
  }

  return {
    meetsRequirements: issues.length === 0,
    warnings,
    issues,
    details: info
  };
}
