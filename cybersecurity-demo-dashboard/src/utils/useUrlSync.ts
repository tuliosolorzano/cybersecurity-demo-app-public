import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useVulnerabilitiesStore } from '@/state/store';
import type { FilterMode } from '@/types/uiDemo';

/**
 * Hook to sync filter state with URL query parameters
 * 
 * URL format: ?mode=analysis&severity=critical,high&riskFactor=SQL%20Injection&kaiStatus=valid
 * 
 * Benefits:
 * - Shareable links preserve filter state
 * - Browser back/forward buttons work correctly
 * - Deep linking to specific views
 * - Refresh maintains state
 */
export function useUrlSync() {
  const [searchParams] = useSearchParams();
  const { filters, setFilters } = useVulnerabilitiesStore();
  const isInitialMount = useRef(true);
  const isUpdatingFromUrl = useRef(false);

  // Read URL params on mount and when URL changes (browser back/forward)
  useEffect(() => {
    isUpdatingFromUrl.current = true;

    const urlFilters: Partial<typeof filters> = {};

    // Read filterMode
    const mode = searchParams.get('mode');
    if (mode && (mode === 'all' || mode === 'analysis' || mode === 'ai-analysis')) {
      urlFilters.filterMode = mode as FilterMode;
    }

    // Read severity
    const severityParam = searchParams.get('severity');
    if (severityParam) {
      urlFilters.severity = severityParam.split(',').filter(Boolean);
    }

    // Read riskFactor
    const riskFactorParam = searchParams.get('riskFactor');
    if (riskFactorParam) {
      urlFilters.riskFactor = riskFactorParam.split(',').filter(Boolean);
    }

    // Read kaiStatus
    const kaiStatusParam = searchParams.get('kaiStatus');
    if (kaiStatusParam) {
      urlFilters.kaiStatus = kaiStatusParam.split(',').filter(Boolean);
    }

    // Read search (optional)
    const searchParam = searchParams.get('search');
    if (searchParam) {
      urlFilters.search = searchParam;
    }

    // Apply URL filters to store if any exist
    if (Object.keys(urlFilters).length > 0) {
      setFilters(urlFilters);
    }

    // Reset flag after a short delay
    setTimeout(() => {
      isUpdatingFromUrl.current = false;
    }, 100);
  }, [searchParams.toString(), setFilters]); // Run when URL params change

  // Update URL when filters change (but not when updating from URL)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    
    if (isUpdatingFromUrl.current) return;

    // Debounce URL updates to avoid excessive history operations
    const timeoutId = setTimeout(() => {
      const params = new URLSearchParams();

      // Add filterMode (only if not 'all')
      if (filters.filterMode && filters.filterMode !== 'all') {
        params.set('mode', filters.filterMode);
      }

      // Add severity (only if not empty)
      if (filters.severity.length > 0) {
        params.set('severity', filters.severity.join(','));
      }

      // Add riskFactor (only if not empty)
      if (filters.riskFactor.length > 0) {
        params.set('riskFactor', filters.riskFactor.join(','));
      }

      // Add kaiStatus (only if not empty)
      if (filters.kaiStatus.length > 0) {
        params.set('kaiStatus', filters.kaiStatus.join(','));
      }

      // Add search (only if not empty)
      if (filters.search) {
        params.set('search', filters.search);
      }

      // Update URL without causing a navigation
      const newUrl = params.toString() ? `?${params.toString()}` : window.location.pathname;
      const currentUrl = window.location.pathname + window.location.search;
      if (newUrl !== currentUrl) {
        window.history.replaceState({}, '', newUrl);
      }
    }, 300); // Debounce by 300ms

    return () => clearTimeout(timeoutId);
  }, [
    filters.filterMode,
    filters.search,
    filters.severity.join(','),
    filters.riskFactor.join(','),
    filters.kaiStatus.join(','),
  ]);
}

