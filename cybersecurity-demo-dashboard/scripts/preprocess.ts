/**
 * Preprocessing script to convert large JSON data into shards
 * 
 * Usage: npm run preprocess -- --input data.json --shard-size 1000
 * 
 * This script reads a large JSON file of vulnerabilities and:
 * 1. Splits them into manageable shards (part-000.json, part-001.json, etc.)
 * 2. Generates a summary.json with aggregate statistics
 * 3. Creates fields.index.json with unique field values
 * 4. Optionally creates timeline.json for time-series data
 */

import * as fs from 'fs';
import * as path from 'path';

interface Vulnerability {
  id: string;
  title: string;
  description?: string;
  severity: string;
  status: string;
  cvss?: number;
  cve?: string;
  discoveredAt?: string;
  updatedAt?: string;
  affectedSystems?: string[];
  recommendation?: string;
}

interface Summary {
  totalCount: number;
  bySeverity: Record<string, number>;
  byStatus: Record<string, number>;
  lastUpdated: string;
}

interface FieldsIndex {
  severities: string[];
  statuses: string[];
  dateRange?: {
    min: string;
    max: string;
  };
}

// Parse command line arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const config = {
    input: 'data.json',
    output: 'public',
    shardSize: 1000,
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' && args[i + 1]) {
      config.input = args[i + 1];
      i++;
    } else if (args[i] === '--output' && args[i + 1]) {
      config.output = args[i + 1];
      i++;
    } else if (args[i] === '--shard-size' && args[i + 1]) {
      config.shardSize = parseInt(args[i + 1], 10);
      i++;
    }
  }

  return config;
}

function createShards(data: Vulnerability[], shardSize: number, outputDir: string) {
  const shardDir = path.join(outputDir, 'shards');
  
  // Create shards directory if it doesn't exist
  if (!fs.existsSync(shardDir)) {
    fs.mkdirSync(shardDir, { recursive: true });
  }

  const shardCount = Math.ceil(data.length / shardSize);
  
  for (let i = 0; i < shardCount; i++) {
    const start = i * shardSize;
    const end = Math.min(start + shardSize, data.length);
    const shard = data.slice(start, end);
    
    const shardData = {
      items: shard,
      count: shard.length,
    };
    
    const paddedIndex = String(i).padStart(3, '0');
    const filename = path.join(shardDir, `part-${paddedIndex}.json`);
    
    fs.writeFileSync(filename, JSON.stringify(shardData, null, 2));
    console.log(`Created shard ${i + 1}/${shardCount}: ${filename} (${shard.length} items)`);
  }

  return shardCount;
}

function generateSummary(data: Vulnerability[]): Summary {
  const summary: Summary = {
    totalCount: data.length,
    bySeverity: {},
    byStatus: {},
    lastUpdated: new Date().toISOString(),
  };

  data.forEach((item) => {
    // Count by severity
    summary.bySeverity[item.severity] = (summary.bySeverity[item.severity] || 0) + 1;
    
    // Count by status
    summary.byStatus[item.status] = (summary.byStatus[item.status] || 0) + 1;
  });

  return summary;
}

function generateFieldsIndex(data: Vulnerability[]): FieldsIndex {
  const severities = new Set<string>();
  const statuses = new Set<string>();
  let minDate: string | undefined;
  let maxDate: string | undefined;

  data.forEach((item) => {
    severities.add(item.severity);
    statuses.add(item.status);
    
    if (item.discoveredAt) {
      if (!minDate || item.discoveredAt < minDate) {
        minDate = item.discoveredAt;
      }
      if (!maxDate || item.discoveredAt > maxDate) {
        maxDate = item.discoveredAt;
      }
    }
  });

  const index: FieldsIndex = {
    severities: Array.from(severities).sort(),
    statuses: Array.from(statuses).sort(),
  };

  if (minDate && maxDate) {
    index.dateRange = { min: minDate, max: maxDate };
  }

  return index;
}

function main() {
  const config = parseArgs();

  console.log('Configuration:', config);

  // Read input file
  if (!fs.existsSync(config.input)) {
    console.error(`Error: Input file not found: ${config.input}`);
    console.log('\nTo get started, create a sample data file or use the sample script:');
    console.log('  npm run sample');
    process.exit(1);
  }

  console.log(`Reading ${config.input}...`);
  const rawData = fs.readFileSync(config.input, 'utf-8');
  const data: Vulnerability[] = JSON.parse(rawData);

  console.log(`Loaded ${data.length} vulnerabilities`);

  // Create output directory
  if (!fs.existsSync(config.output)) {
    fs.mkdirSync(config.output, { recursive: true });
  }

  // Generate shards
  console.log('\nGenerating shards...');
  const shardCount = createShards(data, config.shardSize, config.output);

  // Generate summary
  console.log('\nGenerating summary...');
  const summary = generateSummary(data);
  fs.writeFileSync(
    path.join(config.output, 'summary.json'),
    JSON.stringify(summary, null, 2)
  );
  console.log('Created summary.json');

  // Generate fields index
  console.log('\nGenerating fields index...');
  const fieldsIndex = generateFieldsIndex(data);
  fs.writeFileSync(
    path.join(config.output, 'fields.index.json'),
    JSON.stringify(fieldsIndex, null, 2)
  );
  console.log('Created fields.index.json');

  console.log('\n✓ Preprocessing complete!');
  console.log(`  Total items: ${data.length}`);
  console.log(`  Shards: ${shardCount}`);
  console.log(`  Output: ${config.output}/`);
}

main();


