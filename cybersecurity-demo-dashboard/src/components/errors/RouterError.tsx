import { useRouteError, isRouteErrorResponse } from 'react-router-dom';
import { Card } from '@/components';

export default function RouterError() {
  const error = useRouteError();
  
  let errorMessage = 'An unexpected error occurred';
  let errorDetails: string | undefined;

  if (isRouteErrorResponse(error)) {
    errorMessage = error.statusText || `Error ${error.status}`;
    errorDetails = error.data?.toString();
  } else if (error instanceof Error) {
    errorMessage = error.message;
    errorDetails = error.stack;
  } else if (typeof error === 'string') {
    errorMessage = error;
  }

  return (
    <Card className="error-boundary" style={{ padding: '2rem', margin: '2rem' }}>
      <h2 style={{ color: '#d32f2f', marginBottom: '1rem' }}>Something went wrong</h2>
      <div style={{ color: '#999', marginBottom: '1rem' }}>
        <p><strong>Error:</strong> {errorMessage}</p>
        {errorDetails && (
          <details style={{ marginTop: '1rem' }}>
            <summary style={{ cursor: 'pointer', color: '#ccc' }}>Error details</summary>
            <pre style={{ 
              marginTop: '0.5rem', 
              padding: '1rem', 
              backgroundColor: '#2a2a2a', 
              borderRadius: '4px',
              overflow: 'auto',
              fontSize: '0.875rem',
              color: '#999'
            }}>
              {errorDetails}
            </pre>
          </details>
        )}
      </div>
      <button
        onClick={() => window.location.reload()}
        style={{
          padding: '0.75rem 1.5rem',
          backgroundColor: '#646cff',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          cursor: 'pointer',
          fontSize: '1rem',
        }}
      >
        Reload Page
      </button>
    </Card>
  );
}

