import type { Summary, Vulnerability, FieldsIndex, TimelineData } from '@/types/vulnerability';
import { SummarySchema, VulnerabilitySchema, FieldsIndexSchema, TimelineDataSchema } from '@/types/vulnerability';

const BASE_URL = '/';

export async function fetchSummary(): Promise<Summary> {
  // Use cache: 'force-cache' for better performance on repeat visits
  const response = await fetch(`${BASE_URL}summary.json`, {
    cache: 'force-cache',
  });
  if (!response.ok) {
    throw new Error('Failed to fetch summary');
  }
  const data = await response.json();
  return SummarySchema.parse(data);
}

export async function fetchFieldsIndex(): Promise<FieldsIndex> {
  const response = await fetch(`${BASE_URL}fields.index.json`);
  if (!response.ok) {
    throw new Error('Failed to fetch fields index');
  }
  const data = await response.json();
  return FieldsIndexSchema.parse(data);
}

export async function fetchTimeline(): Promise<TimelineData | null> {
  try {
    // Use cache: 'force-cache' for better performance on repeat visits
    const response = await fetch(`${BASE_URL}timeline.json`, {
      cache: 'force-cache',
    });
    if (!response.ok) {
      // If timeline.json doesn't exist, return null instead of throwing
      console.warn('timeline.json not found, charts will work without timeline data');
      return null;
    }
    const data = await response.json();
    return TimelineDataSchema.parse(data);
  } catch (error) {
    // If JSON parsing fails (e.g., 404 HTML page), return null
    console.warn('Failed to load timeline.json:', error);
    return null;
  }
}

/**
 * Fetch a shard with incremental loading support
 * @param shardIndex - The shard index to fetch
 * @param limit - Optional limit on number of items to load (for initial fast load)
 * @param offset - Optional offset for pagination
 * @returns Promise with vulnerabilities array
 */
// Cache for loaded shard data to avoid re-downloading
const shardCache = new Map<number, unknown>();

export async function fetchShard(
  shardIndex: number, 
  limit?: number, 
  offset: number = 0
): Promise<Vulnerability[]> {
  const paddedIndex = String(shardIndex).padStart(3, '0');
  const url = `${BASE_URL}shards/part-${paddedIndex}.json`;
  
  console.log(`[fetchShard] Fetching shard ${shardIndex} from ${url}, limit: ${limit}, offset: ${offset}`);
  
  // Check cache first
  let data: unknown;
  if (shardCache.has(shardIndex)) {
    console.log(`[fetchShard] Using cached data for shard ${shardIndex}`);
    data = shardCache.get(shardIndex);
  } else {
    // Fetch the entire shard file (unfortunately we need to download the whole file)
    // Retry logic for network failures
    let lastError: Error | null = null;
    const maxRetries = 3;
    const retryDelay = 1000; // 1 second
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        if (attempt > 0) {
          console.log(`[fetchShard] Retry attempt ${attempt + 1}/${maxRetries} for shard ${shardIndex}...`);
          await new Promise(resolve => setTimeout(resolve, retryDelay * attempt));
        }
        
        console.log(`[fetchShard] Fetching shard ${shardIndex} from server...`);
        const response = await fetch(url, {
          // Add cache control for better reliability
          cache: 'force-cache',
        });
        
        if (!response.ok) {
          const errorText = await response.text().catch(() => 'Unknown error');
          const error = new Error(`Failed to fetch shard ${shardIndex}: ${response.status} ${response.statusText}`);
          console.error(`[fetchShard] Failed to fetch shard ${shardIndex}:`, response.status, response.statusText, errorText.substring(0, 200));
          
          // Don't retry on 404 or other client errors
          if (response.status >= 400 && response.status < 500) {
            throw error;
          }
          
          lastError = error;
          continue; // Retry on server errors (5xx) or network failures
        }
        
        // Success - break out of retry loop
        lastError = null;
    
        // Parse JSON - this will download and parse the entire file
        // For large files (82MB), this can take a few seconds
        console.log(`[fetchShard] Parsing JSON for shard ${shardIndex}...`);
        data = await response.json();
        console.log(`[fetchShard] Successfully parsed shard ${shardIndex}`);
        
        // Cache the parsed data to avoid re-downloading
        shardCache.set(shardIndex, data);
        break; // Success - exit retry loop
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        // If it's a network error and we have retries left, continue
        if (attempt < maxRetries - 1 && (lastError.message.includes('Failed to fetch') || lastError.message.includes('ERR_CONNECTION'))) {
          console.warn(`[fetchShard] Network error on attempt ${attempt + 1}, will retry...`);
          continue;
        }
        
        // Last attempt or non-network error - throw
        throw lastError;
      }
    }
    
    // If we exhausted retries, throw the last error
    if (lastError) {
      throw lastError;
    }
  }
  
  // Extract items array
  let items: unknown[] = [];
  if (Array.isArray(data)) {
    items = data;
  } else if ((data as any).items && Array.isArray((data as any).items)) {
    items = (data as any).items;
  } else {
    throw new Error('Invalid shard format');
  }
  
  // Apply pagination if limit is specified
  const paginatedItems = limit ? items.slice(offset, offset + limit) : items.slice(offset);
  console.log(`[fetchShard] Extracted ${items.length} total items, paginated to ${paginatedItems.length} items (offset: ${offset}, limit: ${limit})`);
  
  // For initial load (first 50 items), validate in smaller batches to keep UI responsive
  // For subsequent loads, validate in chunks to avoid blocking
  const batchSize = limit && limit <= 50 ? 10 : (limit && limit <= 200 ? 25 : 100); // Smaller batches for initial load
  const validated: Vulnerability[] = [];
  
  console.log(`[fetchShard] Validating ${paginatedItems.length} items in batches of ${batchSize}...`);
  for (let i = 0; i < paginatedItems.length; i += batchSize) {
    const batch = paginatedItems.slice(i, i + batchSize);
    try {
      const validatedBatch = batch.map((item: unknown) => VulnerabilitySchema.parse(item));
      validated.push(...validatedBatch);
    } catch (error) {
      console.error(`[fetchShard] Error validating batch at index ${i}:`, error);
      // Continue with other items even if one fails
    }
    
    // Yield to main thread every batch to keep UI responsive
    if (i + batchSize < paginatedItems.length) {
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }
  
  console.log(`[fetchShard] Successfully validated ${validated.length} items for shard ${shardIndex}`);
  return validated;
}

