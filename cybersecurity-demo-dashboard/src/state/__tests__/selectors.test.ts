/**
 * Tests for filter selectors using reselect
 * 
 * These tests verify the memoized selectors that filter vulnerabilities
 * based on filters and loaded shards.
 */

import {
  selectFilteredVulnerabilities,
  selectTotalMatches,
  selectPaginatedRows,
  selectSeverityCounts,
  selectStatusCounts,
  selectRiskFactorCounts,
  selectKaiStatusCounts,
} from '../selectors';
import type { Vulnerability } from '@/types/vulnerability';
import type { FilterState } from '../store';

// Mock vulnerabilities for testing
const createMockVulnerability = (overrides: Partial<Vulnerability> = {}): Vulnerability => ({
  id: 'VULN-001',
  title: 'Test Vulnerability',
  severity: 'high',
  status: 'open',
  kaiStatus: 'valid',
  riskFactor: 'RCE',
  ...overrides,
});

describe('Filter Selectors', () => {
  const mockVulnerabilities: Vulnerability[] = [
    createMockVulnerability({ id: 'VULN-001', severity: 'critical', kaiStatus: 'valid', riskFactor: 'RCE' }),
    createMockVulnerability({ id: 'VULN-002', severity: 'high', kaiStatus: 'invalid-norisk', riskFactor: 'XSS' }),
    createMockVulnerability({ id: 'VULN-003', severity: 'medium', kaiStatus: 'ai-invalid-norisk', riskFactor: 'SQLi' }),
    createMockVulnerability({ id: 'VULN-004', severity: 'low', kaiStatus: 'valid', riskFactor: 'RCE' }),
    createMockVulnerability({ id: 'VULN-005', severity: 'critical', kaiStatus: 'valid', riskFactor: 'XSS' }),
  ];

  const createMockFilters = (overrides: Partial<FilterState> = {}): FilterState => ({
    search: '',
    severity: [],
    status: [],
    riskFactor: [],
    kaiStatus: [],
    filterMode: 'all',
    ...overrides,
  });

  // Helper to create a Map from vulnerabilities array for testing
  const createMockLoadedShards = (vulnerabilities: Vulnerability[]): Map<number, Vulnerability[]> => {
    const shards = new Map<number, Vulnerability[]>();
    shards.set(0, vulnerabilities);
    return shards;
  };

  describe('selectFilteredVulnerabilities', () => {
    it('should return all vulnerabilities when no filters are applied', () => {
      const filters = createMockFilters();
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      expect(result).toHaveLength(5);
    });

    it('should filter by severity', () => {
      const filters = createMockFilters({ severity: ['critical'] });
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      expect(result).toHaveLength(2);
      expect(result.every(v => v.severity === 'critical')).toBe(true);
    });

    it('should filter by multiple severities', () => {
      const filters = createMockFilters({ severity: ['critical', 'high'] });
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      expect(result).toHaveLength(2);
      expect(result.every(v => ['critical', 'high'].includes(v.severity))).toBe(true);
    });

    it('should filter by kaiStatus', () => {
      const filters = createMockFilters({ kaiStatus: ['valid'] });
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      expect(result).toHaveLength(3);
      expect(result.every(v => v.kaiStatus === 'valid')).toBe(true);
    });

    it('should filter by riskFactor', () => {
      const filters = createMockFilters({ riskFactor: ['RCE'] });
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      expect(result).toHaveLength(2);
      expect(result.every(v => v.riskFactor === 'RCE')).toBe(true);
    });

    it('should filter by search term in title', () => {
      const filters = createMockFilters({ search: 'VULN-001' });
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('VULN-001');
    });

    it('should filter by search term in description', () => {
      const vulnerabilitiesWithDescription = [
        createMockVulnerability({ id: 'VULN-001', description: 'Remote code execution vulnerability' }),
        createMockVulnerability({ id: 'VULN-002', description: 'SQL injection vulnerability' }),
      ];
      const filters = createMockFilters({ search: 'remote code' });
      const loadedShards = createMockLoadedShards(vulnerabilitiesWithDescription);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('VULN-001');
    });

    it('should filter by status', () => {
      const vulnerabilitiesWithStatus = [
        createMockVulnerability({ id: 'VULN-001', status: 'open' }),
        createMockVulnerability({ id: 'VULN-002', status: 'closed' }),
        createMockVulnerability({ id: 'VULN-003', status: 'open' }),
      ];
      const filters = createMockFilters({ status: ['open'] });
      const loadedShards = createMockLoadedShards(vulnerabilitiesWithStatus);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      expect(result).toHaveLength(2);
      expect(result.every(v => v.status === 'open')).toBe(true);
    });

    it('should apply filterMode "analysis" (exclude invalid-norisk)', () => {
      const filters = createMockFilters({ filterMode: 'analysis' });
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      // Should exclude VULN-002 (invalid-norisk) but include others
      expect(result).toHaveLength(4);
      expect(result.every(v => v.kaiStatus !== 'invalid-norisk')).toBe(true);
    });

    it('should apply filterMode "ai-analysis" (exclude ai-invalid-norisk and invalid-norisk)', () => {
      const filters = createMockFilters({ filterMode: 'ai-analysis' });
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      // Should exclude VULN-002 (invalid-norisk) and VULN-003 (ai-invalid-norisk)
      expect(result).toHaveLength(3);
      expect(result.every(v => 
        v.kaiStatus !== 'invalid-norisk' && v.kaiStatus !== 'ai-invalid-norisk'
      )).toBe(true);
    });

    it('should apply multiple filters together', () => {
      const filters = createMockFilters({
        severity: ['critical'],
        kaiStatus: ['valid'],
        riskFactor: ['RCE'],
      });
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('VULN-001');
    });

    it('should return empty array when no matches', () => {
      const filters = createMockFilters({ severity: ['info'] });
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      expect(result).toHaveLength(0);
    });

    it('should handle empty vulnerabilities array', () => {
      const filters = createMockFilters();
      const emptyShards = new Map<number, Vulnerability[]>();
      emptyShards.set(0, []);
      const result = selectFilteredVulnerabilities(emptyShards, filters);
      expect(result).toHaveLength(0);
    });

    it('should handle case-insensitive search', () => {
      const filters = createMockFilters({ search: 'vuln-001' });
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectFilteredVulnerabilities(loadedShards, filters);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('VULN-001');
    });
  });

  describe('selectTotalMatches', () => {
    it('should return the count of filtered vulnerabilities', () => {
      const filters = createMockFilters({ severity: ['critical'] });
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectTotalMatches(loadedShards, filters);
      expect(result).toBe(2);
    });

    it('should return 0 for empty filtered array', () => {
      const emptyShards = new Map<number, Vulnerability[]>();
      emptyShards.set(0, []);
      const filters = createMockFilters();
      const result = selectTotalMatches(emptyShards, filters);
      expect(result).toBe(0);
    });
  });

  describe('selectPaginatedRows', () => {
    it('should return the first page of results', () => {
      const filters = createMockFilters();
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectPaginatedRows(loadedShards, filters, 0, 2);
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('VULN-001');
      expect(result[1].id).toBe('VULN-002');
    });

    it('should return the second page of results', () => {
      const filters = createMockFilters();
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectPaginatedRows(loadedShards, filters, 1, 2);
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('VULN-003');
      expect(result[1].id).toBe('VULN-004');
    });

    it('should return remaining items on last page', () => {
      const filters = createMockFilters();
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectPaginatedRows(loadedShards, filters, 2, 2);
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('VULN-005');
    });

    it('should return empty array for out-of-bounds page', () => {
      const filters = createMockFilters();
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectPaginatedRows(loadedShards, filters, 10, 2);
      expect(result).toHaveLength(0);
    });
  });

  describe('selectSeverityCounts', () => {
    it('should count vulnerabilities by severity', () => {
      const filters = createMockFilters();
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectSeverityCounts(loadedShards, filters);
      expect(result).toEqual({
        critical: 2,
        high: 1,
        medium: 1,
        low: 1,
      });
    });

    it('should return empty object for empty array', () => {
      const emptyShards = new Map<number, Vulnerability[]>();
      emptyShards.set(0, []);
      const filters = createMockFilters();
      const result = selectSeverityCounts(emptyShards, filters);
      expect(result).toEqual({});
    });
  });

  describe('selectStatusCounts', () => {
    it('should count vulnerabilities by status', () => {
      const vulnerabilitiesWithStatus = [
        createMockVulnerability({ id: 'VULN-001', status: 'open' }),
        createMockVulnerability({ id: 'VULN-002', status: 'closed' }),
        createMockVulnerability({ id: 'VULN-003', status: 'open' }),
      ];
      const filters = createMockFilters();
      const loadedShards = createMockLoadedShards(vulnerabilitiesWithStatus);
      const result = selectStatusCounts(loadedShards, filters);
      expect(result).toEqual({
        open: 2,
        closed: 1,
      });
    });
  });

  describe('selectRiskFactorCounts', () => {
    it('should count vulnerabilities by riskFactor', () => {
      const filters = createMockFilters();
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectRiskFactorCounts(loadedShards, filters);
      expect(result).toEqual({
        RCE: 2,
        XSS: 2,
        SQLi: 1,
      });
    });

    it('should handle vulnerabilities without riskFactor', () => {
      const vulnerabilitiesWithoutRisk = [
        createMockVulnerability({ id: 'VULN-001', riskFactor: 'RCE' }),
        createMockVulnerability({ id: 'VULN-002', riskFactor: undefined }),
      ];
      const filters = createMockFilters();
      const loadedShards = createMockLoadedShards(vulnerabilitiesWithoutRisk);
      const result = selectRiskFactorCounts(loadedShards, filters);
      expect(result).toEqual({
        RCE: 1,
      });
    });
  });

  describe('selectKaiStatusCounts', () => {
    it('should count vulnerabilities by kaiStatus', () => {
      const filters = createMockFilters();
      const loadedShards = createMockLoadedShards(mockVulnerabilities);
      const result = selectKaiStatusCounts(loadedShards, filters);
      expect(result).toEqual({
        valid: 3,
        'invalid-norisk': 1,
        'ai-invalid-norisk': 1,
      });
    });

    it('should handle vulnerabilities without kaiStatus', () => {
      const vulnerabilitiesWithoutKai = [
        createMockVulnerability({ id: 'VULN-001', kaiStatus: 'valid' }),
        createMockVulnerability({ id: 'VULN-002', kaiStatus: undefined }),
      ];
      const filters = createMockFilters();
      const loadedShards = createMockLoadedShards(vulnerabilitiesWithoutKai);
      const result = selectKaiStatusCounts(loadedShards, filters);
      expect(result).toEqual({
        valid: 1,
      });
    });
  });
});

