# 📦 Platform-Specific Build Guide

## 🎯 Three Versions Required

### **1. Windows (.exe)**
**Target:** Windows 10/11 (64-bit)
**Format:** Squirrel installer (.exe)
**Size:** ~50MB + downloads during installation
**Dependencies:** .NET Framework 4.5+

**Build Command:**
```bash
npm run build:windows
# Output: out/make/squirrel.windows/x64/ClawOneClick-Setup.exe
```

**Testing Requirements:**
- [ ] Install on clean Windows 10 VM
- [ ] Install on clean Windows 11 VM  
- [ ] Test admin vs non-admin installation
- [ ] Test upgrade from previous version
- [ ] Test uninstall completely

### **2. macOS (.dmg)**
**Target:** macOS 11+ (Intel & Apple Silicon)
**Format:** Disk image (.dmg)
**Size:** ~50MB + downloads during installation
**Dependencies:** macOS 11+

**Build Command:**
```bash
npm run build:mac
# Output: out/make/zip/darwin/x64/ClawOneClick-darwin-x64.zip
```

**Note:** macOS builds require:
- macOS machine for building
- Apple Developer certificate for signing
- Notarization for Gatekeeper compatibility

**Testing Requirements:**
- [ ] Install on macOS 11+ (Intel)
- [ ] Install on macOS 11+ (Apple Silicon)
- [ ] Test Gatekeeper compatibility
- [ ] Test drag-to-Applications installation

### **3. Linux (.deb / .rpm)**
**Target:** Ubuntu 20.04+, Fedora 34+, Debian 11+
**Format:** Debian package (.deb) / RPM package (.rpm)
**Size:** ~50MB + downloads during installation
**Dependencies:** systemd, tar, curl

**Build Command:**
```bash
npm run build:linux
# Output: out/make/deb/x64/clawoneclick_0.1.0_amd64.deb
```

**Build Dependencies:**
```bash
# Ubuntu/Debian
sudo apt-get install fakeroot dpkg rpm

# Fedora/RHEL
sudo dnf install rpm-build
```

**Testing Requirements:**
- [ ] Install on Ubuntu 20.04+
- [ ] Install on Fedora 34+
- [ ] Install on Debian 11+
- [ ] Test systemd service integration
- [ ] Test CLI commands work

## 🏗️ Build System

### **Single Command for All Platforms:**
```bash
npm run build:all
```

This will:
1. Build the project (TypeScript + Vite)
2. Create Windows installer (.exe)
3. Create macOS disk image (.dmg) 
4. Create Linux packages (.deb, .rpm)
5. Output summary with artifact locations

### **Platform-Specific Builds:**
```bash
# Windows only
npm run build:windows

# macOS only (requires macOS)
npm run build:mac

# Linux only
npm run build:linux
```

## 🔧 Platform-Specific Configuration

### **Windows Specific:**
```javascript
// In forge.config.cjs
makers: [
  {
    name: '@electron-forge/maker-squirrel',
    config: {
      name: 'ClawOneClick',
      setupExe: 'ClawOneClick-Setup.exe',
      setupIcon: './assets/icon.ico',
      loadingGif: './assets/loading.gif',
      certificateFile: './cert.pfx',
      certificatePassword: process.env.WINDOWS_CERT_PASSWORD,
    }
  }
]
```

### **macOS Specific:**
```javascript
makers: [
  {
    name: '@electron-forge/maker-dmg',
    config: {
      name: 'ClawOneClick',
      icon: './assets/icon.icns',
      background: './assets/dmg-background.png',
      format: 'ULFO',
      overwrite: true,
    }
  }
]
```

### **Linux Specific:**
```javascript
makers: [
  {
    name: '@electron-forge/maker-deb',
    config: {
      name: 'clawoneclick',
      productName: 'ClawOneClick',
      description: 'One-click OpenClaw installer',
      maintainer: 'ClawOneClick Team',
      homepage: 'https://clawoneclick.com',
      categories: ['Utility', 'AI'],
      mimeType: ['x-scheme-handler/clawoneclick'],
    }
  }
]
```

