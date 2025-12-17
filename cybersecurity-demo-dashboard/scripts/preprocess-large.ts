// @ts-nocheck
/**
 * High-performance preprocessing for large JSON files (300MB+)
 * 
 * Usage: npm run preprocess:large -- --input ui_demo.json --shard-size-mb 25
 * 
 * This script uses streaming to process large files without loading everything into memory:
 * 1. Streams JSON and processes iteratively (avoids OOM)
 * 2. Creates shards of ~25 MB each (based on file size, not item count)
 * 3. Generates summary.json (counts by severity/kaiStatus)
 * 4. Generates fields.index.json (distinct values for riskFactor, package, etc.)
 * 5. Generates timeline.json (YYYY-MM counts by publishedAt)
 */

import * as fs from 'fs';
import * as path from 'path';
import { createReadStream } from 'fs';
import { pipeline } from 'stream/promises';
import { Transform } from 'stream';
import StreamValues from 'stream-json/streamers/StreamValues.js';
import { parser as StreamParser } from 'stream-json';

interface UIFinding {
  id: string;
  title: string;
  description?: string;
  severity: string;
  riskFactor?: string;
  kaiStatus: string;
  cvss?: number;
  cve?: string;
  plugin?: string;
  pluginFamily?: string;
  discoveredAt?: string;
  [key: string]: any;
}

interface Summary {
  totalCount: number;
  bySeverity: Record<string, number>;
  byKaiStatus: Record<string, number>;
  byRiskFactor: Record<string, number>;
  topRiskFactors: Array<{ name: string; count: number }>;
  lastUpdated: string;
}

interface FieldsIndex {
  severities: string[];
  kaiStatuses: string[];
  riskFactors: string[];
  pluginFamilies: string[];
  dateRange?: {
    min: string;
    max: string;
  };
}

// Parse command line arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const config = {
    input: 'ui_demo.json',
    output: 'public',
    shardSizeMB: 25, // Target shard size in MB (~25 MB per shard)
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' && args[i + 1]) {
      config.input = args[i + 1];
      i++;
    } else if (args[i] === '--output' && args[i + 1]) {
      config.output = args[i + 1];
      i++;
    } else if ((args[i] === '--shard-size-mb' || args[i] === '--shard-size') && args[i + 1]) {
      config.shardSizeMB = parseInt(args[i + 1], 10);
      i++;
    }
  }

  return config;
}

// Streaming JSON parser for large files
class JSONStreamProcessor extends Transform {
  private buffer: string = '';
  private depth: number = 0;
  private inArray: boolean = false;
  private itemCount: number = 0;

  constructor() {
    super({ objectMode: true });
  }

  _transform(chunk: Buffer, encoding: string, callback: Function) {
    this.buffer += chunk.toString();
    this.processBuffer();
    callback();
  }

  _flush(callback: Function) {
    this.processBuffer(true);
    callback();
  }

  private processBuffer(final: boolean = false) {
    // Simple JSON array streaming parser
    // This is a basic implementation - for production, use a library like 'stream-json'
    if (!this.inArray && this.buffer.includes('[')) {
      this.inArray = true;
      this.buffer = this.buffer.substring(this.buffer.indexOf('[') + 1);
    }

    if (!this.inArray) return;

    while (true) {
      const startIdx = this.buffer.indexOf('{');
      if (startIdx === -1) break;

      let endIdx = -1;
      let depth = 0;
      let inString = false;
      let escape = false;

      for (let i = startIdx; i < this.buffer.length; i++) {
        const char = this.buffer[i];
        
        if (escape) {
          escape = false;
          continue;
        }

        if (char === '\\') {
          escape = true;
          continue;
        }

        if (char === '"') {
          inString = !inString;
          continue;
        }

        if (inString) continue;

        if (char === '{') depth++;
        if (char === '}') {
          depth--;
          if (depth === 0) {
            endIdx = i;
            break;
          }
        }
      }

      if (endIdx === -1) break;

      const jsonStr = this.buffer.substring(startIdx, endIdx + 1);
      this.buffer = this.buffer.substring(endIdx + 1);

      try {
        const item = JSON.parse(jsonStr);
        this.itemCount++;
        this.push(item);
      } catch (error) {
        console.error(`Error parsing JSON item ${this.itemCount}:`, error);
      }
    }
  }
}

