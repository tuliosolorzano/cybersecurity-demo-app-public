# Quick Start Guide

Get the Cyber Security App running in 5 minutes!

## Prerequisites

- Node.js 20.19+ (or 22.12+)
- npm 11+

## Steps

### 1. Install Dependencies

```bash
cd cybersecurity-demo-dashboard
npm install
```

### 2. Generate Sample Data

```bash
# Generate 100 sample vulnerabilities
npm run sample -- --count 100

# Process into shards for the dashboard
npm run preprocess
```

This creates:

- `data.json` - Raw vulnerability data
- `public/summary.json` - Aggregate statistics
- `public/fields.index.json` - Field metadata
- `public/shards/part-000.json` - Data shards

### 3. Start Development Server

```bash
npm run dev
```

Visit http://localhost:5173 in your browser!

## What You'll See

### Dashboard Page (/)

- KPI cards showing vulnerability counts by severity
- Interactive bar and pie charts
- Real-time statistics
- Theme toggle in header (sun/moon icon)

### Vulnerabilities Page (/vulnerabilities)

- Searchable, filterable list of all vulnerabilities
- **Search with autocomplete**: Type 2+ characters to see suggestions
  - Shows matching titles, IDs, and CVEs
  - Keyboard navigation (↑↓ arrows, Enter to select)
- Multi-facet filters (severity, status, riskFactor, kaiStatus)
- Filter mode pills (All, Analysis, AI Analysis)
- Export button for filtered data
- Click any item to view details in drawer
- Click "View Full Details" to navigate to detail page

### Details Page (/vulnerabilities/:id)

- Complete vulnerability information
- Severity and status indicators
- Recommendations and additional metadata
- Automatically searches all shards if not found in loaded ones
- Supports both ID and CVE lookups

### Theme Toggle

- Click the sun/moon icon in the header
- Toggle between light and dark themes
- Preference is saved and persists across sessions

### Mobile Menu

- On tablet and smaller screens, hamburger menu appears
- Tap to open/close navigation
- Menu slides in smoothly from the right

## Using Your Own Data

### Option 1: CSV/JSON Import

1. Create a JSON file matching the schema:

```json
[
  {
    "id": "VULN-000001",
    "title": "SQL Injection in Login Form",
    "description": "...",
    "severity": "critical",
    "status": "open",
    "cvss": 9.8,
    "cve": "CVE-2024-12345",
    "discoveredAt": "2024-01-01T00:00:00Z",
    "affectedSystems": ["web-server-01"],
    "recommendation": "..."
  }
]
```

2. Process your data:

```bash
npm run preprocess -- --input your-data.json
```

### Option 2: Large Dataset (300MB+)

```bash
# Download ui_demo.json
git clone https://github.com/chanduusc/Ui-Demo-Data.git
cp Ui-Demo-Data/ui_demo.json .

# Preprocess with streaming (creates 14 shards)
npm run preprocess:large -- --input ui_demo.json --shard-size 50000
```

### Option 3: API Integration

Modify `src/data/fetchers.ts` to fetch from your API:

```typescript
export async function fetchSummary(): Promise<Summary> {
  const response = await fetch('https://your-api.com/summary');
  const data = await response.json();
  return SummarySchema.parse(data);
}
```

## Common Tasks

### Run Tests

```bash
npm test
```

### Build for Production

```bash
npm run build
npm run preview  # Preview the production build
```

### Modify Shard Size

For very large datasets (100k+ items):

```bash
npm run preprocess -- --input data.json --shard-size 5000
```

## Troubleshooting

### "No vulnerabilities found"

Make sure you've run:

1. `npm run sample`
2. `npm run preprocess`

Check that `public/shards/part-000.json` exists and contains data.

### Port 5173 already in use

```bash
npm run dev -- --port 3000
```

### Node version error

The project requires Node.js 20.19+ or 22.12+. Upgrade your Node.js version.

### Theme not persisting

Check browser localStorage permissions. The theme preference is stored in localStorage.

### Mobile menu not appearing

The mobile menu appears at the `tablet-max` breakpoint. Check your viewport width.

## Next Steps

- **Customize the UI**: Edit components in `src/components/pages/`
- **Add new charts**: Modify `src/components/pages/dashboard/Charts.tsx`
- **Extend filtering**: Update `src/components/pages/vulnerabilities/list/Filters.tsx`
- **Modify theme**: Edit `src/styles/partials/_variables.scss`
- **Add authentication**: Integrate with your auth provider
- **Deploy**: Build and deploy to Vercel, Netlify, or any static host

## Need Help?

Check the main README.md for detailed documentation on:

- Project structure
- Data format schemas
- API integration
- Performance optimization
- Testing strategies
- Theme customization
