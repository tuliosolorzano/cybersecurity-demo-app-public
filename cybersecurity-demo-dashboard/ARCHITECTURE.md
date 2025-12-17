# Security Vulnerability Dashboard - Architecture Specification

## Overview

A high-performance React+TypeScript dashboard designed to handle **300MB+** cybersecurity vulnerability data (preprocessed from `ui_demo.json`). The application uses a shard-based architecture with lazy loading to maintain fast performance even with millions of findings, without loading everything into memory.

## Core Requirements

### 1. Load Summaries First

**Requirement**: Initial load must fetch summary data first (fast, lightweight)

- Loads `summary.json` (~5KB) immediately on dashboard mount
- Loads `fields.index.json` (~20KB) for filter options
- Loads `timeline.json` (~50KB) for chart data
- **Total initial load**: <100KB, <1 second

### 2. Fetch Shards On Demand

**Requirement**: Data shards loaded lazily as needed

- Shards are stored as NDJSON files (`/shards/part-000.json`, `part-001.json`, etc.)
- Each shard is ~10-15MB (50k items)
- Shards are fetched only when:
  - User navigates to vulnerability list
  - User scrolls/pages through results
  - Filter changes require different shard data

### 3. URL-Synced Filters

**Requirement**: Filter state synchronized with browser URL

- **Filters synced**: `severity`, `riskFactor`, `kaiStatus`
- URL format: `?mode=analysis&severity=critical,high&riskFactor=SQL%20Injection&kaiStatus=valid`
- Benefits:
  - Shareable links preserve filter state
  - Browser back/forward buttons work correctly
  - Deep linking to specific views
  - Refresh maintains state

### 4. Virtualized List

**Requirement**: Efficient rendering for large datasets

- Uses `react-window` for virtualized rendering (implemented)
- Automatically falls back to standard list for <20 items (virtualization overhead not worth it)
- Virtual scrolling renders only visible items (~15-25 DOM nodes)
- Maintains smooth 60fps scrolling even with 10,000+ items

### 5. Three Charts

**Requirement**: Three specific chart visualizations

1. **Severity Distribution** (Pie/Bar Chart)
   - Shows breakdown by: critical, high, medium, low, info
   - Data from: `summary.json.bySeverity`
2. **Top Risk Factors** (Bar Chart)
   - Shows top 20 most common risk factors
   - Data from: `summary.json.topRiskFactors`
3. **Monthly Trend** (Line/Area Chart)
   - Shows findings discovered over time by month
   - Data from: `timeline.json` (pre-computed monthly counts)

### 6. Filter Mode Buttons

**Requirement**: Two analysis mode buttons with visible filter state

- **"Analysis" Button**: Hides `invalid-norisk` findings
- **"AI Analysis" Button**: Hides `invalid-norisk` + `ai-invalid-norisk` findings
- Visible filter state indicator shows what's being excluded
- Filter mode pills show current selection and description

## Data Flow Architecture

### Preprocessing Pipeline (Offline)

```
┌─────────────────────────────────────────────────────┐
│ 300MB+ ui_demo.json (raw source)                      │
└────────────────┬────────────────────────────────────┘
                 │
                 ▼
        ┌────────────────┐
        │ Preprocessing  │  (Node.js CLI)
        │  Script        │  scripts/preprocess-large.ts
        └────────┬───────┘
                 │
                 ├─► summary.json (5KB)
                 │   ├─ totalCount: number
                 │   ├─ bySeverity: { critical, high, medium, low, info }
                 │   ├─ byKaiStatus: { valid, invalid-norisk, ai-invalid-norisk }
                 │   └─ topRiskFactors: Array<{ name, count }>
                 │
                 ├─► fields.index.json (20KB)
                 │   ├─ severities: string[]
                 │   ├─ kaiStatuses: string[]
                 │   ├─ riskFactors: string[]
                 │   └─ dateRange: { min, max }
                 │
                 ├─► timeline.json (50KB)
                 │   └─ monthly: Array<{ month, bySeverity }>
                 │
                 └─► shards/
                     ├─ part-000.json (10-15MB, NDJSON)
                     ├─ part-001.json (10-15MB, NDJSON)
                     ├─ part-002.json (10-15MB, NDJSON)
                     └─ ... (N shards)
```

