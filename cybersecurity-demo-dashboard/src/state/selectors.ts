import { createSelector } from 'reselect';
import type { Vulnerability } from '@/types/vulnerability';
import type { FilterState } from './store';
import { FILTER_MODES } from '@/types/uiDemo';

// Input selectors
const selectFilters = (filters: FilterState) => filters;
const selectLoadedShards = (loadedShards: Map<number, Vulnerability[]>) => loadedShards;

// Helper to extract vulnerabilities from loaded shards
const selectAllVulnerabilitiesFromShards = createSelector(
  [selectLoadedShards],
  (loadedShards) => {
    if (!loadedShards || !(loadedShards instanceof Map)) {
      return [];
    }
    const all: Vulnerability[] = [];
    for (const shard of loadedShards.values()) {
      if (Array.isArray(shard)) {
        all.push(...shard);
      }
    }
    return all;
  }
);

// Memoized selectors using reselect
// Takes (filters, loadedShards) and returns filtered vulnerabilities
export const selectFilteredVulnerabilities = createSelector(
  [selectAllVulnerabilitiesFromShards, selectFilters],
  (vulnerabilities, filters) => {
    if (vulnerabilities.length === 0) return [];

    // Apply filter mode first
    const modeConfig = FILTER_MODES[filters.filterMode] || FILTER_MODES.all;
    const excludeKaiStatusSet = new Set(modeConfig.excludeKaiStatus || []);
    
    // Build filter sets for efficient lookup
    const severitySet = filters.severity.length > 0 ? new Set(filters.severity) : null;
    const statusSet = filters.status.length > 0 ? new Set(filters.status) : null;
    const riskFactorSet = filters.riskFactor.length > 0 ? new Set(filters.riskFactor) : null;
    const kaiStatusSet = filters.kaiStatus.length > 0 ? new Set(filters.kaiStatus) : null;
    const searchLower = filters.search ? filters.search.toLowerCase() : null;

    // Single pass filtering for performance
    return vulnerabilities.filter((v) => {
      if (!v) return false;

      // Filter mode check
      if (excludeKaiStatusSet.size > 0 && v.kaiStatus && excludeKaiStatusSet.has(v.kaiStatus)) {
        return false;
      }

      // Search filter
      if (searchLower) {
        const matchesSearch = 
          v.title?.toLowerCase().includes(searchLower) ||
          v.id?.toLowerCase().includes(searchLower) ||
          v.description?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Severity filter
      if (severitySet && v.severity && !severitySet.has(v.severity)) {
        return false;
      }

      // Status filter
      if (statusSet && v.status && !statusSet.has(v.status)) {
        return false;
      }

      // Risk factor filter
      if (riskFactorSet && (!v.riskFactor || !riskFactorSet.has(v.riskFactor))) {
        return false;
      }

      // Kai status filter
      if (kaiStatusSet && (!v.kaiStatus || !kaiStatusSet.has(v.kaiStatus))) {
        return false;
      }

      return true;
    });
  }
);

// Selector for total matches count
export const selectTotalMatches = createSelector(
  [selectFilteredVulnerabilities],
  (vulnerabilities) => vulnerabilities.length
);

// Selector for paginated rows
export const selectPaginatedRows = createSelector(
  [selectFilteredVulnerabilities, (_: any, page: number) => page, (_: any, __: any, pageSize: number) => pageSize],
  (vulnerabilities, page, pageSize) => {
    const start = page * pageSize;
    const end = start + pageSize;
    return vulnerabilities.slice(start, end);
  }
);

// Derived counts for charts
export const selectSeverityCounts = createSelector(
  [selectFilteredVulnerabilities],
  (vulnerabilities) => {
    const counts: Record<string, number> = {};
    for (const v of vulnerabilities) {
      if (v.severity) {
        counts[v.severity] = (counts[v.severity] || 0) + 1;
      }
    }
    return counts;
  }
);

export const selectStatusCounts = createSelector(
  [selectFilteredVulnerabilities],
  (vulnerabilities) => {
    const counts: Record<string, number> = {};
    for (const v of vulnerabilities) {
      if (v.status) {
        counts[v.status] = (counts[v.status] || 0) + 1;
      }
    }
    return counts;
  }
);

export const selectRiskFactorCounts = createSelector(
  [selectFilteredVulnerabilities],
  (vulnerabilities) => {
    const counts: Record<string, number> = {};
    for (const v of vulnerabilities) {
      if (v.riskFactor) {
        counts[v.riskFactor] = (counts[v.riskFactor] || 0) + 1;
      }
    }
    return counts;
  }
);

export const selectKaiStatusCounts = createSelector(
  [selectFilteredVulnerabilities],
  (vulnerabilities) => {
    const counts: Record<string, number> = {};
    for (const v of vulnerabilities) {
      if (v.kaiStatus) {
        counts[v.kaiStatus] = (counts[v.kaiStatus] || 0) + 1;
      }
    }
    return counts;
  }
);

