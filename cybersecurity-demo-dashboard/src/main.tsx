import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '@/App';
import '@/styles/index.scss';

// Initialize theme before React renders to prevent flash of unstyled content
function initializeTheme() {
  const THEME_STORAGE_KEY = 'cybersecurity-demo-theme';
  const root = document.documentElement;

  // Check localStorage first
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') {
    root.setAttribute('data-theme', stored);
    return;
  }

  // Fall back to system preference and save it
  let initialTheme: 'light' | 'dark' = 'light';
  if (
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    initialTheme = 'dark';
  }

  root.setAttribute('data-theme', initialTheme);
  // Defer localStorage write to avoid blocking (theme is already set)
  if ('requestIdleCallback' in window) {
    requestIdleCallback(
      () => {
        localStorage.setItem(THEME_STORAGE_KEY, initialTheme);
      },
      { timeout: 100 },
    );
  } else {
    // Fallback for browsers without requestIdleCallback
    setTimeout(() => {
      localStorage.setItem(THEME_STORAGE_KEY, initialTheme);
    }, 0);
  }
}

// Initialize theme immediately
initializeTheme();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 10, // 10 minutes
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);
