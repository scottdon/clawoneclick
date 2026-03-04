import React, { useState, useEffect } from 'react';
import { Settings } from '../utils/settings';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  initialSettings?: Partial<Settings>;
  onSave?: (settings: Partial<Settings>) => Promise<void>;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ 
  isOpen, 
  onClose, 
  initialSettings = {}, 
  onSave 
}) => {
  const [settings, setSettings] = useState<Partial<Settings>>(initialSettings);
  const [isLoading, setIsLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => {
    setSettings(initialSettings);
  }, [initialSettings]);

  if (!isOpen) return null;

  const handleChange = (key: keyof Settings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    if (!onSave) return;
    
    setIsLoading(true);
    setSaveStatus('saving');
    
    try {
      await onSave(settings);
      setSaveStatus('saved');
      
      // Reset status after 2 seconds
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (error) {
      console.error('Failed to save settings:', error);
      setSaveStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setSettings(initialSettings);
  };

  return (
    <div className="settings-overlay">
      <div className="settings-container">
        <div className="settings-header">
          <div className="settings-title">
            <span className="settings-icon">⚙️</span>
            <span>Settings</span>
          </div>
          <button className="settings-close" onClick={onClose}>×</button>
        </div>
        
        <div className="settings-content">
          <div className="settings-section">
            <h3>Installation</h3>
            <div className="setting-item">
              <label>
                <input
                  type="checkbox"
                  checked={settings.createDesktopShortcut ?? true}
                  onChange={(e) => handleChange('createDesktopShortcut', e.target.checked)}
                />
                <span>Create desktop shortcut</span>
              </label>
              <div className="setting-description">
                Adds a shortcut to your desktop for quick access
              </div>
            </div>
            
            <div className="setting-item">
              <label>
                <input
                  type="checkbox"
                  checked={settings.createStartMenuShortcut ?? true}
                  onChange={(e) => handleChange('createStartMenuShortcut', e.target.checked)}
                />
                <span>Create start menu shortcut</span>
              </label>
              <div className="setting-description">
                Adds ClawOneClick to your start menu/Applications folder
              </div>
            </div>
            
            <div className="setting-item">
              <label>
                <input
                  type="checkbox"
                  checked={settings.autoStart ?? false}
                  onChange={(e) => handleChange('autoStart', e.target.checked)}
                />
                <span>Start automatically with system</span>
              </label>
              <div className="setting-description">
                Launch ClawOneClick automatically when you log in
              </div>
            </div>
          </div>
          
          <div className="settings-section">
            <h3>Appearance</h3>
            <div className="setting-item">
              <label>Theme</label>
              <select
                value={settings.theme ?? 'system'}
                onChange={(e) => handleChange('theme', e.target.value as any)}
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">System Default</option>
              </select>
            </div>
            
            <div className="setting-item">
              <label>Language</label>
              <select
                value={settings.language ?? 'en-US'}
                onChange={(e) => handleChange('language', e.target.value)}
              >
                <option value="en-US">English (US)</option>
                <option value="en-GB">English (UK)</option>
                <option value="es-ES">Spanish</option>
                <option value="fr-FR">French</option>
                <option value="de-DE">German</option>
                <option value="ja-JP">Japanese</option>
              </select>
            </div>
          </div>
          
          <div className="settings-section">
            <h3>AI Settings</h3>
            <div className="setting-item">
              <label>Default Model</label>
              <select
                value={settings.defaultModel ?? 'llama3.2:3b'}
                onChange={(e) => handleChange('defaultModel', e.target.value)}
              >
                <option value="llama3.2:3b">Llama 3.2 3B (Default)</option>
                <option value="llama3.1:8b">Llama 3.1 8B (Requires 16GB RAM)</option>
                <option value="mistral">Mistral 7B</option>
                <option value="qwen:7b">Qwen 7B</option>
              </select>
            </div>
          </div>
        </div>
        
        <div className="settings-footer">
          <div className="settings-status">
            {saveStatus === 'saving' && <span className="status-saving">Saving...</span>}
            {saveStatus === 'saved' && <span className="status-saved">✓ Settings saved</span>}
            {saveStatus === 'error' && <span className="status-error">✗ Failed to save</span>}
          </div>
          
          <div className="settings-actions">
            <button 
              className="secondary-btn"
              onClick={handleReset}
              disabled={isLoading}
            >
              Reset
            </button>
            <button 
              className="primary-btn"
              onClick={handleSave}
              disabled={isLoading}
            >
              {isLoading ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