**Preprocessing Steps:**

1. Stream large JSON file (doesn't load all at once)
2. Parse each finding with Zod schema validation
3. Split into shards of ~50k items each
4. Generate summary statistics
5. Build field indexes for fast filtering
6. Compute timeline data (monthly aggregates)
7. Write all outputs to `public/` directory

### Frontend Data Loading (Progressive)

```
┌─────────────────────────────────────────────────────┐
│ 1. Initial Load (< 1 second)                         │
│    ├─ fetch('/summary.json')          → 5KB          │
│    ├─ fetch('/fields.index.json')     → 20KB         │
│    └─ fetch('/timeline.json')         → 50KB         │
│    Total: <100KB, instant dashboard                  │
└─────────────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────┐
│ 2. Dashboard Renders                                 │
│    ├─ KPI Cards (from summary.json)                  │
│    ├─ Charts (from summary.json + timeline.json)     │
│    └─ Filter UI (from fields.index.json)             │
└─────────────────────────────────────────────────────┘
                 │
                 ▼ (User navigates to /vulnerabilities)
┌─────────────────────────────────────────────────────┐
│ 3. Lazy Load Shards (On Demand)                      │
│    ├─ fetch('/shards/part-000.json')  → 10-15MB      │
│    ├─ User scrolls/filters...                        │
│    ├─ fetch('/shards/part-001.json')  → 10-15MB      │
│    └─ ... (load more as needed)                      │
└─────────────────────────────────────────────────────┘
```

## Component Architecture

### Component Hierarchy

```
App
└── Router
    └── Layout
        ├── Header
        │   ├── Logo
        │   ├── Nav Links
        │   ├── ThemeToggle
        │   └── MobileMenu
        └── Outlet
            ├── Dashboard (/)
            │   ├── FilterModePills
            │   ├── KPICards
            │   └── Charts
            │       ├── SeverityDistribution (Pie/Bar)
            │       ├── TopRiskFactors (Bar)
            │       └── MonthlyTrend (Line/Area)
            │
            ├── VulnerabilityList (/vulnerabilities)
            │   ├── FilterModePills
            │   ├── Filters
            │   │   ├── SearchInput
            │   │   ├── SeverityButtons
            │   │   ├── RiskFactorButtons
            │   │   └── KaiStatusButtons
            │   ├── ExportButton
            │   ├── FilterImpactVisualization
            │   ├── VulnerabilityCard[] (virtualized)
            │   ├── VulnerabilityDrawer
            │   └── VulnerabilityComparison
            │
            └── VulnerabilityDetails (/vulnerabilities/:id)
                └── Cross-shard search capability
```

### Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│ URL State                                                     │
│ ?mode=analysis&severity=critical&riskFactor=SQL%20Injection  │
└────────────────┬────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────┐
│ Zustand Store (UI State)                                      │
│ • filters.severity: string[]                                 │
│ • filters.riskFactor: string[]                                │
│ • filters.kaiStatus: string[]                                 │
│ • filters.filterMode: 'all' | 'analysis' | 'ai-analysis'      │
│ • filters.search: string                                      │
└────────────────┬────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────┐
│ TanStack Query (Data Fetching)                               │
│ • useQuery(['summary'])          → summary.json               │
│ • useQuery(['fieldsIndex'])      → fields.index.json          │
│ • useQuery(['timeline'])          → timeline.json              │
│ • useQuery(['shard', 0])          → shards/part-000.json       │
│ • useQuery(['shard', 1])          → shards/part-001.json       │
│ • ... (cached, invalidated on filter changes)                 │
└────────────────┬────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────┐
│ Reselect Selectors (Memoized Filtering)                      │
│ • selectFilteredFindings(data, filters)                       │
│   ├─ Apply filterMode (exclude kaiStatus values)             │
│   ├─ Apply severity filter                                    │
│   ├─ Apply riskFactor filter                                  │
│   ├─ Apply kaiStatus filter                                   │
│   └─ Apply search query                                       │
│ • Only recomputes when inputs change                          │
└────────────────┬────────────────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────────────────────┐
│ Components (Render)                                           │
│ • Dashboard: KPI cards, charts                               │
│ • VulnerabilityList: Filtered, virtualized list              │
│ • Charts: Severity, Risk Factors, Monthly Trend              │
└─────────────────────────────────────────────────────────────┘
```

## Key Components

### 1. FilterModePills Component

**Purpose**: Select analysis mode with visible filter state

```tsx
<FilterModePills currentMode={filterMode} onModeChange={setFilterMode} />
```

**Modes:**

- **All Findings**: Shows everything
- **Analysis**: Hides `invalid-norisk` (visible indicator)
- **AI Analysis**: Hides `invalid-norisk` + `ai-invalid-norisk` (visible indicator)

**Visual State:**

- Active pill highlighted
- Description text shows what's filtered
- URL updates: `?mode=analysis` or `?mode=ai-analysis`

### 2. Filters Component

**Purpose**: Multi-facet filtering with URL sync and search suggestions

```tsx
<Filters>
  <SearchInput /> // With autocomplete suggestions
  <SearchSuggestions /> // Dropdown with title/ID/CVE matches
  <SeverityButtons /> // critical, high, medium, low, info
  <RiskFactorButtons /> // From fields.index.json
  <KaiStatusButtons /> // valid, invalid-norisk, ai-invalid-norisk
</Filters>
```

**Search Suggestions:**

- Appears after typing 2+ characters
- Shows matches from titles, IDs, and CVEs
- Keyboard navigation (↑↓ arrows, Enter to select, Escape to close)
- Mouse selection support
- Visual hints and type indicators

**URL Sync:**

- `?severity=critical,high`
- `?riskFactor=SQL%20Injection,XSS`
- `?kaiStatus=valid`
- Combined: `?mode=analysis&severity=critical&riskFactor=SQL%20Injection`

### 3. Charts Component

**Purpose**: Three chart visualizations using Recharts

```tsx
<Charts summary={summary} timeline={timeline}>
  {/* 1. Severity Distribution */}
  <PieChart data={severityData} />

  {/* 2. Top Risk Factors */}
  <BarChart data={topRiskFactors.slice(0, 20)} />

  {/* 3. Monthly Trend */}
  <LineChart data={timeline.monthly} />
</Charts>
```

**Data Sources:**

- Severity: `summary.bySeverity`
- Risk Factors: `summary.topRiskFactors`
- Timeline: `timeline.json.monthly`

### 4. VulnerabilityList Component

**Purpose**: Virtualized list of filtered findings

```tsx
// Standard scrollable list (< 10k items)
<div className="vulnerability-list">
  {filteredFindings.map(finding => (
    <VulnerabilityCard key={finding.id} finding={finding} />
  ))}
</div>

// Or react-window for 10k+ items
<FixedSizeList
  height={600}
  itemCount={filteredFindings.length}
  itemSize={80}
>
  {({ index, style }) => (
    <VulnerabilityCard
      style={style}
      finding={filteredFindings[index]}
    />
  )}
</FixedSizeList>
```

## Performance Optimizations

### 1. Initial Load Strategy

**Requirement**: Load summaries first (< 1 second)

```typescript
// Dashboard component
const { data: summary } = useQuery({
  queryKey: ['summary'],
  queryFn: fetchSummary, // ~5KB, <100ms
  staleTime: Infinity, // Never refetch
});

const { data: fieldsIndex } = useQuery({
  queryKey: ['fieldsIndex'],
  queryFn: fetchFieldsIndex, // ~20KB, <200ms
  staleTime: Infinity,
});

const { data: timeline } = useQuery({
  queryKey: ['timeline'],
  queryFn: fetchTimeline, // ~50KB, <300ms
  staleTime: Infinity,
});
```

**Performance Targets:**

- Initial load: <100KB, <1 second
- Dashboard render: <500ms
- Time to interactive: <1.5 seconds

### 2. Lazy Shard Loading

**Requirement**: Fetch shards on demand

```typescript
// Only load shard when user navigates to list
const { data: shard } = useQuery({
  queryKey: ['shard', shardIndex],
  queryFn: () => fetchShard(shardIndex), // ~10-15MB
  enabled: isListPage && shardIndex !== null,
  staleTime: 5 * 60 * 1000, // Cache for 5 minutes
});
```

**Performance Targets:**

- Shard load: <2 seconds per shard
- Background prefetch: Next shard while user views current
- Cache: 5 minutes, reduce repeat requests

### 3. Memoized Filtering

**Requirement**: Efficient filtering with Reselect

```typescript
import { createSelector } from 'reselect';

const selectFilteredFindings = createSelector(
  [(state) => state.findings, (state) => state.filters],
  (findings, filters) => {
    let result = findings;

    // Apply filter mode exclusions
    const modeConfig = FILTER_MODES[filters.filterMode];
    result = result.filter(
      (f) => !modeConfig.excludeKaiStatus.includes(f.kaiStatus),
    );

    // Apply filters
    if (filters.severity.length > 0) {
      result = result.filter((f) => filters.severity.includes(f.severity));
    }
    if (filters.riskFactor.length > 0) {
      result = result.filter((f) => filters.riskFactor.includes(f.riskFactor));
    }
    if (filters.kaiStatus.length > 0) {
      result = result.filter((f) => filters.kaiStatus.includes(f.kaiStatus));
    }
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(
        (f) =>
          f.title?.toLowerCase().includes(searchLower) ||
          f.description?.toLowerCase().includes(searchLower),
      );
    }

    return result;
  },
);
```

**Performance Targets:**

- Filter 50k items: <100ms
- Re-compute only when inputs change
- Memoization prevents unnecessary recalculations

### 4. URL State Synchronization

**Requirement**: URL-synced filters (severity, riskFactor, kaiStatus)

```typescript
// URL format: ?mode=analysis&severity=critical,high&riskFactor=SQL%20Injection

