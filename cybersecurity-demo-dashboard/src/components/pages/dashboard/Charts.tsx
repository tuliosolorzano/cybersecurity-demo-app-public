import { useMemo, lazy, Suspense } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import type { Summary, TimelineData } from '@/types/vulnerability';
// Use direct import instead of barrel file to avoid pulling in unused code
import { Card } from '@/components/ui/Cards/Card';

// Lazy load conditionally rendered charts to reduce initial bundle size
const TimelineChart = lazy(() => import('./charts/TimelineChart'));
const RiskFactorsChart = lazy(() => import('./charts/RiskFactorsChart'));
const KaiStatusChart = lazy(() => import('./charts/KaiStatusChart'));

interface ChartsProps {
  summary?: Summary;
  timeline?: TimelineData;
}

const COLORS = {
  critical: '#d32f2f',
  high: '#f57c00',
  medium: '#fbc02d',
  low: '#388e3c',
  info: '#1976d2',
};

const Charts = ({ summary, timeline }: ChartsProps) => {
  // Memoize data calculations to prevent unnecessary re-renders
  const severityData = useMemo(() => {
    if (!summary?.bySeverity) return [];
    return Object.entries(summary.bySeverity).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }));
  }, [summary?.bySeverity]);

  // Removed timelineData and kaiStatusData memoization - now handled in lazy-loaded chart components

  if (!summary?.bySeverity) {
    return null;
  }

  return (
    <div className="card-charts">
      <Card className="chart-card">
        <h2>Vulnerabilities by Severity</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={severityData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
            <XAxis dataKey="name" stroke="#999" />
            <YAxis stroke="#999" />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1e1e1e', border: '1px solid #333' }}
            />
            <Legend />
            <Bar dataKey="value" fill="#646cff" name="Count" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card className="chart-card">
        <h2>Severity Distribution</h2>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={severityData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={(entry: any) => `${entry.name} ${(entry.percent * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {severityData.map((entry) => (
                <Cell 
                  key={`cell-${entry.name}`} 
                  fill={COLORS[entry.name.toLowerCase() as keyof typeof COLORS] || '#646cff'} 
                />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ backgroundColor: '#1e1e1e', border: '1px solid #333' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </Card>

      {summary?.topRiskFactors && summary.topRiskFactors.length > 0 && (
        <Card className="chart-card">
          <h2>Top Risk Factors</h2>
          <Suspense fallback={<div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading chart...</div>}>
            <RiskFactorsChart riskFactors={summary.topRiskFactors} />
          </Suspense>
        </Card>
      )}

      {timeline && timeline.length > 0 && (
        <Card className="chart-card">
          <h2>Monthly Trend</h2>
          <Suspense fallback={<div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading chart...</div>}>
            <TimelineChart timeline={timeline} />
          </Suspense>
        </Card>
      )}

      {summary?.byKaiStatus && Object.keys(summary.byKaiStatus).length > 0 && (
        <Card className="chart-card analysis-breakdown-chart">
          <h2>AI vs Manual Analysis</h2>
          <Suspense fallback={<div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading chart...</div>}>
            <KaiStatusChart summary={summary} />
          </Suspense>
        </Card>
      )}
    </div>
  );
}


export { Charts };
export default Charts;
