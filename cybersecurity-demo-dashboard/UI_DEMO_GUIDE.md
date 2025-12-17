# UI Demo Data Guide

## Getting Started with ui_demo.json

This guide shows you how to set up the dashboard with the 300MB+ ui_demo.json dataset.

## Step 1: Download the Data

Download from GitHub (using Git LFS):

```bash
# Clone the repo with LFS
git clone https://github.com/chanduusc/Ui-Demo-Data.git
cd Ui-Demo-Data
git lfs pull

# Copy the file to your project
cp ui_demo.json /path/to/cybersecurity-demo-dashboard/
```

**Or download directly:**

```bash
# Using curl (if available without LFS)
curl -L https://github.com/chanduusc/Ui-Demo-Data/raw/main/ui_demo.json -o ui_demo.json
```

> **Note:** The file is ~390MB, so download may take a few minutes.

## Step 2: Preprocess the Data

Convert the large JSON file into manageable shards:

```bash
cd cybersecurity-demo-dashboard
npm run preprocess:large -- --input ui_demo.json --shard-size 50000
```

**What this does:**

- ✅ Reads the 300MB file efficiently (streaming)
- ✅ Creates ~10-15MB shards in `public/shards/`
- ✅ Generates `summary.json` (< 5KB)
- ✅ Creates `fields.index.json` for filters
- ✅ Builds `timeline.json` for charts

**Expected output:**

```
🚀 Starting large file preprocessing...
Configuration: { input: 'ui_demo.json', output: 'public', shardSize: 50000 }

📖 Reading and processing file...
📊 Total items in file: 1,234,567

   Processed: 1,234,567 items...
✓ Shard 0: public/shards/part-000.json (50,000 items, 12.34MB)
✓ Shard 1: public/shards/part-001.json (50,000 items, 12.28MB)
...
✓ Created 14 shards

📊 Generating summary...
✓ Created summary.json

📇 Generating fields index...
✓ Created fields.index.json

📅 Generating timeline...
✓ Created timeline.json

============================================================
✨ Preprocessing Complete!
============================================================
📊 Total items: 1,234,567
📦 Shards: 14
💾 Shard size: ~50k items each
📁 Output: public/

✅ Ready to run: npm run dev
```

### Preprocessing Options

```bash
# Smaller shards (more files, faster individual loads)
npm run preprocess:large -- --shard-size 25000

# Larger shards (fewer files, fewer HTTP requests)
npm run preprocess:large -- --shard-size 100000

# Custom output directory
npm run preprocess:large -- --input ui_demo.json --output dist/data
```

## Step 3: Start the Dashboard

```bash
npm run dev
```

Visit `http://localhost:5173`

## Understanding the Data

### Data Structure

Each finding in ui_demo.json has this structure:

```typescript
{
  id: string;              // Unique identifier
  title: string;           // Finding title
  description?: string;    // Detailed description
  severity: string;        // "critical" | "high" | "medium" | "low"
  riskFactor: string;      // Risk classification
  kaiStatus: string;       // "valid" | "invalid-norisk" | "ai-invalid-norisk"
  cvss?: number;           // CVSS score (0-10)
  cve?: string;            // CVE identifier
  plugin?: string;         // Scanner plugin name
  pluginFamily?: string;   // Plugin category
  port?: number | string;  // Affected port
  protocol?: string;       // Network protocol
  host?: string;           // Affected host
  discoveredAt?: string;   // ISO date
  solution?: string;       // Remediation steps
  seeAlso?: string[];      // Reference URLs
  pluginOutput?: string;   // Raw scanner output
}
```

### KaiStatus Values

The `kaiStatus` field indicates the analysis result:

- **`valid`** - Confirmed vulnerability, requires action
- **`invalid-norisk`** - False positive or no actual risk
- **`ai-invalid-norisk`** - AI flagged as false positive

### Filter Modes

The dashboard provides three view modes:

#### 1. All Findings

```typescript
mode: 'all';
// Shows: Everything
// Use: Auditing, verification
```

#### 2. Analysis Mode

```typescript
mode: 'analysis';
// Excludes: invalid-norisk
// Shows: valid + ai-invalid-norisk
// Use: Focus on potentially actionable findings
```

#### 3. AI Analysis Mode

```typescript
mode: 'ai-analysis';
// Excludes: invalid-norisk + ai-invalid-norisk
// Shows: Only 'valid' findings
// Use: High-confidence actionable findings
```

## Using the Dashboard

### 1. Initial View

When you first load the dashboard:

- ✅ **Summary loads instantly** (< 5KB)
- ✅ **Charts render immediately** (from summary)
- ✅ **KPI cards show totals**
- ✅ **Theme toggle** available in header (sun/moon icon)
- ⏳ First shard loads in background

### 2. Filter Modes

Click the mode pills at the top:

```
┌────────────────────────────────────────────────────┐
│ View Mode:  [All Findings] [Analysis] [AI Analysis]│
│             Show all findings                       │
└────────────────────────────────────────────────────┘
```

- Click **Analysis** to hide invalid/no-risk findings
- Click **AI Analysis** for AI-curated high-confidence findings

### 3. Search & Filter

```
┌─────────────────────────────────────────┐
│ Search: [____________________________] │
│ ┌─────────────────────────────────────┐ │
│ │ 💡 Search by title, ID, or CVE...   │ │
│ │ 📄 Vulnerability Title Example      │ │
│ │ 🔍 VULN-12345                       │ │
│ │ 🛡️ CVE-2024-12345                  │ │
│ └─────────────────────────────────────┘ │
│                                         │
│ Severity: [Critical] [High] [Medium]   │
│ Status:   [valid] [invalid-norisk]     │
│ Risk:     [SQL Injection] [XSS]        │
└─────────────────────────────────────────┘
```

