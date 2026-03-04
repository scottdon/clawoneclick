import React, { useState, useEffect, useRef } from 'react';

interface LogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
  component: string;
  message: string;
  details?: string;
}

interface LogModalProps {
  isOpen: boolean;
  onClose: () => void;
  logs: LogEntry[];
  onClearLogs?: () => void;
}

const LogModal: React.FC<LogModalProps> = ({ isOpen, onClose, logs, onClearLogs }) => {
  const [filter, setFilter] = useState<'ALL' | 'ERROR' | 'WARN' | 'INFO' | 'SUCCESS'>('ALL');
  const [search, setSearch] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const logContainerRef = useRef<HTMLDivElement>(null);

  // Filter logs based on selected filter and search
  const filteredLogs = logs.filter(log => {
    if (filter !== 'ALL' && log.level !== filter) return false;
    if (search && !log.message.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (autoScroll && logContainerRef.current && isOpen) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, autoScroll, isOpen]);

  const getLevelColor = (level: LogEntry['level']) => {
    switch (level) {
      case 'ERROR': return '#ef4444';
      case 'WARN': return '#f59e0b';
      case 'SUCCESS': return '#22c55e';
      case 'INFO': 
      default: return '#3b82f6';
    }
  };

  const copyLogsToClipboard = () => {
    const logText = filteredLogs.map(log => 
      `[${log.timestamp}] ${log.level} ${log.component}: ${log.message}`
    ).join('\n');
    
    navigator.clipboard.writeText(logText).then(() => {
      alert('Logs copied to clipboard!');
    });
  };

  const saveLogsToFile = () => {
    const logText = filteredLogs.map(log => 
      `[${log.timestamp}] ${log.level} ${log.component}: ${log.message}`
    ).join('\n');
    
    const blob = new Blob([logText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clawoneclick-install-${new Date().toISOString().split('T')[0]}.log`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="log-modal-overlay" onClick={onClose}>
      <div className="log-modal" onClick={e => e.stopPropagation()}>
        <div className="log-modal-header">
          <h2>📋 Installation Log</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>
        
        <div className="log-controls">
          <div className="filter-buttons">
            {(['ALL', 'ERROR', 'WARN', 'INFO', 'SUCCESS'] as const).map(level => (
              <button
                key={level}
                className={`filter-button ${filter === level ? 'active' : ''}`}
                onClick={() => setFilter(level)}
                style={filter === level ? { backgroundColor: getLevelColor(level === 'ALL' ? 'INFO' : level) } : {}}
              >
                {level}
              </button>
            ))}
          </div>
          
          <div className="search-box">
            <input
              type="text"
              placeholder="Search logs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-input"
            />
          </div>
          
          <div className="auto-scroll">
            <label>
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
              />
              Auto-scroll
            </label>
          </div>
        </div>
        
        <div className="log-container" ref={logContainerRef}>
          {filteredLogs.length === 0 ? (
            <div className="no-logs">No logs match your filter.</div>
          ) : (
            filteredLogs.map(log => (
              <div key={log.id} className="log-entry">
                <div className="log-timestamp">[{log.timestamp}]</div>
                <div 
                  className="log-level" 
                  style={{ color: getLevelColor(log.level) }}
                >
                  {log.level}
                </div>
                <div className="log-component">{log.component}:</div>
                <div className="log-message">{log.message}</div>
                {log.details && (
                  <div className="log-details">
                    <details>
                      <summary>Details</summary>
                      <pre>{log.details}</pre>
                    </details>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
        
        <div className="log-footer">
          <div className="log-count">
            Showing {filteredLogs.length} of {logs.length} logs
          </div>
          <div className="log-actions">
            <button className="action-button" onClick={copyLogsToClipboard}>
              📋 Copy Log
            </button>
            <button className="action-button" onClick={saveLogsToFile}>
              💾 Save As...
            </button>
            {onClearLogs && (
              <button className="action-button clear" onClick={onClearLogs}>
                🗑️ Clear
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogModal;