import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('api', {
  // Installation methods
  startInstallation: (options: any) => ipcRenderer.invoke('install:start', options),
  checkRequirements: () => ipcRenderer.invoke('install:check-requirements'),
  getInstallProgress: () => ipcRenderer.invoke('install:get-progress'),
  cancelInstallation: () => ipcRenderer.invoke('install:cancel'),

  // System dialogs
  selectDirectory: () => ipcRenderer.invoke('dialog:select-directory'),

  // Window controls
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  maximizeWindow: () => ipcRenderer.send('window:maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),

  // Events
  onProgressUpdate: (callback: (progress: any) => void) => {
    ipcRenderer.on('install:progress-update', (event, progress) => callback(progress));
  },
  onInstallComplete: (callback: (result: any) => void) => {
    ipcRenderer.on('install:complete', (event, result) => callback(result));
  },
  onInstallError: (callback: (error: any) => void) => {
    ipcRenderer.on('install:error', (event, error) => callback(error));
  },

  // Remove listeners
  removeProgressListener: () => {
    ipcRenderer.removeAllListeners('install:progress-update');
  },
  removeCompleteListener: () => {
    ipcRenderer.removeAllListeners('install:complete');
  },
  removeErrorListener: () => {
    ipcRenderer.removeAllListeners('install:error');
  },
});

// Add window control IPC handlers
ipcRenderer.on('window:minimize', () => {
  // This would be handled by the main process
});

ipcRenderer.on('window:maximize', () => {
  // This would be handled by the main process
});

ipcRenderer.on('window:close', () => {
  // This would be handled by the main process
});

// Type declarations for TypeScript
declare global {
  interface Window {
    api: {
      startInstallation: (options: any) => Promise<any>;
      checkRequirements: () => Promise<any>;
      getInstallProgress: () => Promise<any>;
      cancelInstallation: () => Promise<any>;
      selectDirectory: () => Promise<string | null>;
      minimizeWindow: () => void;
      maximizeWindow: () => void;
      closeWindow: () => void;
      onProgressUpdate: (callback: (progress: any) => void) => void;
      onInstallComplete: (callback: (result: any) => void) => void;
      onInstallError: (callback: (error: any) => void) => void;
      removeProgressListener: () => void;
      removeCompleteListener: () => void;
      removeErrorListener: () => void;
    };
  }
}