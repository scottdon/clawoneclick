# 🤖 ClawOneClick Bot Setup Guide

## 🎯 Purpose
This guide helps AI assistants (like me) understand how to set up, develop, and test ClawOneClick. Keep this file updated as the project evolves.

## 📁 Project Structure
```
clawoneclick-project/
├── package.json              # Dependencies and scripts
├── forge.config.cjs          # Electron Forge config
├── tsconfig.json             # TypeScript config
├── vite.*.config.ts          # Vite build configs
├── src/
│   ├── main.ts              # Electron main process
│   ├── preload.ts           # IPC bridge
│   ├── installer/           # Core installer logic
│   ├── renderer/            # React UI
│   └── utils/               # Utilities
└── docs/                    # Documentation
```

## 🚀 Quick Start Commands

### **Development:**
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Or start directly
npm run start

# Build for production
npm run build

# Package installers
npm run package
```

### **Testing:**
```bash
# Run TypeScript compiler
npx tsc

# Check for TypeScript errors
npx tsc --noEmit

# Test installer components
node test-installer.js
```

## 🔧 Development Workflow

### **1. Adding New Features:**
1. Update `FEATURE-BACKLOG.md` with new feature
2. Create TypeScript files in appropriate folders
3. Update `DEVELOPMENT-PLAN.md` if timeline changes
4. Test with `npm run start`
5. Document changes in relevant files

### **2. Model Routing Strategy:**
- **Simple tasks:** DeepSeek Chat (current model)
- **Complex logic:** Kimi K2.5 (spawn sub-agent)
- **Critical coding:** Claude Sonnet
- **Research:** Gemini Pro/Flash

### **3. Code Standards:**
- TypeScript with strict mode (when possible)
- React functional components with hooks
- Event-driven architecture for installer
- Comprehensive error handling
- Logging via Winston logger

## 🧩 Key Components

### **Installer Engine (`src/installer/engine.ts`):**
```typescript
// Core installation flow
1. Check system requirements
2. Download Ollama (platform-specific)
3. Download Llama 3.2 3B model
4. Download OpenClaw
5. Configure everything
6. Create desktop shortcuts
```

### **Download Manager (`src/installer/download-manager.ts`):**
- Handles HTTP downloads with progress tracking
- Platform-specific Ollama installer selection
- Resume capability for interrupted downloads
- File verification

### **UI Components (`src/renderer/`):**
- Dark-themed installer wizard
- 4-step process: Welcome → Requirements → Options → Installing
- Progress bar with component tracking
- Error handling with user-friendly messages

## 🔌 Integration Points

### **Ollama Integration:**
```typescript
// Real download URLs (as of 2026-03-04)
Windows: https://ollama.com/download/OllamaSetup.exe
macOS: https://ollama.com/download/Ollama-darwin.zip (Universal binary)
Linux x64: https://ollama.com/download/ollama-linux-amd64
Linux ARM64: https://ollama.com/download/ollama-linux-arm64

// Platform detection handled automatically
// Supports: Windows 10+, macOS 11+, Ubuntu 20.04+, Debian, Fedora
// Requires: 64-bit processor (x64 or ARM64)
```

### **OpenClaw Integration:**
```typescript
// Primary source
https://github.com/openclaw/openclaw/releases/latest/download/openclaw.tar.gz

// Fallback sources (tried in order)
1. GitHub releases (primary)
2. openclaw.io/downloads (fallback)

// Extraction: tar.gz with strip=1 (removes top-level directory)
// Creates: config/, data/, skills/, logs/ directories
```

### **Llama 3.2 3B Model:**
```bash
# Downloaded via Ollama CLI
ollama pull llama3.2:3b

# Progress tracking via JSON stream parsing
# Shows: percentage, MB downloaded, download speed
# Verification: API call to /api/tags endpoint
```

### **File Extraction:**
```typescript
// Supported formats
.tar.gz  -> tar.extract()
.zip     -> unzipper
.tgz     -> tar.extract()

// Error handling
- ARCHIVE_NOT_FOUND: Source file missing
- EXTRACTION_FAILED: Corrupt or invalid archive
- UNSUPPORTED_ARCHIVE: Unknown file extension
```

### **Error Codes:**
```typescript
// Platform errors
PLATFORM_UNSUPPORTED: OS or architecture not supported

// Download errors
HTTP_404: File not found on server
HTTP_503/502/504: Server temporarily unavailable
DOWNLOAD_FAILED_ALL_SOURCES: All mirrors failed
CANCELLED: User cancelled download
WRITE_ERROR: Disk write permission/space issue

// Extraction errors
EXTRACTION_FAILED: Archive corruption or disk issue
ARCHIVE_NOT_FOUND: Extraction source missing

// Service errors
EADDRINUSE: Port already in use
PERMISSION_DENIED: File access restricted
```

## 🐛 Common Issues & Solutions

### **TypeScript Errors:**
```bash
# If getting type definition errors
npm install --save-dev @types/node @types/react @types/react-dom

# Or temporarily disable strict mode in tsconfig.json
"strict": false
```

### **Electron Forge Issues:**
```bash
# If plugin configuration errors
rm -rf node_modules package-lock.json
npm install
```

### **Build Failures:**
```bash
# Clear build artifacts
rm -rf dist
npm run build
```

## 📊 Testing Checklist

### **Before Each Commit:**
- [ ] TypeScript compiles without errors
- [ ] Electron app starts (`npm run start`)
- [ ] UI renders correctly
- [ ] Installer logic works (mock mode)
- [ ] Error handling tested

### **Cross-Platform Testing:**
- [ ] Windows installer logic
- [ ] macOS installer logic
- [ ] Linux installer logic
- [ ] Platform detection works

## 🔄 Update Process

### **When Adding New Dependencies:**
1. Update `package.json`
2. Run `npm install`
3. Update this guide if needed
4. Test that everything still works

### **When Changing Architecture:**
1. Update `TECHNICAL-SPEC.md`
2. Update this guide
3. Update all affected components
4. Run comprehensive tests

## 🤖 Bot-Specific Notes

### **For AI Assistants (Like Me):**
- Always check this file first when working on ClawOneClick
- Use model routing: simple = DeepSeek, complex = Kimi
- Follow the 6-week timeline strictly
- Keep documentation updated as you go
- Test each component before moving on

### **Memory Integration:**
- Update `MEMORY.md` with significant decisions
- Log errors to daily memory files
- Reference this guide in memory entries
- Keep track of what works/what doesn't

## 🎯 Success Metrics

### **Development Phase:**
- Week 1-2: Working installer MVP ✅
- Week 3-4: Pro features implemented
- Week 5-6: Launch ready

### **Technical Metrics:**
- Installation success rate: >95%
- Time to first chat: <5 minutes
- Cross-platform compatibility: Windows/Mac/Linux

## 📞 Support & Troubleshooting

### **If Stuck:**
1. Check TypeScript errors with `npx tsc`
2. Check Electron logs in terminal
3. Verify dependencies with `npm list`
4. Consult `TECHNICAL-SPEC.md` for architecture
5. Update this guide with solution

### **Common Fixes:**
- Clear node_modules: `rm -rf node_modules && npm install`
- Clear TypeScript cache: `npx tsc --build --clean`
- Update Electron Forge: `npm update @electron-forge/cli`

---

**Last Updated:** 2026-03-04  
**Maintainer:** AI Development Team  
**Status:** Active Development (Week 1-2)  
**Next Review:** After each major development phase