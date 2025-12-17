import { useState, useRef, useEffect } from 'react';
import {Button, Card } from '@/components';
import { useVulnerabilitiesStore } from '@/state/store';
import { useFieldsIndex } from '@/data/hooks';
import SearchSuggestions from './SearchSuggestions';

export default function Filters() {
  const { filters, setSearch, toggleSeverity, toggleStatus, toggleRiskFactor, toggleKaiStatus, clearFilters, getLoadedVulnerabilities } = useVulnerabilitiesStore();
  const { data: fieldsIndex } = useFieldsIndex();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const vulnerabilities = getLoadedVulnerabilities();

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    if (showSuggestions) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showSuggestions]);

  const severities = ['critical', 'high', 'medium', 'low', 'info'];
  // Use statuses from fields index if available, otherwise use default list
  // Note: The actual data has many unique status values (e.g., "affected", "fixed in X.X.X")
  // so we use a default list for UI consistency
  const statuses = fieldsIndex?.statuses && fieldsIndex.statuses.length > 0 
    ? fieldsIndex.statuses.slice(0, 20) // Limit to first 20 to avoid UI clutter
    : ['open', 'in-progress', 'resolved', 'closed'];
  const riskFactors = fieldsIndex?.riskFactors || [];
  const kaiStatuses = fieldsIndex?.kaiStatuses || [];

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setShowSuggestions(value.length >= 2);
  };

  const handleSuggestionSelect = (value: string) => {
    setSearch(value);
    setShowSuggestions(false);
    searchInputRef.current?.focus();
  };

  return (
    <Card className="filters-card">
      <div className="filter-input-container" ref={containerRef}>
        <input
          ref={searchInputRef}
          type="search"
          placeholder="Search vulnerabilities by title, ID, or CVE..."
          value={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
          onFocus={() => {
            if (filters.search.length >= 2) {
              setShowSuggestions(true);
            }
          }}
          role="combobox"
          aria-label="Search vulnerabilities"
          aria-autocomplete="list"
          aria-expanded={showSuggestions}
          aria-haspopup="listbox"
          aria-controls="search-suggestions"
          className='filter-input'
        />
        {showSuggestions && filters.search.length >= 2 && (
          <SearchSuggestions
            searchValue={filters.search}
            vulnerabilities={vulnerabilities}
            onSelect={handleSuggestionSelect}
            onClose={() => setShowSuggestions(false)}
          />
        )}
      </div>

      <div className='filters-container'>
        <div className='filter-severity'>
          <div className='filters-title'>Severity</div>
          <div className='filters-buttons'>
            {severities.map((severity) => (
              <Button
                key={severity}
                onClick={() => toggleSeverity(severity)}
                className={`${filters.severity.includes(severity) ? 'primary' : 'secondary'} small`}
              >
                {severity}
              </Button>
            ))}
          </div>
        </div>

        <div className='filter-status'>
          <div className='filters-title'>Status</div>
          <div className='filters-buttons'>
            {statuses.map((status) => (
              <Button
                key={status}
                onClick={() => toggleStatus(status)}
                className={`${filters.status.includes(status) ? 'primary' : 'secondary'} small`}
              >
                {status}
              </Button>
            ))}
          </div>
        </div>

        {riskFactors.length > 0 && (
          <div className='filter-risk-factor'>
            <div className='filters-title'>Risk Factor</div>
            <div className='filters-buttons'>
              {riskFactors.slice(0, 10).map((riskFactor) => (
                <Button
                  key={riskFactor}
                  onClick={() => toggleRiskFactor(riskFactor)}
                  className={`${filters.riskFactor.includes(riskFactor) ? 'primary' : 'secondary'} small`}
                >
                  {riskFactor}
                </Button>
              ))}
            </div>
          </div>
        )}

        {kaiStatuses.length > 0 && (
          <div className='filter-kai-status'>
            <div className='filters-title'>Kai Status</div>
            <div className='filters-buttons'>
              {kaiStatuses.map((kaiStatus) => (
                <Button
                  key={kaiStatus}
                  onClick={() => toggleKaiStatus(kaiStatus)}
                  className={`${filters.kaiStatus.includes(kaiStatus) ? 'primary' : 'secondary'} small`}
                >
                  {kaiStatus}
                </Button>
              ))}
            </div>
          </div>
        )}
        
        <div className="filters-clear">
          <div className='filters-buttons last'>
            <Button
              onClick={clearFilters}
              className='danger small'
            >
              Clear Filters
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}


