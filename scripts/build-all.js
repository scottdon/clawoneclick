#!/usr/bin/env node

/**
 * Build ClawOneClick for all platforms
 * Usage: node scripts/build-all.js [--platform windows|mac|linux|all]
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PLATFORMS = {
  windows: {
    maker: '@electron-forge/maker-squirrel',
    output: 'out/make/squirrel.windows/x64/ClawOneClick-Setup.exe',
    check: process.platform === 'win32' ? 'where' : 'which',
    deps: ['wine'] // For cross-compilation on Linux
  },
  mac: {
    maker: '@electron-forge/maker-zip',
    output: 'out/make/zip/darwin/x64/ClawOneClick-darwin-x64.zip',
    check: process.platform === 'darwin' ? 'where' : 'which',
    deps: [] // Requires macOS for building
  },
  linux: {
    maker: '@electron-forge/maker-deb',
    output: 'out/make/deb/x64/clawoneclick_0.1.0_amd64.deb',
    check: 'which',
    deps: ['fakeroot', 'dpkg']
  }
};

function checkDependencies(platform) {
  console.log(`🔍 Checking dependencies for ${platform}...`);
  
  const deps = PLATFORMS[platform].deps;
  const checkCmd = PLATFORMS[platform].check;
  
  for (const dep of deps) {
    try {
      execSync(`${checkCmd} ${dep}`, { stdio: 'ignore' });
      console.log(`  ✅ ${dep}`);
    } catch (error) {
      console.log(`  ❌ ${dep} not found`);
      console.log(`     Install with: sudo apt-get install ${dep}`);
      return false;
    }
  }
  
  return true;
}

function buildPlatform(platform) {
  console.log(`\n🚀 Building for ${platform}...`);
  
  if (!checkDependencies(platform)) {
    console.log(`⏭️  Skipping ${platform} due to missing dependencies`);
    return false;
  }
  
  try {
    // Build for specific platform
    console.log(`  Running: npm run make -- --platform=${platform}`);
    
    const output = execSync(`npm run make -- --platform=${platform}`, {
      encoding: 'utf8',
      stdio: 'pipe'
    });
    
    // Check if build succeeded
    if (output.includes('Artifact(s) available at:')) {
      const artifactLine = output.split('\n').find(line => line.includes('Artifact(s) available at:'));
      const artifactPath = artifactLine?.split(':')[1]?.trim();
      
      console.log(`  ✅ Build successful!`);
      console.log(`  📦 Artifact: ${artifactPath || PLATFORMS[platform].output}`);
      
      // Verify artifact exists
      if (artifactPath && fs.existsSync(artifactPath)) {
        const stats = fs.statSync(artifactPath);
        console.log(`  📊 Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
      }
      
      return true;
    } else {
      console.log(`  ❌ Build failed`);
      console.log(output);
      return false;
    }
    
  } catch (error) {
    console.log(`  ❌ Build error: ${error.message}`);
    return false;
  }
}

function buildAll() {
  console.log('🏗️  Building ClawOneClick for all platforms\n');
  
  // First, ensure the project builds
  console.log('🔨 Building project...');
  try {
    execSync('npm run build', { stdio: 'inherit' });
    console.log('✅ Project build successful\n');
  } catch (error) {
    console.log('❌ Project build failed');
    process.exit(1);
  }
  
  // Build for each platform
  const results = {};
  const platforms = process.argv.includes('--platform') 
    ? [process.argv[process.argv.indexOf('--platform') + 1]]
    : Object.keys(PLATFORMS);
  
  for (const platform of platforms) {
    if (!PLATFORMS[platform]) {
      console.log(`⚠️  Unknown platform: ${platform}`);
      continue;
    }
    
    results[platform] = buildPlatform(platform);
  }
  
  // Summary
  console.log('\n📊 Build Summary:');
  console.log('================');
  
  let successCount = 0;
  for (const [platform, success] of Object.entries(results)) {
    const status = success ? '✅' : '❌';
    console.log(`${status} ${platform}: ${success ? 'Success' : 'Failed'}`);
    if (success) successCount++;
  }
  
  console.log(`\n🎯 ${successCount}/${Object.keys(results).length} platforms built successfully`);
  
  if (successCount === Object.keys(results).length) {
    console.log('\n🎉 All platforms built successfully!');
    console.log('\n📦 Installers available in:');
    console.log('   Windows: out/make/squirrel.windows/x64/');
    console.log('   macOS:   out/make/zip/darwin/x64/');
    console.log('   Linux:   out/make/deb/x64/');
  } else {
    console.log('\n⚠️  Some builds failed. Check logs above.');
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  buildAll();
}

module.exports = { buildAll, PLATFORMS };