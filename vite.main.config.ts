import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/main.ts'),
      formats: ['cjs'],
      fileName: () => 'main.js'
    },
    rollupOptions: {
      external: [
        'electron',
        'fs', 'fs-extra',
        'path', 'os',
        'child_process',
        'crypto',
        'http', 'https',
        'stream', 'zlib', 'util',
        'systeminformation',
        'winston',
        'axios',
        'progress',
        'tar',
        'unzipper',
        'winreg',
        'electron-updater',
        'electron-squirrel-startup',
        'fastify',
        'node-llama-cpp',
        'node-fetch'
      ],
    },
    outDir: '.vite/build',
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});