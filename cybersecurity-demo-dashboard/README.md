# Cyber Security App

An agentic-friendly, high-performance React dashboard for analyzing 300MB+ cybersecurity vulnerability datasets. Uses a shard-based architecture to handle millions of findings without loading everything into memory.

## 📊 Data Source

This dashboard is designed for the [ui_demo.json dataset](https://github.com/chanduusc/Ui-Demo-Data) (~390MB, millions of findings) but works with any vulnerability data.

## 📖 Documentation

- **[UI_DEMO_GUIDE.md](./UI_DEMO_GUIDE.md)** - Complete setup for ui_demo.json
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Technical architecture & trade-offs
- **[QUICK_REFERENCE.md](./QUICK_REFERENCE.md)** - Command cheat sheet
- **[QUICKSTART.md](./QUICKSTART.md)** - 5-minute demo setup

## 🚀 Features

- **Real-time Dashboard**: KPI cards and interactive charts showing vulnerability statistics
- **Efficient Data Loading**: Shard-based architecture for handling large datasets (14 shards)
- **Advanced Filtering**: Multi-facet filters with search capabilities and filter mode pills
- **Search Suggestions**: Autocomplete dropdown with real-time suggestions from titles, IDs, and CVEs
- **Theme Support**: Light/dark theme toggle with localStorage persistence
- **Responsive Design**: Mobile-friendly with hamburger menu navigation
- **Vulnerability Details**: Full detail pages with cross-shard search capability
- **Export Functionality**: Export filtered data as JSON, NDJSON, or CSV
- **Type Safety**: Zod schemas for runtime validation + TypeScript
- **Performance**: Optimized rendering with React memoization, progressive loading, code splitting, and build optimizations

## 📦 Tech Stack

### Core

- **Build Tool**: Vite 7
- **Framework**: React 19.2 with TypeScript 5.9
- **Routing**: React Router v7
- **Styling**: SCSS with CSS variables for theming

### State & Data

- **UI State**: Zustand
- **Data Fetching**: TanStack Query (React Query) v5
- **Memoization**: Reselect

### UI Components

- **Charts**: Recharts
- **Lists**: Virtualized lists using react-window for optimal performance with large datasets
- **Validation**: Zod

### Testing

- **Test Runner**: Jest 30
- **TypeScript Support**: ts-jest

## 🏗️ Project Structure

```
/scripts
  preprocess.ts            # Convert large JSON → shards + indexes
  preprocess-large.ts      # Handle 300MB+ files with streaming
  sample.ts                # Generate sample data for testing

/src
  /types                   # Zod schemas + TypeScript types
    vulnerability.ts
    uiDemo.ts
  /data                    # API fetchers for summary/shards
    fetchers.ts
    hooks.ts
  /state                   # Zustand store + reselect selectors
    store.ts
    selectors.ts
    preferences.ts
  /components
    /pages                 # Page-level components
      /dashboard           # Dashboard page (KPICards, Charts)
      /vulnerabilities
        /list              # Vulnerability list with filters
        /details           # Vulnerability detail page
    /layout                # Layout components (Header, MobileMenu)
    /ui                    # Reusable UI primitives (Button, Card)
    /utils                 # Utility components (ThemeToggle)
    /errors                # Error handling (ErrorBoundary, RouterError)
  /styles                  # SCSS styles with theme variables
    index.scss
    /partials
      _variables.scss
      _mixins.scss
  /utils                   # Utility functions
    export.ts
    useUrlSync.ts
    useTheme.ts
  /workers                 # Web Worker for filtering (optional)
    filter.worker.ts
  Router.tsx
  App.tsx
  main.tsx

/public
  summary.json             # Aggregate statistics
  fields.index.json        # Unique field values
  timeline.json            # Chart timeline data
  /shards                  # part-000.json ... part-013.json (14 shards)
```

## 🛠️ Getting Started

### Prerequisites

- Node.js 20.19+ (recommended) or 22.12+
- npm 11+

### Installation

```bash
cd cybersecurity-demo-dashboard
npm install
```

### Generate Sample Data

```bash
# Generate 1000 sample vulnerabilities
npm run sample -- --count 1000

# Preprocess into shards (default: 1000 items per shard)
npm run preprocess

# Or with custom shard size
npm run preprocess -- --shard-size 500
```

### For Large Datasets (300MB+)

```bash
# Download ui_demo.json (390MB)
git clone https://github.com/chanduusc/Ui-Demo-Data.git
cp Ui-Demo-Data/ui_demo.json .

# Preprocess with streaming (creates 14 shards)
npm run preprocess:large -- --input ui_demo.json --shard-size 50000
```

### Development

```bash
# Start dev server
npm run dev

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Build for production
npm run build

# Preview production build
npm run preview
```

## 📊 Data Format

### Vulnerability Schema

```typescript
interface Vulnerability {
  id: string;
  title: string;
  description?: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  status: string; // Various status values
  cvss?: number;
  cve?: string;
  discoveredAt?: string;
  updatedAt?: string;
  kaiStatus?: 'valid' | 'invalid-norisk' | 'ai-invalid-norisk';
  riskFactor?: string;
  recommendation?: string;
  // ... additional fields
}
```

### Summary Schema

```typescript
interface Summary {
  totalCount: number;
  bySeverity: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info?: number;
  };
  byStatus?: Record<string, number>;
  lastUpdated?: string;
}
```

## 🎯 Usage

### Using Your Own Data

1. **Prepare your data**: Create a JSON file with an array of vulnerabilities matching the schema
2. **Preprocess**: Run `npm run preprocess -- --input your-data.json`
3. **Start the app**: Run `npm run dev`

### Theme Toggle

The dashboard includes a light/dark theme toggle in the header:

- Click the sun/moon icon to toggle themes
- Theme preference is saved to localStorage
- Theme persists across page refreshes

### Mobile Navigation

On mobile devices (tablet and below):

- Hamburger menu appears in the header
- Tap to open/close navigation menu
- Menu slides in from the right

### Vulnerability Details

- Navigate to `/vulnerabilities/:id` to view full details
- If vulnerability isn't in loaded shards, the system automatically searches through all shards
- Supports both ID and CVE-based lookups

### Customizing Shard Size

The default shard size is 1000 items. For very large datasets (100k+ items), consider larger shards:

```bash
npm run preprocess -- --input large-data.json --shard-size 5000
```

### Adding New Features

The project structure is designed for easy extension:

- **New chart types**: Add to `/src/components/pages/dashboard/Charts.tsx`
- **New filters**: Extend `/src/components/pages/vulnerabilities/list/Filters.tsx`
- **New data sources**: Add fetchers to `/src/data/fetchers.ts`
- **New state**: Extend `/src/state/store.ts`

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test -- Dashboard.test.tsx
```

## 🔧 Configuration

### Vite Configuration

The project uses Vite's default React + TypeScript configuration. Modify `vite.config.ts` for custom settings.

### Jest Configuration

Test configuration is in `jest.config.cjs`. The setup includes:

- ts-jest for TypeScript support
- jsdom for DOM testing
- Module path aliases (@/...)

## 🚀 Deployment

### Build for Production

```bash
npm run build
```

The optimized build will be in the `dist/` directory. Deploy to any static hosting service:

- Vercel (includes `vercel.json` for React Router support)
- Netlify
- AWS S3 + CloudFront
- GitHub Pages

### Environment Variables

Create a `.env` file for environment-specific configuration:

```env
VITE_API_BASE_URL=https://api.example.com
VITE_SHARD_COUNT=14
```

Access in code: `import.meta.env.VITE_API_BASE_URL`

## ⚡ Performance Optimizations

The dashboard includes several performance optimizations for fast loading and smooth interactions:

### Build Optimizations

- **Code Splitting**: Route-level and component-level lazy loading
- **Tree-Shaking**: Aggressive tree-shaking configuration for minimal bundle size
- **Critical CSS**: Inlined critical CSS to prevent render-blocking
- **Async CSS Loading**: Non-critical CSS loads asynchronously
- **ES Module Preference**: Optimized module resolution for better tree-shaking

### Runtime Optimizations

- **Lazy-Loaded Charts**: Conditionally rendered charts load on-demand
- **CSS Containment**: Chart containers use CSS containment to isolate layout calculations
- **Compositing Layers**: GPU-accelerated rendering for charts
- **Memoization**: React.useMemo for expensive calculations
- **Direct Imports**: Avoids barrel file overhead

### Lighthouse Scores

- **LCP**: Optimized for fast Largest Contentful Paint
- **FCP**: Critical CSS inlining reduces First Contentful Paint
- **Reduced Reflows**: CSS containment minimizes forced reflows
- **Unused JavaScript**: Lazy loading reduces unused code

## 🤖 Agentic-Friendly Design

This project is optimized for AI-assisted development:

1. **Clear Structure**: Organized by feature/page, not by type
2. **Type Safety**: Zod schemas provide runtime validation + type inference
3. **Explicit Contracts**: Well-defined interfaces between layers
4. **Modular Design**: Small, focused components and functions
5. **Comprehensive Documentation**: Inline comments and type annotations
6. **Barrel Files**: Clean imports via index.ts files

## 📝 License

MIT

## 🙏 Acknowledgments

Built with modern tools for fast, iterative development of data-intensive applications.
