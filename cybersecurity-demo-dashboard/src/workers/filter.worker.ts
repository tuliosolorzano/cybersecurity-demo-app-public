/**
 * Web Worker for client-side filtering of large datasets
 * 
 * This worker handles filtering operations in a separate thread
 * to keep the UI responsive when dealing with large amounts of data
 */

import type { Vulnerability } from '../types/vulnerability';

interface FilterMessage {
  type: 'filter';
  data: Vulnerability[];
  filters: {
    search?: string;
    severity?: string[];
    status?: string[];
  };
}

interface FilterResult {
  type: 'result';
  data: Vulnerability[];
  count: number;
}

self.onmessage = (event: MessageEvent<FilterMessage>) => {
  const { type, data, filters } = event.data;

  if (type === 'filter') {
    let result = data;

    // Apply search filter
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter((v) =>
        v.title?.toLowerCase().includes(searchLower) ||
        v.id?.toLowerCase().includes(searchLower) ||
        v.description?.toLowerCase().includes(searchLower)
      );
    }

    // Apply severity filter
    if (filters.severity && filters.severity.length > 0) {
      result = result.filter((v) => filters.severity!.includes(v.severity));
    }

    // Apply status filter
    if (filters.status && filters.status.length > 0) {
      result = result.filter((v) => filters.status!.includes(v.status));
    }

    const response: FilterResult = {
      type: 'result',
      data: result,
      count: result.length,
    };

    self.postMessage(response);
  }
};

export {};

