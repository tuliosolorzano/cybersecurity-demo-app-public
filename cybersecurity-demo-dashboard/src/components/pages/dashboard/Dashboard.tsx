import { useEffect, useState, useRef, lazy, Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchSummary, fetchTimeline } from '@/data/fetchers';
import { useVulnerabilitiesStore } from '@/state/store';
import KPICards from './KPICards';

// Lazy load Charts component (contains Recharts which is heavy ~100KB)
const Charts = lazy(() => import('./Charts'));

// Simple loading spinner for Charts
function ChartsLoader() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
      <div style={{ 
        width: '40px', 
        height: '40px', 
        border: '4px solid var(--color-border)', 
        borderTop: '4px solid var(--brand-600)', 
        borderRadius: '50%', 
        animation: 'spin 1s linear infinite' 
      }} />
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

const POC_OVERLAY_STORAGE_KEY = 'poc-overlay-dismissed';
const POC_OVERLAY_DISMISSAL_DAYS = 5;

const Dashboard = () => {
  const { clearFilters } = useVulnerabilitiesStore();
  const [showOverlay, setShowOverlay] = useState(false);
  const overlayContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    clearFilters();
  }, [clearFilters]);

  // Check localStorage on mount to see if overlay should be shown
  useEffect(() => {
    const dismissedTimestamp = localStorage.getItem(POC_OVERLAY_STORAGE_KEY);
    if (dismissedTimestamp) {
      const dismissedDate = new Date(parseInt(dismissedTimestamp, 10));
      const now = new Date();
      const daysSinceDismissal = (now.getTime() - dismissedDate.getTime()) / (1000 * 60 * 60 * 24);
      
      // Only show overlay if it's been more than 5 days since dismissal
      if (daysSinceDismissal < POC_OVERLAY_DISMISSAL_DAYS) {
        setShowOverlay(false);
        return;
      }
    }
    setShowOverlay(true);
  }, []);

  const handleCloseOverlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setShowOverlay(false);
    // Store current timestamp in localStorage
    localStorage.setItem(POC_OVERLAY_STORAGE_KEY, Date.now().toString());
  };

  const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Close if clicking outside the content area
    if (overlayContentRef.current && !overlayContentRef.current.contains(e.target as Node)) {
      setShowOverlay(false);
      // Store current timestamp in localStorage
      localStorage.setItem(POC_OVERLAY_STORAGE_KEY, Date.now().toString());
    }
  };

  // Load summary and timeline in parallel (not sequential)
  const { data: summary, isLoading: summaryLoading, error: summaryError } = useQuery({
    queryKey: ['summary'],
    queryFn: fetchSummary,
    staleTime: Infinity,
  });

  const { data: timeline, error: timelineError } = useQuery({
    queryKey: ['timeline'],
    queryFn: fetchTimeline,
    staleTime: Infinity,
    retry: false, // Don't retry if timeline doesn't exist
    // Ensure parallel loading - don't wait for summary
    enabled: true,
  });

  if (summaryLoading) {
    return <div>Loading dashboard...</div>;
  }

  if (summaryError) {
    return <div>Error loading dashboard: {summaryError.message}</div>;
  }

  // Timeline is optional - don't block rendering if it fails
  if (timelineError) {
    console.warn('Timeline data not available:', timelineError);
  }

  return (
    <div className='dashboard'>
      {showOverlay && (
        <div className='poc-overlay' onClick={handleOverlayClick}>
          <div className='poc-overlay-content' ref={overlayContentRef}>
            <button
              className='poc-overlay-close'
              onClick={(e) => handleCloseOverlay(e)}
              aria-label='Close overlay'
            >
              ×
            </button>
            <h1>This is a POC - Cyber Security Demo App</h1>
            <p>This is a React 19 App built with Vite by Tulio Solorzano.</p>
          </div>
        </div>
      )}
      <h1>Security Dashboard</h1>
      <KPICards summary={summary} />
      <Suspense fallback={<ChartsLoader />}>
        <Charts summary={summary} timeline={timeline || undefined} />
      </Suspense>
    </div>
  );
}

export default  Dashboard;
