import { create } from 'zustand';
import type { Vulnerability } from '@/types/vulnerability';
import type { FilterMode } from '@/types/uiDemo';

export interface FilterState {
  search: string;
  severity: string[];
  status: string[];
  riskFactor: string[];
  kaiStatus: string[];
  filterMode: FilterMode;
}

interface VulnerabilitiesState {
  vulnerabilities: Vulnerability[];
  loadedShards: Map<number, Vulnerability[]>; // Track loaded shards separately
  totalItemsCount: number; // Track total items to avoid Map reference issues
  filters: FilterState;
  setVulnerabilities: (vulnerabilities: Vulnerability[]) => void;
  addShard: (shardIndex: number, data: Vulnerability[], append?: boolean) => void;
  getLoadedVulnerabilities: () => Vulnerability[];
  setSearch: (search: string) => void;
  toggleSeverity: (severity: string) => void;
  setSeverityActive: (severity: string) => void;
  toggleStatus: (status: string) => void;
  toggleRiskFactor: (riskFactor: string) => void;
  toggleKaiStatus: (kaiStatus: string) => void;
  setFilterMode: (mode: FilterMode) => void;
  setFilters: (filters: Partial<FilterState>) => void;
  clearFilters: () => void;
}

const initialFilters: FilterState = {
  search: '',
  severity: [],
  status: [],
  riskFactor: [],
  kaiStatus: [],
  filterMode: 'all',
};

export const useVulnerabilitiesStore = create<VulnerabilitiesState>((set, get) => ({
  vulnerabilities: [],
  loadedShards: new Map<number, Vulnerability[]>(),
  totalItemsCount: 0, // Track total items across all shards
  filters: initialFilters,
  
  setVulnerabilities: (vulnerabilities) => 
    set({ vulnerabilities }),
  
  addShard: (shardIndex, data, append: boolean = false) =>
    set((state) => {
      const newShards = new Map(state.loadedShards);
      
      if (append && newShards.has(shardIndex)) {
        // Append to existing shard data
        const existing = newShards.get(shardIndex) || [];
        newShards.set(shardIndex, [...existing, ...data]);
      } else {
        // Replace or add new shard data
        newShards.set(shardIndex, data);
      }
      
      // Calculate total items count to track changes
      let totalItems = 0;
      for (const shard of newShards.values()) {
        totalItems += shard.length;
      }
      
      // Clear vulnerabilities array to force recomputation
      // This ensures getLoadedVulnerabilities() will recompute with updated shards
      return {
        loadedShards: newShards,
        totalItemsCount: totalItems,
        vulnerabilities: [], // Clear to force recomputation
      };
    }),
  
  getLoadedVulnerabilities: () => {
    const state = get();
    // Always compute from shards to avoid stale data
    // Don't cache in state to avoid infinite loops from set() calls
    const allVulnerabilities = Array.from(state.loadedShards.values()).flat();
    return allVulnerabilities;
  },
  
  setSearch: (search) => 
    set((state) => ({
      filters: { ...state.filters, search },
    })),
  
  toggleSeverity: (severity) =>
    set((state) => ({
      filters: {
        ...state.filters,
        severity: state.filters.severity.includes(severity)
          ? state.filters.severity.filter((s) => s !== severity)
          : [...state.filters.severity, severity],
      },
    })),
  
  setSeverityActive: (severity: string) =>
    set((state) => ({
      filters: {
        ...state.filters,
        severity: state.filters.severity.includes(severity)
          ? state.filters.severity
          : [...state.filters.severity, severity],
      },
    })),
  
  toggleStatus: (status) =>
    set((state) => ({
      filters: {
        ...state.filters,
        status: state.filters.status.includes(status)
          ? state.filters.status.filter((s) => s !== status)
          : [...state.filters.status, status],
      },
    })),
  
  toggleRiskFactor: (riskFactor) =>
    set((state) => ({
      filters: {
        ...state.filters,
        riskFactor: state.filters.riskFactor.includes(riskFactor)
          ? state.filters.riskFactor.filter((f) => f !== riskFactor)
          : [...state.filters.riskFactor, riskFactor],
      },
    })),
  
  toggleKaiStatus: (kaiStatus) =>
    set((state) => ({
      filters: {
        ...state.filters,
        kaiStatus: state.filters.kaiStatus.includes(kaiStatus)
          ? state.filters.kaiStatus.filter((s) => s !== kaiStatus)
          : [...state.filters.kaiStatus, kaiStatus],
      },
    })),
  
  setFilterMode: (mode) =>
    set((state) => ({
      filters: { ...state.filters, filterMode: mode },
    })),
  
  setFilters: (newFilters) =>
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    })),
  
  clearFilters: () =>
    set({ filters: initialFilters }),
}));

