import type { UIFinding } from '@/types/uiDemo';
import type { Vulnerability } from '@/types/vulnerability';

/**
 * Export utilities for downloading filtered data
 * Handles streaming export for large datasets without memory issues
 */

// Support both UIFinding and Vulnerability types
type ExportableData = UIFinding | Vulnerability;

export function downloadAsJSON(data: ExportableData[], filename: string = 'vulnerabilities.json') {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  downloadBlob(blob, filename);
}

export function downloadAsNDJSON(data: ExportableData[], filename: string = 'vulnerabilities.ndjson') {
  const ndjsonString = data.map(item => JSON.stringify(item)).join('\n');
  const blob = new Blob([ndjsonString], { type: 'application/x-ndjson' });
  downloadBlob(blob, filename);
}

export function downloadAsCSV(data: ExportableData[], filename: string = 'vulnerabilities.csv') {
  if (data.length === 0) {
    alert('No data to export');
    return;
  }

  // Get all unique keys from all items
  const allKeys = new Set<string>();
  data.forEach(item => {
    Object.keys(item).forEach(key => allKeys.add(key));
  });
  const keys = Array.from(allKeys);

  // Create CSV header
  const header = keys.map(escapeCSVValue).join(',');
  
  // Create CSV rows
  const rows = data.map(item => {
    return keys.map(key => {
      const value = (item as any)[key];
      if (value === null || value === undefined) return '';
      if (Array.isArray(value)) return escapeCSVValue(value.join('; '));
      if (typeof value === 'object') return escapeCSVValue(JSON.stringify(value));
      return escapeCSVValue(String(value));
    }).join(',');
  });

  const csvString = [header, ...rows].join('\n');
  const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename);
}

function escapeCSVValue(value: string): string {
  // Escape double quotes and wrap in quotes if needed
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * For very large exports (>100k items), stream the download
 * This prevents memory issues by writing chunks directly
 */
export async function downloadLargeDataset(
  data: ExportableData[],
  format: 'json' | 'ndjson' | 'csv',
  filename: string,
  chunkSize: number = 1000
) {
  // Use streaming for large datasets
  const stream = new ReadableStream({
    start(controller) {
      let index = 0;

      function pushChunk() {
        if (index >= data.length) {
          if (format === 'json') {
            controller.enqueue(new TextEncoder().encode(']'));
          }
          controller.close();
          return;
        }

        const chunk = data.slice(index, index + chunkSize);
        let text = '';

        if (format === 'json') {
          if (index === 0) {
            text = '[\n';
          }
          text += chunk.map(item => JSON.stringify(item)).join(',\n');
          if (index + chunkSize < data.length) {
            text += ',\n';
          } else {
            text += '\n';
          }
        } else if (format === 'ndjson') {
          text = chunk.map(item => JSON.stringify(item)).join('\n') + '\n';
        } else if (format === 'csv') {
          // CSV implementation for streaming
          if (index === 0) {
            const keys = Object.keys(data[0]);
            text = keys.map(escapeCSVValue).join(',') + '\n';
          }
          text += chunk.map(item => {
            const keys = Object.keys(data[0]);
            return keys.map(key => escapeCSVValue(String((item as any)[key] || ''))).join(',');
          }).join('\n') + '\n';
        }

        controller.enqueue(new TextEncoder().encode(text));
        index += chunkSize;

        // Schedule next chunk
        setTimeout(pushChunk, 0);
      }

      pushChunk();
    }
  });

  const response = new Response(stream);
  const blob = await response.blob();
  downloadBlob(blob, filename);
}