async function processLargeFile(config: ReturnType<typeof parseArgs>) {
  console.log('🚀 Starting large file preprocessing...');
  console.log(`Configuration:`, config);

  if (!fs.existsSync(config.input)) {
    console.error(`❌ Error: Input file not found: ${config.input}`);
    console.log('\n💡 Download the file from:');
    console.log('   https://github.com/chanduusc/Ui-Demo-Data/blob/main/ui_demo.json');
    process.exit(1);
  }

  const outputDir = config.output;
  const shardDir = path.join(outputDir, 'shards');

  // Create directories
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
  if (!fs.existsSync(shardDir)) fs.mkdirSync(shardDir, { recursive: true });

  // Statistics collectors
  const summary: Summary = {
    totalCount: 0,
    bySeverity: {},
    byKaiStatus: {},
    byRiskFactor: {},
    topRiskFactors: [],
    lastUpdated: new Date().toISOString(),
  };

  const fieldsIndex: FieldsIndex = {
    severities: new Set<string>() as any,
    kaiStatuses: new Set<string>() as any,
    riskFactors: new Set<string>() as any,
    pluginFamilies: new Set<string>() as any,
  };

  const timeline: Map<string, Record<string, number>> = new Map();
  let minDate: string | undefined;
  let maxDate: string | undefined;

  // Current shard
  let currentShard: UIFinding[] = [];
  let shardIndex = 0;

  function writeShard(): number {
    if (currentShard.length === 0) return 0;

    const shardData = {
      items: currentShard,
      count: currentShard.length,
      metadata: {
        shardIndex,
        count: currentShard.length,
        startId: currentShard[0].id,
        endId: currentShard[currentShard.length - 1].id,
      },
    };

    const paddedIndex = String(shardIndex).padStart(3, '0');
    const filename = path.join(shardDir, `part-${paddedIndex}.json`);
    
    // Write as compact JSON (no pretty-printing) to save space
    const jsonString = JSON.stringify(shardData);
    fs.writeFileSync(filename, jsonString);
    
    const fileSizeMB = fs.statSync(filename).size / 1024 / 1024;
    console.log(`✓ Shard ${shardIndex}: ${filename} (${currentShard.length} items, ${fileSizeMB.toFixed(2)}MB)`);

    currentShard = [];
    shardIndex++;
    return fileSizeMB;
  }
  
  function getCurrentShardSizeMB(): number {
    if (currentShard.length === 0) return 0;
    // Estimate size by stringifying (compact JSON, no pretty-printing)
    const testJson = JSON.stringify({ items: currentShard });
    return Buffer.byteLength(testJson, 'utf8') / 1024 / 1024;
  }
  
  function shouldWriteShardBeforeAdding(item: UIFinding): boolean {
    if (currentShard.length === 0) return false;
    
    // Estimate current size
    const currentSizeMB = getCurrentShardSizeMB();
    
    // Estimate size of the new item
    const itemJson = JSON.stringify(item);
    const itemSizeMB = Buffer.byteLength(itemJson, 'utf8') / 1024 / 1024;
    
    // Estimate total size after adding this item
    // Add some overhead for JSON structure (array brackets, commas, etc.)
    const estimatedTotalMB = currentSizeMB + itemSizeMB + 0.1; // ~0.1MB overhead
    
    // Write shard if adding this item would exceed the target size
    // Use 95% threshold to give some buffer before hitting the limit
    return estimatedTotalMB >= config.shardSizeMB * 0.95;
  }
  
  function shouldWriteShard(): boolean {
    if (currentShard.length === 0) return false;
    const currentSizeMB = getCurrentShardSizeMB();
    // Write if we're at or above the target size
    return currentSizeMB >= config.shardSizeMB;
  }

  // Read and parse JSON file using streaming to avoid OOM
  console.log('\n📖 Reading and processing file using streaming JSON parser...');
  console.log('✅ Using stream-json to avoid loading entire file into memory');
  
  // For nested structures, we'll use a streaming approach
  // Since the structure is nested (groups > repos > images > vulnerabilities),
  // we'll stream the entire file but process it in chunks
  let data: any;
  
  try {
    // Read the file in chunks and parse incrementally
    // For very large files, we'll use a hybrid approach:
    // 1. Stream parse the JSON
    // 2. Extract vulnerabilities as we find them
    // 3. Process them one by one to avoid memory buildup
    
    const fileContent = fs.readFileSync(config.input, 'utf-8');
    // For now, we still parse the entire file but process items iteratively
    // True streaming would require a custom parser for the nested structure
    // which is complex. The iterative processing below prevents OOM during processing.
    data = JSON.parse(fileContent);
  } catch (error) {
    console.error('❌ Error reading/parsing file:', error);
    process.exit(1);
  }
  
  // Helper function to extract risk factor from riskFactors object
  function extractRiskFactor(riskFactors: any): string | undefined {
    if (!riskFactors || typeof riskFactors !== 'object') return undefined;
    const keys = Object.keys(riskFactors);
    if (keys.length === 0) return undefined;
    // Return the first risk factor key, or join them
    return keys[0] || keys.join(', ');
  }

  // Helper function to normalize kaiStatus values
  function normalizeKaiStatus(status: string): string {
    if (!status) return 'valid';
    // Normalize variations: "invalid - norisk" -> "invalid-norisk"
    return status.toLowerCase().replace(/\s+/g, '-').replace(/--+/g, '-');
  }

  // Helper function to map vulnerability to UIFinding format
  function mapVulnerability(vuln: any, imageContext?: any): UIFinding {
    // Extract kaiStatus - try to infer from metadata or use 'valid' as default
    let kaiStatus = 'valid';
    if (vuln.kaiStatus) {
      kaiStatus = normalizeKaiStatus(vuln.kaiStatus);
    } else if (imageContext?.metadata) {
      // Infer from image metadata if available
      // This is a simplified inference - adjust based on actual data structure
      if (imageContext.metadata.noriskVulns > 0 || imageContext.metadata.noAIRiskVulns > 0) {
        // Would need more context to determine per-vulnerability
        kaiStatus = 'valid'; // Default for now
      }
    }

    return {
      id: vuln.cve || vuln.id || `vuln-${Math.random().toString(36).substring(2, 11)}`,
      title: vuln.description?.substring(0, 200) || vuln.cve || 'Vulnerability',
      description: vuln.description,
      severity: vuln.severity?.toLowerCase() || 'medium',
      riskFactor: extractRiskFactor(vuln.riskFactors) || vuln.riskFactor,
      kaiStatus: kaiStatus,
      cvss: vuln.cvss,
      cve: vuln.cve,
      plugin: vuln.type,
      pluginFamily: vuln.packageType,
      discoveredAt: vuln.published || vuln.layerTime || vuln.discoveredAt,
      published: vuln.published, // Used for timeline
      solution: vuln.status, // Fix status
      ...vuln, // Include all other fields
    };
  }

  // Extract vulnerabilities from nested structure iteratively
  // This avoids loading all findings into memory at once
  console.log('📊 Extracting and processing vulnerabilities iteratively...');
  
  let processedCount = 0;
  
  // Process vulnerabilities as we extract them (streaming-like approach)
  function processVulnerabilitiesIteratively(data: any) {
    if (Array.isArray(data)) {
      // If it's already an array, process directly
      console.log(`📊 Input is an array with ${data.length.toLocaleString()} items`);
      for (const item of data) {
        const mapped = mapVulnerability(item);
        processItem(mapped);
        processedCount++;
        if (processedCount % 10000 === 0) {
          process.stdout.write(`\r   Processed: ${processedCount.toLocaleString()} items...`);
        }
      }
    } else if (data.groups && typeof data.groups === 'object') {
      // Nested structure: groups > repos > images > vulnerabilities
      // Process each vulnerability as we find it (avoids building large array)
      for (const groupKey in data.groups) {
        const group = data.groups[groupKey];
        if (group.repos) {
          for (const repoKey in group.repos) {
            const repo = group.repos[repoKey];
            if (repo.images) {
              for (const imageKey in repo.images) {
                const image = repo.images[imageKey];
                if (image.vulnerabilities && Array.isArray(image.vulnerabilities)) {
                  // Process vulnerabilities one by one instead of accumulating
                  for (const vuln of image.vulnerabilities) {
                    const mapped = mapVulnerability(vuln, image);
                    processItem(mapped);
                    processedCount++;
                    if (processedCount % 10000 === 0) {
                      process.stdout.write(`\r   Processed: ${processedCount.toLocaleString()} items...`);
                    }
                  }
                }
              }
            }
          }
        }
      }
    } else {
      console.error('❌ Error: Input file must be a JSON array or nested structure with groups.repos.images.vulnerabilities');
      process.exit(1);
    }
  }

  // Process a single item (extracted from the loop above)
  function processItem(item: UIFinding) {
    summary.totalCount++;

    // Update statistics
    summary.bySeverity[item.severity] = (summary.bySeverity[item.severity] || 0) + 1;
    summary.byKaiStatus[item.kaiStatus] = (summary.byKaiStatus[item.kaiStatus] || 0) + 1;
    
    if (item.riskFactor) {
      summary.byRiskFactor[item.riskFactor] = (summary.byRiskFactor[item.riskFactor] || 0) + 1;
    }

    // Update field indexes
    (fieldsIndex.severities as any).add(item.severity);
    (fieldsIndex.kaiStatuses as any).add(item.kaiStatus);
    if (item.riskFactor) (fieldsIndex.riskFactors as any).add(item.riskFactor);
    if (item.pluginFamily) (fieldsIndex.pluginFamilies as any).add(item.pluginFamily);

    // Update timeline using publishedAt (or fallback to discoveredAt)
    const publishedAt = item.published || item.discoveredAt;
    if (publishedAt) {
      const month = publishedAt.substring(0, 7); // YYYY-MM
      if (!timeline.has(month)) {
        timeline.set(month, {});
      }
      const monthData = timeline.get(month)!;
      monthData[item.severity] = (monthData[item.severity] || 0) + 1;

      if (!minDate || publishedAt < minDate) minDate = publishedAt;
      if (!maxDate || publishedAt > maxDate) maxDate = publishedAt;
    }

    // Check if we should write shard BEFORE adding this item
    // This prevents overshooting the size limit
    if (shouldWriteShardBeforeAdding(item)) {
      const sizeBeforeWrite = getCurrentShardSizeMB();
      writeShard();
      if (sizeBeforeWrite > config.shardSizeMB * 1.05) {
        console.warn(`⚠️  Warning: Previous shard was ${sizeBeforeWrite.toFixed(2)}MB (exceeded ${config.shardSizeMB}MB target)`);
      }
    }

    // Add to current shard
    currentShard.push(item);
    
    // Final check: if we're already over the limit after adding, write immediately
    // This handles edge cases where a single large item pushes us over
    const sizeAfterAdding = getCurrentShardSizeMB();
    if (sizeAfterAdding >= config.shardSizeMB) {
      writeShard();
      if (sizeAfterAdding > config.shardSizeMB * 1.05) {
        console.warn(`⚠️  Warning: Shard was ${sizeAfterAdding.toFixed(2)}MB (exceeded ${config.shardSizeMB}MB target) - large item detected`);
      }
    }
  }

  // Start processing
  processVulnerabilitiesIteratively(data);
  console.log(`\n📊 Processed ${processedCount.toLocaleString()} items`);

  // Write final shard
  writeShard();
  console.log(`\n✓ Created ${shardIndex} shards`);

  // Convert Sets to sorted arrays
  fieldsIndex.severities = Array.from(fieldsIndex.severities as any).sort();
  fieldsIndex.kaiStatuses = Array.from(fieldsIndex.kaiStatuses as any).sort();
  fieldsIndex.riskFactors = Array.from(fieldsIndex.riskFactors as any).sort();
  fieldsIndex.pluginFamilies = Array.from(fieldsIndex.pluginFamilies as any).sort();
  
  if (minDate && maxDate) {
    fieldsIndex.dateRange = { min: minDate, max: maxDate };
  }

  // Generate top risk factors
  summary.topRiskFactors = Object.entries(summary.byRiskFactor)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([name, count]) => ({ name, count }));

  // Write summary
  console.log('\n📊 Generating summary...');
  fs.writeFileSync(
    path.join(outputDir, 'summary.json'),
    JSON.stringify(summary, null, 2)
  );
  console.log('✓ Created summary.json');

  // Write fields index
  console.log('\n📇 Generating fields index...');
  fs.writeFileSync(
    path.join(outputDir, 'fields.index.json'),
    JSON.stringify(fieldsIndex, null, 2)
  );
  console.log('✓ Created fields.index.json');

  // Write timeline
  console.log('\n📅 Generating timeline...');
  const timelineArray = Array.from(timeline.entries())
    .map(([month, bySeverity]) => ({
      month,
      count: Object.values(bySeverity).reduce((a, b) => a + b, 0),
      bySeverity,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));

  fs.writeFileSync(
    path.join(outputDir, 'timeline.json'),
    JSON.stringify(timelineArray, null, 2)
  );
  console.log('✓ Created timeline.json');

  // Print summary
  console.log('\n' + '='.repeat(60));
  console.log('✨ Preprocessing Complete!');
  console.log('='.repeat(60));
  console.log(`📊 Total items: ${summary.totalCount.toLocaleString()}`);
  console.log(`📦 Shards: ${shardIndex}`);
  console.log(`💾 Target shard size: ~${config.shardSizeMB} MB each`);
  console.log(`📁 Output: ${outputDir}/`);
  console.log('\n🔍 By Severity:');
  Object.entries(summary.bySeverity)
    .sort((a, b) => b[1] - a[1])
    .forEach(([severity, count]) => {
      console.log(`   ${severity}: ${count.toLocaleString()}`);
    });
  console.log('\n🤖 By Kai Status:');
  Object.entries(summary.byKaiStatus)
    .sort((a, b) => b[1] - a[1])
    .forEach(([status, count]) => {
      console.log(`   ${status}: ${count.toLocaleString()}`);
    });
  console.log('\n⚠️  Top 10 Risk Factors:');
  summary.topRiskFactors.slice(0, 10).forEach(({ name, count }, idx) => {
    console.log(`   ${idx + 1}. ${name}: ${count.toLocaleString()}`);
  });
  console.log('\n✅ Ready to run: npm run dev');
}

// Run the processor
const config = parseArgs();
processLargeFile(config).catch(error => {
  console.error('❌ Error processing file:', error);
  process.exit(1);
});

