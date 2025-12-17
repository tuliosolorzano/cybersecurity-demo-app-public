import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import Layout from '@/components/Layout';
import { RouterError } from '@/components/errors';

// Lazy load route components for code splitting
// Import directly from component files to avoid barrel file issues
const Dashboard = lazy(() => import('@/components/pages/dashboard/Dashboard'));
const VulnerabilityList = lazy(() => import('@/components/pages/vulnerabilities/list/VulnerabilityList'));
const VulnerabilityDetails = lazy(() => import('@/components/pages/vulnerabilities/details/VulnerabilityDetails'));

// Loading fallback component
function RouteLoader() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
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

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouterError />,
    children: [
      {
        index: true,
        element: (
          <Suspense fallback={<RouteLoader />}>
            <Dashboard />
          </Suspense>
        ),
        errorElement: <RouterError />,
      },
      {
        path: 'vulnerabilities',
        element: (
          <Suspense fallback={<RouteLoader />}>
            <VulnerabilityList />
          </Suspense>
        ),
        errorElement: <RouterError />,
      },
      {
        path: 'vulnerabilities/:id',
        element: (
          <Suspense fallback={<RouteLoader />}>
            <VulnerabilityDetails />
          </Suspense>
        ),
        errorElement: <RouterError />,
      },
    ],
  },
]);


