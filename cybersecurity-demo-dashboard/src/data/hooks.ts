import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { fetchSummary, fetchShard, fetchFieldsIndex, fetchTimeline } from './fetchers';
import { useVulnerabilitiesStore } from '../state/store';

/**
 * Hook to fetch a single shard on demand with incremental loading
 * Loads first batch immediately, then loads more in background
 */
export function useShard(shardIndex: number, enabled: boolean = true, initialLimit: number = 50) {
  const { addShard, loadedShards } = useVulnerabilitiesStore();

  // Load initial batch (first 50 items) for fast initial render
  const initialQuery = useQuery({
    queryKey: ['shard', shardIndex, 'initial'],
    queryFn: () => fetchShard(shardIndex, initialLimit, 0),
    enabled: enabled && !loadedShards.has(shardIndex),
    staleTime: Infinity,
  });

  // Load remaining items in background after initial load
  // We'll load in chunks without needing to know the total count upfront
  const remainingQuery = useQuery({
    queryKey: ['shard', shardIndex, 'remaining'],
    queryFn: async () => {
      // Load remaining items in chunks without knowing total count
      // Keep loading chunks until we get fewer items than requested (indicating end of file)
      const chunks = [];
      const chunkSize = 5000; // Load 5k items at a time
      let offset = initialLimit;
      let hasMore = true;
      
      while (hasMore) {
        try {
          const chunk = await fetchShard(shardIndex, chunkSize, offset);
          
          if (chunk.length === 0) {
            // No more items
            hasMore = false;
            break;
          }
          
          chunks.push(...chunk);
          
          // If we got fewer items than requested, we've reached the end
          if (chunk.length < chunkSize) {
            hasMore = false;
          } else {
            offset += chunkSize;
            // Yield to main thread between chunks to keep UI responsive
            await new Promise(resolve => setTimeout(resolve, 50));
          }
        } catch (error) {
          // If we get an error (e.g., offset beyond file), stop loading
          console.warn(`Stopped loading shard ${shardIndex} at offset ${offset}:`, error);
          hasMore = false;
        }
      }
      
      return chunks;
    },
    enabled: enabled && initialQuery.isSuccess && !loadedShards.has(shardIndex),
    staleTime: Infinity,
  });

  useEffect(() => {
    if (initialQuery.data && initialQuery.data.length > 0 && !loadedShards.has(shardIndex)) {
      // Add initial batch immediately
      console.log(`[useShard] Adding initial batch for shard ${shardIndex}:`, initialQuery.data.length, 'items');
      addShard(shardIndex, initialQuery.data);
    }
  }, [initialQuery.data, shardIndex, addShard, loadedShards]);
  
  // Log errors for debugging
  useEffect(() => {
    if (initialQuery.error) {
      console.error(`[useShard] Error loading shard ${shardIndex}:`, initialQuery.error);
    }
  }, [initialQuery.error, shardIndex]);

  useEffect(() => {
    if (remainingQuery.data && remainingQuery.data.length > 0) {
      // Append remaining items to existing shard data
      console.log(`[useShard] Appending remaining items for shard ${shardIndex}:`, remainingQuery.data.length, 'items');
      addShard(shardIndex, remainingQuery.data, true);
    }
  }, [remainingQuery.data, shardIndex, addShard]);

  return {
    ...initialQuery,
    isLoading: initialQuery.isLoading || remainingQuery.isLoading,
    isFetchingRemaining: remainingQuery.isLoading,
    error: initialQuery.error || remainingQuery.error,
  };
}

/**
 * Hook to fetch and load vulnerabilities data on demand
 * Loads first 50 items immediately for fast initial render
 * Loads remaining items in background
 */
export function useVulnerabilitiesData() {
  const { getLoadedVulnerabilities } = useVulnerabilitiesStore();
  
  // Load first shard (shard 0) with initial batch of 50 items for fastest initial load
  // Small initial batch ensures page is responsive quickly
  const shard0Query = useShard(0, true, 50);

  return {
    isLoading: shard0Query.isLoading,
    isFetchingRemaining: shard0Query.isFetchingRemaining,
    error: shard0Query.error,
    data: getLoadedVulnerabilities(),
  };
}

/**
 * Hook to fetch summary data
 */
export function useSummaryData() {
  return useQuery({
    queryKey: ['summary'],
    queryFn: fetchSummary,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Hook to fetch fields index
 */
export function useFieldsIndex() {
  return useQuery({
    queryKey: ['fields-index'],
    queryFn: fetchFieldsIndex,
    staleTime: Infinity,
  });
}

/**
 * Hook to fetch timeline data
 */
export function useTimelineData() {
  return useQuery({
    queryKey: ['timeline'],
    queryFn: fetchTimeline,
    staleTime: Infinity,
  });
}