/**
 * Get total count of items in a shard without loading all data
 * Uses streaming JSON parser to avoid loading entire file
 */
export async function getShardCount(shardIndex: number): Promise<number> {
  const paddedIndex = String(shardIndex).padStart(3, '0');
  const response = await fetch(`${BASE_URL}shards/part-${paddedIndex}.json`);
  if (!response.ok) {
    throw new Error(`Failed to fetch shard ${shardIndex}`);
  }
  
  // Try to get count from metadata first (fast path)
  // For now, we'll parse just enough to get the count
  // In production, you might want to include count in a separate metadata file
  const text = await response.text();
  
  // Quick check: if it's a JSON object with count/metadata, parse just that
  // Otherwise, count array items by counting commas (rough estimate)
  try {
    // Try to find count in metadata without parsing entire JSON
    const countMatch = text.match(/"count"\s*:\s*(\d+)/);
    if (countMatch) {
      return parseInt(countMatch[1], 10);
    }
    
    // Try to find items array length hint
    const itemsMatch = text.match(/"items"\s*:\s*\[/);
    if (itemsMatch) {
      // Rough estimate: count opening braces after items array start
      // This is faster than parsing entire JSON
      const afterItems = text.indexOf('"items":[') + 9;
      const arrayContent = text.substring(afterItems, Math.min(afterItems + 10000, text.length));
      const itemCount = (arrayContent.match(/\{/g) || []).length;
      if (itemCount > 0) {
        return itemCount;
      }
    }
    
    // Fallback: parse JSON (but this is slow for large files)
    // Only parse if we can't get count from quick checks
    const data = JSON.parse(text);
    if (data.count) {
      return data.count;
    } else if (data.items && Array.isArray(data.items)) {
      return data.items.length;
    } else if (Array.isArray(data)) {
      return data.length;
    }
  } catch (error) {
    console.warn('Failed to get shard count efficiently, using fallback:', error);
  }
  
  return 0;
}

export async function fetchAllShards(shardCount: number = 10): Promise<Vulnerability[]> {
  const promises = Array.from({ length: shardCount }, (_, i) => 
    fetchShard(i).catch(() => [] as Vulnerability[])
  );
  const shards = await Promise.all(promises);
  return shards.flat();
}