- **Search with suggestions**: Type 2+ characters to see autocomplete dropdown
  - Shows matching titles, IDs, and CVEs
  - Use ↑↓ arrow keys to navigate
  - Press Enter to select or click with mouse
  - Press Escape to close suggestions
- Type in search box to filter by title/description/ID/CVE
- Click severity buttons to filter by criticality
- Select kai status to show specific analysis results
- Choose risk factors to focus on specific vulnerabilities

### 4. Export Filtered Data

```
┌──────────────────────────┐
│ ⬇ Export (12,345) ▼     │
├──────────────────────────┤
│ Export as JSON           │
│ Export as NDJSON         │
│ Export as CSV            │
└──────────────────────────┘
```

- Click **Export** button (shows count of filtered items)
- Choose format:
  - **JSON** - Standard, human-readable
  - **NDJSON** - Newline-delimited, streaming-friendly
  - **CSV** - For Excel/spreadsheets

Export includes **only the currently filtered data**.

### 5. Theme Toggle

- Click the **sun/moon icon** in the header to toggle between light and dark themes
- Theme preference is saved to localStorage and persists across sessions
- All components are theme-aware with CSS variables

### 6. Mobile Navigation

On tablet and smaller screens:

- **Hamburger menu** appears in the header
- Tap to open/close navigation menu
- Menu slides in smoothly from the right
- Navigation links available in mobile menu

### 7. Vulnerability Details

- Click any vulnerability card to open a **drawer** with quick preview
- Click **"View Full Details"** in the drawer to navigate to full detail page
- Detail page automatically searches all 14 shards if vulnerability isn't in loaded ones
- Supports both ID and CVE-based lookups

## Performance Tips

### For Large Datasets (1M+ findings)

1. **Use Analysis Mode**
   - Reduces data by ~50-70%
   - Focuses on actionable items

2. **Apply Severity Filters**
   - Filter to Critical + High only
   - Reduces processing time

3. **Paginate Results**
   - Load 1 shard at a time
   - Implemented automatically

### Exporting Large Filtered Sets

```typescript
// For exports > 100k items
// The system automatically uses streaming export
// This prevents browser memory issues
```

## Troubleshooting

### "File not found: ui_demo.json"

**Solution:** Download the file first:

```bash
# Download from GitHub
git clone https://github.com/chanduusc/Ui-Demo-Data.git
cp Ui-Demo-Data/ui_demo.json .
```

### "Out of memory" during preprocessing

**Solution:** Use smaller shard size:

```bash
npm run preprocess:large -- --shard-size 25000
```

### Dashboard loads slowly

**Check:**

1. Are shards too large? (should be ~10-15MB each)
2. Is network throttled? (check DevTools Network tab)
3. Too many findings loaded? (filter more aggressively)

**Fix:**

```bash
# Re-preprocess with smaller shards
npm run preprocess:large -- --shard-size 30000
```

### Charts not showing data

**Check:**

1. Did preprocessing complete successfully?
2. Is `summary.json` present in `public/`?
3. Is `timeline.json` generated?

**Fix:**

```bash
# Re-run preprocessing
npm run preprocess:large -- --input ui_demo.json
```

### Export button doesn't work

**Check:**

1. Browser pop-up blocker (might block download)
2. Disk space (CSV exports can be large)
3. File permissions

## Advanced Usage

### Custom Data Location

Update `src/data/fetchers.ts`:

```typescript
const BASE_URL = import.meta.env.VITE_DATA_URL || '/';

export async function fetchSummary(): Promise<Summary> {
  const response = await fetch(`${BASE_URL}summary.json`);
  // ...
}
```

Then set environment variable:

```bash
VITE_DATA_URL=https://cdn.example.com/data npm run dev
```

### Hosting Shards on CDN

```bash
# Upload to S3/CDN
aws s3 sync public/shards s3://my-bucket/shards --acl public-read

# Update BASE_URL
VITE_DATA_URL=https://d123456.cloudfront.net/
```

### Adding Custom Fields

1. Update schema in `src/types/uiDemo.ts`:

```typescript
export const UIFindingSchema = z.object({
  // ... existing fields
  customField: z.string().optional(),
});
```

2. Update preprocessing script to index new field
3. Add filter UI for new field

## Data Size Reference

| Dataset Size | Shard Size | Shards | Load Time | Memory |
| ------------ | ---------- | ------ | --------- | ------ |
| 100k items   | 50k        | 2      | < 1s      | ~30MB  |
| 500k items   | 50k        | 10     | < 2s      | ~50MB  |
| 1M items     | 50k        | 20     | < 3s      | ~80MB  |
| 5M items     | 50k        | 14     | < 5s      | ~150MB |

> **Note:** Load time is for initial summary + first shard. Additional shards load on-demand.

## Next Steps

1. ✅ **Download ui_demo.json**
2. ✅ **Run preprocessing**
3. ✅ **Start dashboard**
4. 📊 **Explore the data**
5. 🔍 **Apply filters**
6. 💾 **Export findings**

## Support

For issues or questions:

- Check [ARCHITECTURE.md](./ARCHITECTURE.md) for technical details
- Review [README.md](./README.md) for general setup
- Search existing GitHub issues
- Create a new issue with:
  - Error message
  - Data size
  - Steps to reproduce

---

**Ready to analyze your vulnerabilities!** 🚀
