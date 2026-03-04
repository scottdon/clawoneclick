import React, { useState, useEffect } from 'react';
import ProgressTracker from './ProgressTracker';
import ComponentChecklist from './ComponentChecklist';
import LogModal from './LogModal';
import ChatInterface from './ChatInterface';
import SettingsPanel from './SettingsPanel';
import HelpSystem from './HelpSystem';
import './styles.css';

type Stage = 'welcome' | 'requirements' | 'install-options' | 'installing' | 'complete' | 'error';

interface LogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
  component: string;
  message: string;
  details?: string;
}

interface ComponentStatus {
  name: string;
  status: 'pending' | 'downloading' | 'installing' | 'configuring' | 'complete' | 'error';
  progress?: number;
  details?: string;
}

const App: React.FC = () => {
  const [stage, setStage] = useState<Stage>('welcome');
  const [showLogModal, setShowLogModal] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [settings] = useState<Record<string, any>>({});
  const [logs, setLogs] = useState<LogEntry[]>([
    { id: '1', timestamp: '14:15:32', level: 'INFO', component: 'System', message: 'Checking system requirements...' },
    { id: '2', timestamp: '14:15:33', level: 'SUCCESS', component: 'System', message: '8GB RAM available' },
    { id: '3', timestamp: '14:15:34', level: 'INFO', component: 'Ollama', message: 'Downloading Ollama installer...' },
  ]);
  
  const [components, setComponents] = useState<ComponentStatus[]>([
    { name: 'Ollama', status: 'complete', details: '85.2 MB downloaded' },
    { name: 'Llama 3.2 3B Model', status: 'downloading', progress: 65, details: '1.2 GB / 1.8 GB' },
    { name: 'OpenClaw', status: 'pending' },
    { name: 'Configuration', status: 'pending' },
  ]);

  const [overallProgress, setOverallProgress] = useState(45);
  const [currentStep, setCurrentStep] = useState('Downloading Llama 3.2 3B model');
  const [stepProgress, setStepProgress] = useState(65);
  const [downloadSpeed, setDownloadSpeed] = useState('15.2 MB');
  const [timeRemaining, setTimeRemaining] = useState('~2 minutes');
  const [downloadedSize, setDownloadedSize] = useState('1.2 GB');
  const [totalSize, setTotalSize] = useState('1.8 GB');

  // Simulate installation progress (for demo)
  useEffect(() => {
    if (stage === 'installing') {
      const interval = setInterval(() => {
        setStepProgress(prev => {
          const newProgress = prev >= 100 ? 100 : prev + 1;
          
          if (newProgress === 100) {
            // Move to next component
            setComponents(prev => {
              const updated = [...prev];
              const downloadingIndex = updated.findIndex(c => c.status === 'downloading');
              if (downloadingIndex >= 0) {
                updated[downloadingIndex] = { ...updated[downloadingIndex], status: 'complete' };
                
                // Start next component
                const nextIndex = downloadingIndex + 1;
                if (nextIndex < updated.length) {
                  updated[nextIndex] = { ...updated[nextIndex], status: 'downloading', progress: 0 };
                  setCurrentStep(`Downloading ${updated[nextIndex].name}`);
                } else {
                  // All components done
                  setStage('complete');
                  addLog('SUCCESS', 'System', 'Installation complete!');
                }
              }
              return updated;
            });
            
            setOverallProgress(prev => Math.min(100, prev + 25));
            return 0;
          }
          
          // Update overall progress
          if (newProgress % 10 === 0) {
            setOverallProgress(prev => Math.min(100, prev + 2.5));
          }
          
          return newProgress;
        });
        
        // Add demo logs
        if (Math.random() > 0.7) {
          const levels: ('INFO' | 'WARN' | 'SUCCESS')[] = ['INFO', 'INFO', 'INFO', 'SUCCESS', 'WARN'];
          const components = ['Ollama', 'Llama', 'OpenClaw', 'System', 'Network'];
          const messages = [
            'Download chunk completed',
            'Verifying file integrity',
            'Extracting archive',
            'Component installed successfully',
            'Network speed fluctuating',
          ];
          
          const level = levels[Math.floor(Math.random() * levels.length)];
          const component = components[Math.floor(Math.random() * components.length)];
          const message = messages[Math.floor(Math.random() * messages.length)];
          
          addLog(level, component, message);
        }
      }, 500);
      
      return () => clearInterval(interval);
    }
  }, [stage]);

  const addLog = (level: LogEntry['level'], component: string, message: string, details?: string) => {
    const now = new Date();
    const timestamp = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
    
    setLogs(prev => [...prev, {
      id: Date.now().toString(),
      timestamp,
      level,
      component,
      message,
      details,
    }]);
  };

  const startInstallation = () => {
    setStage('installing');
    addLog('INFO', 'System', 'Starting installation...');
    
    // Reset components for fresh install
    setComponents([
      { name: 'Ollama', status: 'downloading', progress: 0 },
      { name: 'Llama 3.2 3B Model', status: 'pending' },
      { name: 'OpenClaw', status: 'pending' },
      { name: 'Configuration', status: 'pending' },
    ]);
    
    setOverallProgress(0);
    setStepProgress(0);
    setCurrentStep('Downloading Ollama');
    setDownloadSpeed('15.2 MB');
    setTimeRemaining('~30 seconds');
    setDownloadedSize('0 MB');
    setTotalSize('85.2 MB');
  };

  const clearLogs = () => {
    setLogs([]);
    addLog('INFO', 'System', 'Logs cleared');
  };

  const renderWelcome = () => (
    <div className="welcome">
      <h1>Welcome to ClawOneClick</h1>
      <p>The one-click installer for OpenClaw AI assistant</p>
      
      <div className="features">
        <div className="feature">
          <span className="icon">🚀</span>
          <h3>One-Click Install</h3>
          <p>Get OpenClaw running in minutes, not hours</p>
        </div>
        <div className="feature">
          <span className="icon">🔒</span>
          <h3>Local & Private</h3>
          <p>Your data stays on your machine</p>
        </div>
        <div className="feature">
          <span className="icon">💰</span>
          <h3>Free to Start</h3>
          <p>No API keys required</p>
        </div>
      </div>
      
      <button className="primary-btn" onClick={() => setStage('requirements')}>
        Get Started
      </button>
    </div>
  );

  const renderRequirements = () => (
    <div className="requirements">
      <h2>System Requirements</h2>
      
      <div className="req-list">
        <div className="req-item pass">
          <span className="icon">✓</span>
          <span>System requirements met</span>
        </div>
        
        {/* Warnings Section */}
        <div className="req-warnings" style={{ display: 'none' }}>
          <div className="req-item warning">
            <span className="icon">⚠</span>
            <span>Low memory detected (4GB). AI responses may be slower. 8GB+ recommended.</span>
          </div>
        </div>
        
        <div className="req-details">
          <h4>Your System:</h4>
          <ul>
            <li>Operating System: Windows 11</li>
            <li>RAM: 8 GB available</li>
            <li>Disk Space: 50 GB available</li>
            <li>Internet: Connected</li>
          </ul>
        </div>
        
        <div className="req-minimums">
          <h4>Minimum Requirements:</h4>
          <ul>
            <li>Operating System: Windows 10+, macOS 11+, or Linux</li>
            <li>RAM: 4 GB (8 GB recommended)</li>
            <li>Disk Space: 10 GB free</li>
            <li>Internet: Required for download</li>
          </ul>
        </div>
      </div>
      
      <div className="buttons">
        <button className="secondary-btn" onClick={() => setStage('welcome')}>
          Back
        </button>
        <button className="primary-btn" onClick={() => setStage('install-options')}>
          Continue
        </button>
      </div>
    </div>
  );

  const renderInstallOptions = () => (
    <div className="install-options">
      <h2>Installation Options</h2>
      
      <div className="form-group">
        <label>Installation Directory</label>
        <div className="dir-input">
          <input 
            type="text" 
            value="C:\Program Files\ClawOneClick"
            readOnly
            placeholder="Select installation directory..."
          />
          <button>Browse</button>
        </div>
      </div>
      
      <div className="form-group">
        <label>Components to Install</label>
        <div className="checkbox-group">
          <label>
            <input type="checkbox" checked readOnly />
            Ollama (AI runtime)
          </label>
          <label>
            <input type="checkbox" checked readOnly />
            Llama 3.2 3B Model
          </label>
          <label>
            <input type="checkbox" checked readOnly />
            OpenClaw
          </label>
        </div>
      </div>
      
      <div className="buttons">
        <button className="secondary-btn" onClick={() => setStage('requirements')}>
          Back
        </button>
        <button className="primary-btn" onClick={startInstallation}>
          Install Now
        </button>
      </div>
    </div>
  );

  const renderInstalling = () => (
    <div className="installing">
      <div className="installer-header">
        <h2>Installing ClawOneClick</h2>
        <div className="header-actions">
          <button className="log-button" onClick={() => setShowLogModal(true)}>
            📝 View Log
          </button>
          <button className="pause-button">
            ⏸️ Pause
          </button>
        </div>
      </div>
      
      <ProgressTracker
        overallProgress={overallProgress}
        currentStep={currentStep}
        stepProgress={stepProgress}
        timeRemaining={timeRemaining}
        downloadSpeed={downloadSpeed}
        downloadedSize={downloadedSize}
        totalSize={totalSize}
      />
      
      <ComponentChecklist components={components} />
      
      <div className="installer-footer">
        <button className="secondary-btn">
          Cancel Installation
        </button>
        <button className="help-button">
          Get Help
        </button>
      </div>
    </div>
  );

  const renderComplete = () => (
    <div className="complete">
      <div className="success-icon">✓</div>
      <h2>Installation Complete!</h2>
      <p>ClawOneClick has been successfully installed.</p>
      
      <div className="next-steps">
        <h3>What&apos;s Next?</h3>
        <ul>
          <li>Launch ClawOneClick from your Start Menu</li>
          <li>Start chatting with your AI assistant</li>
          <li>Try saying &quot;Hello!&quot; to get started</li>
        </ul>
      </div>
      
      <div className="button-group">
        <button className="primary-btn" onClick={() => setShowChat(true)}>
          💬 Start Chatting
        </button>
        <button className="secondary-btn" onClick={() => {
          if (window.api) {
            window.api.closeWindow();
          }
        }}>
          Launch ClawOneClick
        </button>
      </div>
    </div>
  );

  const renderError = () => (
    <div className="error">
      <div className="error-icon">✗</div>
      <h2>Installation Failed</h2>
      <p>Network error: Could not download Ollama installer</p>
      
      <div className="error-actions">
        <button className="primary-btn" onClick={() => {
          setStage('installing');
          startInstallation();
        }}>
          Try Again
        </button>
        <button className="secondary-btn" onClick={() => setShowLogModal(true)}>
          View Log
        </button>
      </div>
    </div>
  );

  return (
    <div className="app">
      <div className="header">
        <h1 className="logo">ClawOneClick</h1>
        <div className="header-controls">
          <button 
            className="header-settings-btn" 
            onClick={() => setShowSettings(true)}
            title="Settings"
          >
            ⚙️
          </button>
          <button 
            className="header-help-btn" 
            onClick={() => setShowHelp(true)}
            title="Help"
          >
            ❓
          </button>
        </div>
      </div>
      
      <div className="content">
        {stage === 'welcome' && renderWelcome()}
        {stage === 'requirements' && renderRequirements()}
        {stage === 'install-options' && renderInstallOptions()}
        {stage === 'installing' && renderInstalling()}
        {stage === 'complete' && renderComplete()}
        {stage === 'error' && renderError()}
      </div>
      
      <LogModal
        isOpen={showLogModal}
        onClose={() => setShowLogModal(false)}
        logs={logs}
        onClearLogs={clearLogs}
      />
      
      <ChatInterface
        isOpen={showChat}
        onClose={() => setShowChat(false)}
      />
      
      <SettingsPanel
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        initialSettings={settings}
      />
      
      <HelpSystem
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
      />
    </div>
  );
};

export default App;