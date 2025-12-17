import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface UserPreferences {
  // Dashboard preferences
  defaultFilterMode: 'all' | 'analysis' | 'ai-analysis';
  defaultSeverityFilter: string[];
  defaultStatusFilter: string[];
  
  // Display preferences
  itemsPerPage: number;
  defaultSortField: 'id' | 'title' | 'severity' | 'status' | 'published' | 'cvss';
  defaultSortDirection: 'asc' | 'desc';
  highlightCritical: boolean;
  showFilterImpact: boolean;
  showComparisonButton: boolean;
  
  // Chart preferences
  chartTheme: 'dark' | 'light';
  showCharts: boolean;
  defaultChartType: 'bar' | 'pie' | 'line';
  
  // Export preferences
  defaultExportFormat: 'json' | 'ndjson' | 'csv';
  
  // UI preferences
  compactMode: boolean;
  showDescriptions: boolean;
}

const defaultPreferences: UserPreferences = {
  defaultFilterMode: 'all',
  defaultSeverityFilter: [],
  defaultStatusFilter: [],
  itemsPerPage: 50,
  defaultSortField: 'id',
  defaultSortDirection: 'asc',
  highlightCritical: true,
  showFilterImpact: true,
  showComparisonButton: true,
  chartTheme: 'dark',
  showCharts: true,
  defaultChartType: 'bar',
  defaultExportFormat: 'json',
  compactMode: false,
  showDescriptions: true,
};

interface PreferencesState extends UserPreferences {
  setPreferences: (preferences: Partial<UserPreferences>) => void;
  resetPreferences: () => void;
  getPreference: <K extends keyof UserPreferences>(key: K) => UserPreferences[K];
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set, get) => ({
      ...defaultPreferences,
      setPreferences: (preferences) =>
        set((state) => ({ ...state, ...preferences })),
      resetPreferences: () => set(defaultPreferences),
      getPreference: (key) => get()[key],
    }),
    {
      name: 'vulnerability-dashboard-preferences',
      storage: createJSONStorage(() => localStorage),
      version: 1,
    }
  )
);