// On mount: Read URL → Update store
useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode') || 'all';
  const severity = params.get('severity')?.split(',') || [];
  const riskFactor = params.get('riskFactor')?.split(',') || [];
  const kaiStatus = params.get('kaiStatus')?.split(',') || [];

  setFilterMode(mode);
  setSeverity(severity);
  setRiskFactor(riskFactor);
  setKaiStatus(kaiStatus);
}, []);

// On filter change: Update URL
const updateURL = (filters: FilterState) => {
  const params = new URLSearchParams();
  if (filters.filterMode !== 'all') params.set('mode', filters.filterMode);
  if (filters.severity.length > 0)
    params.set('severity', filters.severity.join(','));
  if (filters.riskFactor.length > 0)
    params.set('riskFactor', filters.riskFactor.join(','));
  if (filters.kaiStatus.length > 0)
    params.set('kaiStatus', filters.kaiStatus.join(','));

  window.history.pushState({}, '', `?${params.toString()}`);
};
```

**Benefits:**

- Shareable links preserve filter state
- Browser back/forward works correctly
- Deep linking support
- Refresh maintains state

### 5. Virtualization Strategy

**Requirement**: Virtualized list for large datasets

**Implementation**: Uses `react-window` v2 with automatic fallback

```typescript
// VirtualizedList component (automatically used for 20+ items)
import { List } from 'react-window';
import VirtualizedList from './VirtualizedList';