## 🧪 Testing Matrix

### **Cross-Platform Testing Checklist:**

| Test | Windows | macOS | Linux |
|------|---------|-------|-------|
| Fresh install | ✅ | ✅ | ✅ |
| Upgrade install | ✅ | ✅ | ✅ |
| Uninstall | ✅ | ✅ | ✅ |
| Network recovery | ✅ | ✅ | ✅ |
| Permission handling | ✅ | ✅ | ✅ |
| Disk space handling | ✅ | ✅ | ✅ |
| Progress tracking | ✅ | ✅ | ✅ |
| Log viewing | ✅ | ✅ | ✅ |
| Error handling | ✅ | ✅ | ✅ |

### **Platform-Specific Tests:**

**Windows:**
- [ ] Install to Program Files (admin)
- [ ] Install to user directory (non-admin)
- [ ] Start menu shortcuts created
- [ ] Desktop shortcut created
- [ ] Registry entries correct
- [ ] Windows Defender compatibility

**macOS:**
- [ ] Gatekeeper notarization
- [ ] Drag to Applications works
- [ ] App stays in Dock
- [ ] Menu bar integration
- [ ] Spotlight indexing

**Linux:**
- [ ] .deb package installs
- [ ] .rpm package installs
- [ ] systemd service works
- [ ] CLI commands available
- [ ] Desktop entry created

## 🚀 Release Process

### **1. Pre-release Testing:**
```bash
# Build all platforms
npm run build:all

# Test each installer
./scripts/test-installer.sh --platform windows --mock
./scripts/test-installer.sh --platform mac --mock  
./scripts/test-installer.sh --platform linux --mock
```

### **2. Beta Release:**
- Windows: Upload .exe to GitHub Releases
- macOS: Upload .dmg (notarized)
- Linux: Upload .deb and .rpm

### **3. Production Release:**
- Windows: Microsoft Store (optional)
- macOS: Mac App Store (optional)
- Linux: Package repositories (PPA, COPR)

## 📊 File Structure After Build

```
out/
├── make/
│   ├── squirrel.windows/
│   │   └── x64/
│   │       ├── ClawOneClick-Setup.exe      # Windows installer
│   │       └── RELEASES                    # Update metadata
│   ├── zip/
│   │   └── darwin/
│   │       └── x64/
│   │           └── ClawOneClick-darwin-x64.zip  # macOS app
│   └── deb/
│       └── x64/
│           ├── clawoneclick_0.1.0_amd64.deb     # Debian package
│           └── clawoneclick_0.1.0_amd64.rpm     # RPM package
└── ClawOneClick-win32-x64/                # Portable Windows app
```

## 🛠️ Troubleshooting

### **Windows Build Issues:**
```bash
# If .NET Framework missing
# Download from: https://dotnet.microsoft.com/download

# If certificate issues
export WINDOWS_CERT_PASSWORD="your_password"
```

### **macOS Build Issues:**
```bash
# If not on macOS
# Use CI/CD (GitHub Actions) or cross-compile with electron-builder

# If notarization fails
# Check Apple Developer account and certificates
```

### **Linux Build Issues:**
```bash
# Missing fakeroot or dpkg
sudo apt-get install fakeroot dpkg rpm

# Permission issues
sudo chmod +x scripts/*.sh
```

## 📈 Next Steps

1. **Set up CI/CD** (GitHub Actions) for automated builds
2. **Create test VMs** for each platform
3. **Implement auto-updates** for each platform
4. **Add code signing** for all platforms
5. **Set up distribution channels** (website, stores, repos)

---

**Last Updated:** 2026-03-04  
**Status:** Ready for cross-platform builds  
**Next:** Run `npm run build:all` to create all three versions