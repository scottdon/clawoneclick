import React from 'react';

interface ProgressTrackerProps {
  overallProgress: number;
  currentStep: string;
  stepProgress: number;
  timeRemaining?: string;
  downloadSpeed?: string;
  downloadedSize?: string;
  totalSize?: string;
}

const ProgressTracker: React.FC<ProgressTrackerProps> = ({
  overallProgress,
  currentStep,
  stepProgress,
  timeRemaining,
  downloadSpeed,
  downloadedSize,
  totalSize,
}) => {
  return (
    <div className="progress-tracker">
      <div className="progress-header">
        <h3>Installation Progress</h3>
        <div className="progress-percentage">{Math.round(overallProgress)}%</div>
      </div>
      
      {/* Overall Progress Bar */}
      <div className="progress-section">
        <div className="progress-label">Overall Progress</div>
        <div className="progress-bar">
          <div 
            className="progress-fill overall" 
            style={{ width: `${overallProgress}%` }}
          />
        </div>
      </div>
      
      {/* Current Step Progress */}
      <div className="progress-section">
        <div className="progress-label">{currentStep}</div>
        <div className="progress-bar">
          <div 
            className="progress-fill step" 
            style={{ width: `${stepProgress}%` }}
          />
        </div>
        
        {/* Download Stats */}
        {(downloadedSize || totalSize || downloadSpeed || timeRemaining) && (
          <div className="progress-stats">
            {downloadedSize && totalSize && (
              <span className="stat">
                📦 {downloadedSize} / {totalSize}
              </span>
            )}
            {downloadSpeed && (
              <span className="stat">
                ⚡ {downloadSpeed}/s
              </span>
            )}
            {timeRemaining && (
              <span className="stat">
                ⏱️ {timeRemaining}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProgressTracker;