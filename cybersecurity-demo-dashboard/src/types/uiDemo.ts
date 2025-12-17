import { z } from 'zod';

/**
 * Schema for the ui_demo.json data structure
 * This represents cybersecurity findings with AI analysis
 */
export const UIFindingSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  severity: z.string(), // e.g., "critical", "high", "medium", "low"
  riskFactor: z.string().optional(), // Top risk factors for analysis
  kaiStatus: z.string(), // e.g., "valid", "invalid-norisk", "ai-invalid-norisk"
  cvss: z.number().optional(),
  cve: z.string().optional(),
  plugin: z.string().optional(),
  pluginFamily: z.string().optional(),
  port: z.union([z.number(), z.string()]).optional(),
  protocol: z.string().optional(),
  host: z.string().optional(),
  discoveredAt: z.string().optional(),
  solution: z.string().optional(),
  seeAlso: z.array(z.string()).optional(),
  pluginOutput: z.string().optional(),
}).passthrough(); // Allow additional fields from the dataset

export const SummarySchema = z.object({
  totalCount: z.number(),
  bySeverity: z.record(z.string(), z.number()),
  byKaiStatus: z.record(z.string(), z.number()),
  byRiskFactor: z.record(z.string(), z.number()),
  topRiskFactors: z.array(z.object({
    name: z.string(),
    count: z.number(),
  })).optional(),
  lastUpdated: z.string(),
});

export const FieldsIndexSchema = z.object({
  severities: z.array(z.string()),
  kaiStatuses: z.array(z.string()),
  riskFactors: z.array(z.string()),
  pluginFamilies: z.array(z.string()).optional(),
  dateRange: z.object({
    min: z.string(),
    max: z.string(),
  }).optional(),
});

export const TimelineDataSchema = z.array(z.object({
  month: z.string(), // YYYY-MM format
  count: z.number(),
  bySeverity: z.record(z.string(), z.number()).optional(),
}));

// TypeScript types
export type UIFinding = z.infer<typeof UIFindingSchema>;
export type Summary = z.infer<typeof SummarySchema>;
export type FieldsIndex = z.infer<typeof FieldsIndexSchema>;
export type TimelineData = z.infer<typeof TimelineDataSchema>;

// Shard metadata
export interface ShardMetadata {
  shardIndex: number;
  count: number;
  startId: string;
  endId: string;
}

export interface Shard {
  items: UIFinding[];
  count: number;
  metadata: ShardMetadata;
}

// Filter modes
export type FilterMode = 'all' | 'analysis' | 'ai-analysis';

export interface FilterModeConfig {
  mode: FilterMode;
  label: string;
  description: string;
  excludeKaiStatus: string[];
}

export const FILTER_MODES: Record<FilterMode, FilterModeConfig> = {
  'all': {
    mode: 'all',
    label: 'All Findings',
    description: 'Show all findings',
    excludeKaiStatus: [],
  },
  'analysis': {
    mode: 'analysis',
    label: 'Analysis',
    description: 'Hide invalid & no-risk findings',
    // Exclude both variations: "invalid - norisk" (with space) and "invalid-norisk" (normalized)
    excludeKaiStatus: ['invalid - norisk', 'invalid-norisk'],
  },
  'ai-analysis': {
    mode: 'ai-analysis',
    label: 'AI Analysis',
    description: 'Hide AI-flagged invalid & no-risk findings',
    // Exclude both variations of invalid-norisk plus ai-invalid-norisk
    excludeKaiStatus: ['ai-invalid-norisk', 'invalid - norisk', 'invalid-norisk'],
  },
};