// Automatically handles virtualization
<VirtualizedList
  items={filteredFindings}
  onSelect={handleSelect}
  height={600}
  itemHeight={120}
/>

// Falls back to standard rendering for < 20 items
// Uses react-window List component for 20+ items
// Only renders ~15-25 visible items + 5 overscan items
```

**Performance Targets:**

- Render only visible items (20-30 at a time)
- Smooth 60fps scrolling
- Memory usage: O(visible items), not O(total items)

### 6. Streaming Export

**Requirement**: Export filtered data without memory issues

```typescript
// Small exports (< 100k items) - Direct download
const downloadAsNDJSON = (data: UIFinding[]) => {
  const content = data.map((item) => JSON.stringify(item)).join('\n');
  const blob = new Blob([content], { type: 'application/x-ndjson' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'findings.ndjson';
  link.click();
  URL.revokeObjectURL(url);
};

// Large exports (> 100k items) - Streaming
const downloadLargeDataset = (
  data: UIFinding[],
  format: 'json' | 'ndjson' | 'csv',
) => {
  const stream = new ReadableStream({
    start(controller) {
      // Stream chunks to avoid memory spike
      for (let i = 0; i < data.length; i += 10000) {
        const chunk = data.slice(i, i + 10000);
        const encoded = encodeChunk(chunk, format);
        controller.enqueue(encoded);
      }
      controller.close();
    },
  });

  // Use Streams API for download
  const response = new Response(stream);
  response.blob().then((blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `findings.${format}`;
    link.click();
    URL.revokeObjectURL(url);
  });
};
```

## File Structure

```
cybersecurity-demo-dashboard/
├── scripts/
│   ├── preprocess-large.ts     # Preprocess 300MB+ JSON → shards
│   ├── preprocess.ts            # Basic preprocessing
│   └── sample.ts                # Generate test data
│
├── src/
│   ├── types/
│   │   ├── uiDemo.ts           # Zod schemas + TypeScript types
│   │   └── vulnerability.ts    # Legacy types
│   │
│   ├── data/
│   │   ├── fetchers.ts         # Fetch summary/shards/indexes
│   │   └── hooks.ts            # TanStack Query hooks
│   │
│   ├── state/
│   │   ├── uiDemoStore.ts      # Zustand store (filters, mode)
│   │   ├── store.ts            # Legacy store
│   │   └── selectors.ts        # Reselect memoized selectors
│   │
│   ├── components/
│   │   ├── pages/
│   │   │   ├── dashboard/          # Dashboard page
│   │   │   │   ├── Dashboard.tsx   # Main dashboard component
│   │   │   │   ├── KPICards.tsx    # KPI cards (Total, Critical, High, etc.)
│   │   │   │   └── Charts.tsx      # Three charts component
│   │   │   │
│   │   │   └── vulnerabilities/
│   │   │       ├── list/           # Vulnerability list page
│   │   │       │   ├── VulnerabilityList.tsx
│   │   │       │   ├── VulnerabilityCard.tsx
│   │   │       │   ├── Filters.tsx
│   │   │       │   ├── FilterModePills.tsx
│   │   │       │   ├── ExportButton.tsx
│   │   │       │   ├── VulnerabilityDrawer/
│   │   │       │   ├── VulnerabilityComparison/
│   │   │       │   ├── FilterImpactVisualization/
│   │   │       │   └── Loaders/
│   │   │       │
│   │   │       └── details/         # Vulnerability detail page
│   │   │           └── VulnerabilityDetails.tsx
│   │   │
│   │   ├── layout/                 # Layout components
│   │   │   ├── Header.tsx          # Header with navigation
│   │   │   └── MobileMenu.tsx      # Mobile hamburger menu
│   │   │
│   │   ├── ui/                     # Reusable UI components
│   │   │   ├── Actions/Button.tsx
│   │   │   └── Cards/Card.tsx
│   │   │
│   │   ├── utils/                  # Utility components
│   │   │   └── ThemeToggle.tsx     # Theme toggle button
│   │   │
│   │   ├── errors/                 # Error handling
│   │   │   ├── ErrorBoundary.tsx
│   │   │   └── RouterError.tsx
│   │   │
│   │   └── Layout.tsx              # Main layout wrapper
│   │
│   ├── utils/
│   │   ├── export.ts           # Export utilities (JSON, NDJSON, CSV)
│   │   ├── useUrlSync.ts       # URL state synchronization
│   │   └── useTheme.ts         # Theme management hook
│   │
│   ├── styles/                 # SCSS styles
│   │   ├── index.scss          # Main stylesheet
│   │   └── partials/
│   │       ├── _variables.scss # Theme variables
│   │       └── _mixins.scss    # SCSS mixins
│   │
│   ├── workers/
│   │   └── filter.worker.ts    # Web Worker for filtering (optional)
│   │
│   ├── Router.tsx              # React Router configuration
│   ├── App.tsx                 # Root component
│   └── main.tsx                # Entry point
│
└── public/
    ├── summary.json            # ~5KB, loads first
    ├── fields.index.json       # ~20KB, filter options
    ├── timeline.json           # ~50KB, chart data
    └── shards/
        ├── part-000.json       # ~10-15MB each (14 shards total)
        ├── part-001.json
        ├── ...
        └── part-013.json
```

## Performance Optimizations

### Build & Bundle Optimizations

**Code Splitting Strategy:**

- Route-level lazy loading for Dashboard, VulnerabilityList, and VulnerabilityDetails
- Component-level lazy loading for Charts component (contains Recharts ~100KB)
- Conditional chart components lazy-loaded separately:
  - `TimelineChart` - loads only when timeline data exists
  - `RiskFactorsChart` - loads only when risk factors exist
  - `KaiStatusChart` - loads only when kai status data exists

**Tree-Shaking Configuration:**

```typescript
// vite.config.ts
rollupOptions: {
  treeshake: {
    moduleSideEffects: false,
    preset: 'smallest',
    propertyReadSideEffects: false,
    tryCatchDeoptimization: false,
  },
}
```

**Module Resolution:**

- Prefers ES modules (`mainFields: ['module', 'jsnext:main', 'jsnext']`)
- Direct imports instead of barrel files to avoid pulling unused code
- Optimized dependency pre-bundling

**CSS Optimization:**

- Critical CSS inlined in `<head>` to prevent render-blocking
- Non-critical CSS loads asynchronously using `media="print"` trick
- Custom Vite plugin converts stylesheet links to async loading

### Runtime Performance Optimizations

**CSS Containment:**

```scss
.chart-card {
  contain: layout style paint; // Isolates layout calculations
  transform: translateZ(0); // Creates compositing layer
  will-change: contents; // Hints browser about changes
}
```

**Forced Reflow Reduction:**

- Chart containers use CSS containment to isolate measurements
- Compositing layers prevent layout thrashing
- Theme initialization defers localStorage writes using `requestIdleCallback`

**Memoization:**

- Data calculations memoized with `useMemo`
- Selectors memoized with Reselect
- Component memoization with `React.memo` where appropriate

### Chart Rendering Optimizations

**Lazy Loading Strategy:**

```tsx
// Main Charts component - always visible
<BarChart />  // Severity by Bar
<PieChart />  // Severity Distribution

// Lazy-loaded conditional charts
const TimelineChart = lazy(() => import('./charts/TimelineChart'));
const RiskFactorsChart = lazy(() => import('./charts/RiskFactorsChart'));
const KaiStatusChart = lazy(() => import('./charts/KaiStatusChart'));
```

**Benefits:**

- Initial bundle only includes always-visible charts
- Conditional charts load on-demand (~40KB savings per chart)
- Better code splitting and caching

## Performance Notes

### Initial Load Performance

- **Target**: <1 second to interactive dashboard
- **Summary load**: <100ms (5KB)
- **Fields index load**: <200ms (20KB)
- **Timeline load**: <300ms (50KB)
- **Total initial**: <100KB, <600ms
- **Charts render**: <200ms (using pre-computed data)

### Shard Loading Performance

- **Target**: <2 seconds per shard
- **Shard size**: 10-15MB (50k items)
- **Parse time**: <500ms (JSON.parse)
- **Network time**: <1.5 seconds (depends on connection)
- **Cache**: 5 minutes, reduce repeat requests

### Filtering Performance

- **Target**: <100ms for 50k items
- **Memoization**: Reselect prevents unnecessary recalculations
- **Filter mode**: Simple array filter (exclude kaiStatus values)
- **Severity/RiskFactor/KaiStatus**: Array.includes() checks
- **Search**: String.toLowerCase().includes() on title/description

### Rendering Performance

- **Target**: 60fps scrolling
- **Virtualization**: Render only visible items (20-30 at a time)
- **React.memo**: Prevent unnecessary re-renders
- **useMemo**: Cache expensive computations

### Memory Usage

- **Initial**: ~50MB (summary + indexes + React)
- **Per shard**: ~50-100MB (loaded data + React render)
- **Virtualized list**: O(visible items), not O(total items)
- **Export**: Streaming for large datasets, no memory spike

## Trade-offs

### ✅ Chosen Approach: Sharding

**Pros:**

- Fast initial load (<1 second)
- Scales to millions of items
- No server required (static hosting)
- Works offline after download
- Browser-friendly memory usage
- Simple deployment

**Cons:**

- Preprocessing step required
- Can't sort across all data (only loaded shards)
- Complex filter logic spans shards
- No cross-shard aggregations

### ❌ Alternatives Rejected

**1. Load Everything Client-Side**

- ❌ Browser crash with 300MB
- ❌ Minutes to parse JSON
- ❌ Unusable UI
- ❌ High memory usage

**2. Server-Side API**

- ❌ Requires backend infrastructure
- ❌ More complex deployment
- ❌ Latency on every request
- ✅ Could do complex queries
- ✅ Cross-shard sorting/aggregation

**3. In-Browser Database (DuckDB-WASM)**

- ❌ Large WASM bundle (~10MB)
- ❌ Complex setup
- ❌ Limited browser support
- ✅ Very fast queries
- ✅ SQL-like filtering

## Testing Strategy

### Unit Tests

```typescript
// Test parsing logic
describe('UIFindingSchema', () => {
  it('validates correct finding', () => {
    const result = UIFindingSchema.safeParse(validFinding);
    expect(result.success).toBe(true);
  });
});

// Test selectors
describe('getFilteredFindings', () => {
  it('excludes invalid-norisk in analysis mode', () => {
    const filtered = selectFiltered(data, { mode: 'analysis' });
    expect(filtered.every((f) => f.kaiStatus !== 'invalid-norisk')).toBe(true);
  });

  it('excludes invalid-norisk and ai-invalid-norisk in ai-analysis mode', () => {
    const filtered = selectFiltered(data, { mode: 'ai-analysis' });
    expect(
      filtered.every(
        (f) =>
          f.kaiStatus !== 'invalid-norisk' &&
          f.kaiStatus !== 'ai-invalid-norisk',
      ),
    ).toBe(true);
  });
});
```

### Integration Tests

```typescript
// Test full filter pipeline
describe('Filtering Pipeline', () => {
  it('combines all filters correctly', () => {
    // Set severity filter
    // Set riskFactor filter
    // Set kaiStatus filter
    // Set filter mode
    // Verify results match all filters
  });

  it('URL sync works correctly', () => {
    // Set filters
    // Verify URL updates
    // Navigate away and back
    // Verify filters restored from URL
  });
});
```

### Performance Tests

```typescript
// Measure filter performance
describe('Performance', () => {
  it('filters 50k items in <100ms', () => {
    const start = performance.now();
    const filtered = applyFilters(largeDataset, filters);
    const duration = performance.now() - start;
    expect(duration).toBeLessThan(100);
  });

  it('loads summary in <1 second', async () => {
    const start = performance.now();
    await fetchSummary();
    const duration = performance.now() - start;
    expect(duration).toBeLessThan(1000);
  });
});
```

## Deployment

### Build

```bash
npm run build
# Output: dist/ folder (~2MB)
```

### Host Data

```bash
# Option 1: Static hosting (Netlify, Vercel)
# Put shards in public/ and deploy

# Option 2: CDN
# Upload shards to S3/CDN
# Update BASE_URL in fetchers.ts

# Option 3: GitHub Pages
# Include pre-processed shards in repo
# (Note: GitHub has 100MB file limit)
```

### Environment Variables

```bash
# vite.config.ts can use:
VITE_API_BASE_URL=https://cdn.example.com/data
VITE_SHARD_COUNT=20
```

## Theme System

The dashboard includes a comprehensive theme system:

### Implementation

**Theme Hook: `src/utils/useTheme.ts`**

- Manages theme state ('light' | 'dark')
- Persists to localStorage
- Sets `data-theme` attribute on document
- Provides `toggleTheme()` function

**Theme Toggle Component: `src/components/utils/ThemeToggle.tsx`**

- Sun/moon SVG icons
- Button in header
- Accessible with ARIA labels

**SCSS Variables: `src/styles/partials/_variables.scss`**

- Theme-aware color variables
- CSS custom properties for theming
- Responsive font sizing with `clamp()`

**Theme Application:**

- `[data-theme="light"]` and `[data-theme="dark"]` selectors
- Smooth transitions between themes
- Theme persists across page refreshes

## Mobile Navigation

### Implementation

**MobileMenu Component: `src/components/layout/MobileMenu.tsx`**

- Hamburger/close SVG icons
- Slide-in animation from right
- Overlay backdrop
- Responsive breakpoint: `tablet-max`
- Smooth transitions with `will-change: transform`

**Responsive Behavior:**

- Desktop: Full navigation links visible
- Tablet and below: Hamburger menu appears
- Menu slides in/out smoothly
- Click outside or Escape key to close

## Cross-Shard Search

### Implementation

**VulnerabilityDetails Component:**

- Searches loaded shards first
- If not found, loads shards sequentially
- Supports both ID and CVE lookups
- Shows loading indicator while searching
- Searches through all 14 shards if needed

**Search Logic:**

```typescript
// Try loaded shards first
const vulnerability = vulnerabilities.find((v) => v.id === id || v.cve === id);

// If not found, load additional shards
if (!vulnerability) {
  // Load shards 1-13 sequentially
  // Check after each shard loads
  // Stop when found or all shards searched
}
```

## Search Suggestions

### Implementation

**SearchSuggestions Component: `src/components/pages/vulnerabilities/list/SearchSuggestions.tsx`**

- Autocomplete dropdown appears after 2+ characters
- Searches through loaded vulnerabilities for matches
- Shows up to 8 suggestions from titles, IDs, and CVEs
- Keyboard navigation (arrow keys, enter, escape)
- Mouse selection support
- Visual hints and type indicators
- Accessibility: ARIA labels and roles

**Features:**

- Real-time filtering as user types
- Suggestions grouped by type (Title, ID, CVE)
- Visual icons for each suggestion type
- Smooth animations and transitions
- Click outside to close
- Native search input clear button (type="search")

**Usage:**

```tsx
<SearchSuggestions
  searchValue={filters.search}
  vulnerabilities={vulnerabilities}
  onSelect={handleSuggestionSelect}
  onClose={() => setShowSuggestions(false)}
/>
```

**Keyboard Navigation:**

- `↑` / `↓` - Navigate suggestions
- `Enter` - Select highlighted suggestion
- `Escape` - Close suggestions dropdown

**Performance:**

- Limits search to first 1000 vulnerabilities for performance
- Uses `useMemo` to memoize suggestions
- Deduplicates results using Set
- Efficient filtering with early exit

## Future Enhancements

### Nice-to-Have

- [ ] Use Parquet with DuckDB for faster filtering
- [ ] Web Worker for background processing
- [ ] IndexedDB cache for offline mode
- [ ] Server-side search API for complex queries
- [ ] Real-time updates via WebSocket

### Scalability

- [ ] Virtual scrolling for 100k+ items (react-window)
- [ ] Pagination for very large result sets
- [ ] Progressive loading (load shards as user scrolls)
- [ ] Background prefetching of likely-needed shards
- [ ] Cross-shard search with aggregation

## References

- [TanStack Query Docs](https://tanstack.com/query/latest)
- [Zustand Docs](https://docs.pmnd.rs/zustand/)
- [Reselect Docs](https://github.com/reduxjs/reselect)
- [Recharts Examples](https://recharts.org/en-US/examples)
- [react-window Guide](https://react-window.vercel.app/)
- [React Router Docs](https://reactrouter.com/)
