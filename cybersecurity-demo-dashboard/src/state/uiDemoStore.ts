import { create } from 'zustand';
import type { UIFinding, FilterMode } from '@/types/uiDemo';
import { FILTER_MODES } from '@/types/uiDemo';

interface FilterState {
  search: string;
  severity: string[];
  kaiStatus: string[];
  riskFactor: string[];
  filterMode: FilterMode;
}

interface UIFindingsState {
  findings: UIFinding[];
  filters: FilterState;
  setFindings: (findings: UIFinding[]) => void;
  setSearch: (search: string) => void;
  toggleSeverity: (severity: string) => void;
  toggleKaiStatus: (status: string) => void;
  toggleRiskFactor: (factor: string) => void;
  setFilterMode: (mode: FilterMode) => void;
  clearFilters: () => void;
  getFilteredFindings: () => UIFinding[];
}

const initialFilters: FilterState = {
  search: '',
  severity: [],
  kaiStatus: [],
  riskFactor: [],
  filterMode: 'all',
};

export const useUIFindingsStore = create<UIFindingsState>((set, get) => ({
  findings: [],
  filters: initialFilters,
  
  setFindings: (findings) => 
    set({ findings }),
  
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
  
  toggleKaiStatus: (status) =>
    set((state) => ({
      filters: {
        ...state.filters,
        kaiStatus: state.filters.kaiStatus.includes(status)
          ? state.filters.kaiStatus.filter((s) => s !== status)
          : [...state.filters.kaiStatus, status],
      },
    })),
  
  toggleRiskFactor: (factor) =>
    set((state) => ({
      filters: {
        ...state.filters,
        riskFactor: state.filters.riskFactor.includes(factor)
          ? state.filters.riskFactor.filter((f) => f !== factor)
          : [...state.filters.riskFactor, factor],
      },
    })),
  
  setFilterMode: (mode) =>
    set((state) => ({
      filters: { ...state.filters, filterMode: mode },
    })),
  
  clearFilters: () =>
    set({ filters: initialFilters }),
  
  getFilteredFindings: () => {
    const state = get();
    let result = state.findings;
    const { search, severity, kaiStatus, riskFactor, filterMode } = state.filters;

    // Apply filter mode (exclude certain kaiStatus values)
    const modeConfig = FILTER_MODES[filterMode];
    if (modeConfig.excludeKaiStatus.length > 0) {
      result = result.filter((f) => !modeConfig.excludeKaiStatus.includes(f.kaiStatus));
    }

    // Apply search filter
    if (search) {
      const searchLower = search.toLowerCase();
      result = result.filter((f) =>
        f.title?.toLowerCase().includes(searchLower) ||
        f.id?.toLowerCase().includes(searchLower) ||
        f.description?.toLowerCase().includes(searchLower) ||
        f.plugin?.toLowerCase().includes(searchLower)
      );
    }

    // Apply severity filter
    if (severity.length > 0) {
      result = result.filter((f) => severity.includes(f.severity));
    }

    // Apply kaiStatus filter
    if (kaiStatus.length > 0) {
      result = result.filter((f) => kaiStatus.includes(f.kaiStatus));
    }

    // Apply riskFactor filter
    if (riskFactor.length > 0) {
      result = result.filter((f) => f.riskFactor && riskFactor.includes(f.riskFactor));
    }

    return result;
  },
}));

