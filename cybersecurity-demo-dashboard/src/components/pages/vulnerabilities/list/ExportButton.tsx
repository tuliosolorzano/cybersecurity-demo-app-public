import { useState } from 'react';
import type { UIFinding } from '@/types/uiDemo';
import type { Vulnerability } from '@/types/vulnerability';
import { downloadAsJSON, downloadAsNDJSON, downloadAsCSV } from '@/utils/export';
import {Button } from '@/components';

interface ExportButtonProps {
  data: (UIFinding | Vulnerability)[];
  label?: string;
}

export const ExportButton = ({ data, label = 'Export' }: ExportButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleExport = (format: 'json' | 'ndjson' | 'csv') => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const filename = `vulnerabilities-${timestamp}`;

    switch (format) {
      case 'json':
        downloadAsJSON(data, `${filename}.json`);
        break;
      case 'ndjson':
        downloadAsNDJSON(data, `${filename}.ndjson`);
        break;
      case 'csv':
        downloadAsCSV(data, `${filename}.csv`);
        break;
    }

    setIsOpen(false);
  };

  return (
    <div className="export-controls">
      <div className="export-dropdown">
        <Button 
          className="primary export-button"
          onClick={() => setIsOpen(!isOpen)}
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          {label} ({data.length.toLocaleString()})
        </Button>
        
        {isOpen && (
          <div className="export-menu">
            <Button  onClick={() => handleExport('json')}>
              Export as JSON
            </Button>
            <Button  onClick={() => handleExport('ndjson')}>
              Export as NDJSON
            </Button>
            <Button  onClick={() => handleExport('csv')}>
              Export as CSV
            </Button>
          </div>
        )}
      </div>
      
      {isOpen && (
        <div 
          style={{ 
            position: 'fixed', 
            inset: 0, 
            zIndex: 999 
          }}
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};

export default ExportButton;

