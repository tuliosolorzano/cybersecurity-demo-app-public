import { useMemo } from 'react';
import { Card } from '@/components';
import './Loader.scss';

interface LoaderProps {
  loaded: number;
  total?: number;
  message?: string;
  subMessage?: string;
  showProgress?: boolean;
  compact?: boolean;
}

export default function Loader({ 
  loaded, 
  total, 
  message = 'Loading vulnerabilities...',
  subMessage,
  showProgress = true,
  compact = false
}: LoaderProps) {
  const progress = useMemo(() => {
    if (!total || total === 0) return 0;
    return Math.min(100, Math.round((loaded / total) * 100));
  }, [loaded, total]);

  const displayMessage = useMemo(() => {
    if (total && total > 0) {
      return `${message} (${loaded.toLocaleString()} / ${total.toLocaleString()})`;
    }
    return `${message} (${loaded.toLocaleString()} loaded)`;
  }, [message, loaded, total]);

  return (
    <div className={`loader-container ${compact ? 'loader-container-compact' : ''}`}>
      <Card className="loader-card">
        <div className="loader-content">
          <div className="loader-spinner">
            <div className="spinner-ring"></div>
            <div className="spinner-ring"></div>
            <div className="spinner-ring"></div>
            <div className="spinner-ring"></div>
          </div>
          
          <div className="loader-text">
            <h2 className="loader-title">{displayMessage}</h2>
            {subMessage && (
              <p className="loader-subtitle">{subMessage}</p>
            )}
          </div>

          {showProgress && (
            <div className="loader-progress">
              <div className="progress-bar-container">
                <div 
                  className="progress-bar-fill"
                  style={{ width: `${progress}%` }}
                >
                  <div className="progress-bar-shine"></div>
                </div>
              </div>
              <div className="progress-text">
                {total ? `${progress}%` : 'Loading...'}
              </div>
            </div>
          )}

          {!total && loaded > 0 && (
            <div className="loader-status">
              <div className="status-indicator">
                <span className="status-dot"></span>
                <span>Streaming data...</span>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

