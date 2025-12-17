# Quick Reference - Cyber Security App

## 🚀 Quick Start

```bash
# 1. Download data (390MB)
git clone https://github.com/chanduusc/Ui-Demo-Data.git
cp Ui-Demo-Data/ui_demo.json .

# 2. Preprocess (creates 14 shards)
npm run preprocess:large -- --input ui_demo.json --shard-size 50000

# 3. Start dashboard
npm run dev
```

## 📂 What Gets Created

```
public/
├── summary.json          # 5KB  - Dashboard stats
├── fields.index.json     # 20KB - Filter options
├── timeline.json         # 50KB - Chart data
└── shards/
    ├── part-000.json    # 10-15MB each
    ├── part-001.json    # Loaded on-demand
    ├── ...
    └── part-013.json    # 14 shards total
```

## 🎯 Filter Modes

| Mode             | Shows              | Excludes                               | Use Case            |
| ---------------- | ------------------ | -------------------------------------- | ------------------- |
| **All Findings** | Everything         | Nothing                                | Auditing            |
| **Analysis**     | Valid + AI-flagged | `invalid-norisk`                       | Actionable findings |
| **AI Analysis**  | Valid only         | `invalid-norisk` + `ai-invalid-norisk` | High confidence     |

## 💾 Export Formats

```typescript
// Button shows count
Export (12,345) ▼
├── JSON    - Standard format
├── NDJSON  - Streaming-friendly
└── CSV     - Excel-compatible
```

## 🎨 Theme Toggle

- Click sun/moon icon in header
- Theme persists in localStorage
- Supports light and dark modes

## 📱 Mobile Menu

- Hamburger icon appears on tablet and below
- Tap to open/close navigation
- Slides in from right

## 🔍 Search & Filter

```
Search:   Type 2+ characters → See autocomplete suggestions
          ↑↓ to navigate, Enter to select, Escape to close
          Searches title, ID, and CVE fields
Severity: Click buttons (critical, high, medium, low)
Status:   Filter by kaiStatus (valid, invalid-norisk, etc.)
Risk:     Select specific risk factors
```

## 📊 Performance

| Items | Initial Load | Memory | Shard Load |
| ----- | ------------ | ------ | ---------- |
| 100k  | < 1s         | 30MB   | 500ms      |
| 1M    | < 3s         | 80MB   | 1s         |
| 5M    | < 5s         | 150MB  | 2s         |

## 🛠️ Common Commands

```bash
# Preprocess with custom shard size
npm run preprocess:large -- --shard-size 25000

# Generate sample data
npm run sample -- --count 100

# Build for production
npm run build

# Run tests
npm test

# Check types
npm run build  # TypeScript check included
```

## 📝 File Structure

```
src/
├── components/
│   ├── pages/
│   │   ├── dashboard/          # Dashboard page
│   │   └── vulnerabilities/
│   │       ├── list/           # List with filters
│   │       └── details/        # Detail page
│   ├── layout/                 # Header, MobileMenu
│   ├── ui/                     # Button, Card
│   ├── utils/                  # ThemeToggle
│   └── errors/                 # ErrorBoundary, RouterError
├── types/vulnerability.ts      # Data schemas
├── state/store.ts              # Zustand store
├── data/
│   ├── fetchers.ts            # API layer
│   └── hooks.ts               # React Query hooks
└── utils/
    ├── export.ts              # Export utilities
    ├── useUrlSync.ts          # URL state sync
    └── useTheme.ts            # Theme hook
```

## 🐛 Troubleshooting

| Problem                 | Solution                                     |
| ----------------------- | -------------------------------------------- |
| File not found          | Download ui_demo.json first                  |
| Out of memory           | Use smaller `--shard-size`                   |
| Slow loading            | Check shard size (should be ~10-15MB)        |
| Export fails            | Check browser pop-up blocker                 |
| Theme not persisting    | Check localStorage permissions               |
| Mobile menu not showing | Check viewport width (tablet-max breakpoint) |

## 📚 Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Technical deep dive
- [UI_DEMO_GUIDE.md](./UI_DEMO_GUIDE.md) - Complete setup guide
- [README.md](./README.md) - Project overview
- [QUICKSTART.md](./QUICKSTART.md) - 5-minute setup

## 🎨 Customization

```typescript
// Change shard URL
// src/data/fetchers.ts
const BASE_URL = 'https://cdn.example.com/data';

// Add custom filter
// src/state/store.ts
toggleCustomField: (value) => { /* ... */ }

// Modify chart
// src/components/pages/dashboard/Charts.tsx
<BarChart data={customData} />

// Update theme colors
// src/styles/partials/_variables.scss
--color-primary: #your-color;
```

## 🔗 Useful Links

- Data Source: https://github.com/chanduusc/Ui-Demo-Data
- TanStack Query: https://tanstack.com/query/latest
- Recharts: https://recharts.org/
- Zustand: https://docs.pmnd.rs/zustand/
- React Router: https://reactrouter.com/

## 🎯 Key Features

- ✅ 14 shards for large datasets
- ✅ Cross-shard search in details page
- ✅ Theme toggle with persistence
- ✅ Mobile-responsive navigation
- ✅ URL-synced filters
- ✅ Export to multiple formats
- ✅ Filter impact visualization
- ✅ Vulnerability comparison
- ✅ Drawer for quick preview

---

**Need help?** Check the full guides above! 📖
