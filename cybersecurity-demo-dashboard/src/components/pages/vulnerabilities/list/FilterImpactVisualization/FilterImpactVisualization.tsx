import { useMemo } from 'react';
import { Card } from '@/components';
import type { Vulnerability } from '@/types/vulnerability';
import { useVulnerabilitiesStore } from '@/state/store';
import './FilterImpactVisualization.scss';

interface FilterImpactVisualizationProps {
  allVulnerabilities: Vulnerability[];
  filteredVulnerabilities: Vulnerability[];
}

export default function FilterImpactVisualization({ 
  allVulnerabilities, 
  filteredVulnerabilities 
}: FilterImpactVisualizationProps) {
  const { filters } = useVulnerabilitiesStore();
  
  const impactStats = useMemo(() => {
    // Early return if no data
    if (allVulnerabilities.length === 0) {
      return {
        total: 0,
        filtered: 0,
        excluded: 0,
        percentage: 0,
        excludedPercentage: 0,
        allSeverityCounts: {},
        filteredSeverityCounts: {},
        allKaiStatusCounts: {},
        filteredKaiStatusCounts: {},
      };
    }

    const total = allVulnerabilities.length;
    const filtered = filteredVulnerabilities.length;
    const excluded = total - filtered;
    const percentage = total > 0 ? (filtered / total) * 100 : 0;
    const excludedPercentage = total > 0 ? (excluded / total) * 100 : 0;
    
    // Get severity breakdown - use simple counting instead of selectors for better performance
    const allSeverityCounts: Record<string, number> = {};
    const filteredSeverityCounts: Record<string, number> = {};
    
    for (const v of allVulnerabilities) {
      if (v.severity) {
        allSeverityCounts[v.severity] = (allSeverityCounts[v.severity] || 0) + 1;
      }
    }
    
    for (const v of filteredVulnerabilities) {
      if (v.severity) {
        filteredSeverityCounts[v.severity] = (filteredSeverityCounts[v.severity] || 0) + 1;
      }
    }
    
    // Get kaiStatus breakdown - use simple counting
    const allKaiStatusCounts: Record<string, number> = {};
    const filteredKaiStatusCounts: Record<string, number> = {};
    
    for (const v of allVulnerabilities) {
      if (v.kaiStatus) {
        allKaiStatusCounts[v.kaiStatus] = (allKaiStatusCounts[v.kaiStatus] || 0) + 1;
      }
    }
    
    for (const v of filteredVulnerabilities) {
      if (v.kaiStatus) {
        filteredKaiStatusCounts[v.kaiStatus] = (filteredKaiStatusCounts[v.kaiStatus] || 0) + 1;
      }
    }
    
    return {
      total,
      filtered,
      excluded,
      percentage: Math.round(percentage * 10) / 10,
      excludedPercentage: Math.round(excludedPercentage * 10) / 10,
      allSeverityCounts,
      filteredSeverityCounts,
      allKaiStatusCounts,
      filteredKaiStatusCounts,
    };
  }, [allVulnerabilities, filteredVulnerabilities]); // Recompute when arrays change

  const activeFilters = useMemo(() => {
    const active: string[] = [];
    if (filters.search) active.push(`Search: "${filters.search}"`);
    if (filters.severity.length > 0) active.push(`Severity: ${filters.severity.join(', ')}`);
    if (filters.status.length > 0) active.push(`Status: ${filters.status.join(', ')}`);
    if (filters.riskFactor.length > 0) active.push(`Risk Factor: ${filters.riskFactor.join(', ')}`);
    if (filters.kaiStatus.length > 0) active.push(`Kai Status: ${filters.kaiStatus.join(', ')}`);
    if (filters.filterMode !== 'all') {
      const modeLabel = filters.filterMode === 'analysis' ? 'Analysis' : 'AI Analysis';
      active.push(`Mode: ${modeLabel}`);
    }
    return active;
  }, [filters]);

  const SEVERITY_COLORS = {
    critical: '#d32f2f',
    high: '#f57c00',
    medium: '#fbc02d',
    low: '#388e3c',
    info: '#1976d2',
  };

  const severityOrder = ['critical', 'high', 'medium', 'low', 'info'];

  return (
    <Card className="filter-impact-card">
      <div className="filter-impact-header">
        <h3>Filter Impact</h3>
        <div className="filter-impact-badge">
          {impactStats.filtered.toLocaleString()} / {impactStats.total.toLocaleString()}
        </div>
      </div>
      
      {activeFilters.length > 0 && (
        <div className="filter-impact-active-filters">
          <div className="filter-impact-label text-on-dark">Active Filters:</div>
          <div className="filter-impact-tags">
            {activeFilters.map((filter, index) => (
              <span key={index} className="filter-impact-tag">
                {filter}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="filter-impact-visualization">
        {/* Progress bar showing impact */}
        <div className="filter-impact-progress">
          <div className="filter-impact-progress-bar">
            <div 
              className="filter-impact-progress-filled"
              style={{ width: `${impactStats.percentage}%` }}
            />
          </div>
          <div className="filter-impact-progress-labels">
            <span>{impactStats.percentage}% shown</span>
            <span>{impactStats.excludedPercentage}% filtered</span>
          </div>
        </div>

        {/* Severity breakdown comparison */}
        <div className="filter-impact-severity">
          <div className="filter-impact-label">Severity Breakdown:</div>
          <div className="filter-impact-comparison">
            {severityOrder.map(severity => {
              const allCount = impactStats.allSeverityCounts[severity] || 0;
              const filteredCount = impactStats.filteredSeverityCounts[severity] || 0;
              const percentage = allCount > 0 ? (filteredCount / allCount) * 100 : 0;
              
              return (
                <div key={severity} className="filter-impact-severity-item">
                  <div className="filter-impact-severity-header">
                    <span 
                      className={`filter-impact-severity-badge ${severity}`}
                      style={{ backgroundColor: SEVERITY_COLORS[severity as keyof typeof SEVERITY_COLORS] || '#666' }}
                    >
                      {severity.toUpperCase()}
                    </span>
                    <span className="filter-impact-severity-counts">
                      {filteredCount} / {allCount}
                    </span>
                  </div>
                  <div className="filter-impact-severity-bar">
                    <div 
                      className={`filter-impact-severity-filled ${severity}`}
                      style={{ 
                        width: `${percentage}%`,
                        backgroundColor: SEVERITY_COLORS[severity as keyof typeof SEVERITY_COLORS] || '#666'
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* KaiStatus breakdown */}
        <div className="filter-impact-kaistatus">
          <div className="filter-impact-label">Kai Status Breakdown:</div>
          <div className="filter-impact-comparison">
            {Object.entries(impactStats.allKaiStatusCounts).map(([status, allCount]) => {
              const filteredCount = impactStats.filteredKaiStatusCounts[status] || 0;
              const percentage = allCount > 0 ? (filteredCount / allCount) * 100 : 0;
              
              return (
                <div key={status} className="filter-impact-kaistatus-item">
                  <div className="filter-impact-kaistatus-header">
                    <span className="filter-impact-kaistatus-name">{status}</span>
                    <span className="filter-impact-kaistatus-counts">
                      {filteredCount} / {allCount}
                    </span>
                  </div>
                  <div className="filter-impact-kaistatus-bar">
                    <div 
                      className="filter-impact-kaistatus-filled"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}

