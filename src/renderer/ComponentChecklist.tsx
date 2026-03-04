import React from 'react';

interface ComponentStatus {
  name: string;
  status: 'pending' | 'downloading' | 'installing' | 'configuring' | 'complete' | 'error';
  progress?: number;
  details?: string;
}

interface ComponentChecklistProps {
  components: ComponentStatus[];
}

const ComponentChecklist: React.FC<ComponentChecklistProps> = ({ components }) => {
  const getStatusIcon = (status: ComponentStatus['status']) => {
    switch (status) {
      case 'complete':
        return '✅';
      case 'downloading':
      case 'installing':
      case 'configuring':
        return '⏳';
      case 'error':
        return '❌';
      case 'pending':
      default:
        return '○';
    }
  };

  const getStatusText = (status: ComponentStatus['status'], progress?: number) => {
    switch (status) {
      case 'complete':
        return 'Complete';
      case 'downloading':
        return progress ? `Downloading (${progress}%)` : 'Downloading';
      case 'installing':
        return 'Installing';
      case 'configuring':
        return 'Configuring';
      case 'error':
        return 'Failed';
      case 'pending':
      default:
        return 'Pending';
    }
  };

  return (
    <div className="component-checklist">
      <h3>Components</h3>
      <div className="components-list">
        {components.map((component, index) => (
          <div key={index} className={`component-item ${component.status}`}>
            <div className="component-header">
              <span className="component-icon">{getStatusIcon(component.status)}</span>
              <span className="component-name">{component.name}</span>
              <span className="component-status">{getStatusText(component.status, component.progress)}</span>
            </div>
            
            {component.details && (
              <div className="component-details">{component.details}</div>
            )}
            
            {component.progress !== undefined && component.status === 'downloading' && (
              <div className="component-progress">
                <div 
                  className="component-progress-fill" 
                  style={{ width: `${component.progress}%` }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default ComponentChecklist;