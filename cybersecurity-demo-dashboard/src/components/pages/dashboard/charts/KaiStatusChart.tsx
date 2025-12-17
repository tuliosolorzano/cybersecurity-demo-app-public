import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import type { Summary } from '@/types/vulnerability';

interface KaiStatusChartProps {
  summary: Summary;
}

export default function KaiStatusChart({ summary }: KaiStatusChartProps) {
  const kaiStatusData = Object.entries(summary.byKaiStatus || {}).map(([name, value]) => ({
    name: name === 'valid' ? 'Valid' : name === 'invalid - norisk' ? 'Invalid (Manual)' : name === 'ai-invalid-norisk' ? 'Invalid (AI)' : name,
    value,
    category: name === 'valid' ? 'Valid' : name === 'invalid - norisk' || name === 'invalid-norisk' ? 'Manual' : 'AI',
  }));

  if (kaiStatusData.length === 0) {
    return null;
  }

  return (
    <>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={kaiStatusData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
          <XAxis 
            dataKey="name" 
            stroke="#999"
            tick={{ fontSize: 12 }}
            angle={-45}
            textAnchor="end"
            height={80}
          />
          <YAxis stroke="#999" />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1e1e1e', border: '1px solid #333' }}
            formatter={(value: any) => value.toLocaleString()}
          />
          <Legend />
          <Bar 
            dataKey="value" 
            fill="#646cff" 
            name="Count"
            radius={[4, 4, 0, 0]}
          >
            {kaiStatusData.map((_, index) => {
              const originalName = Object.keys(summary?.byKaiStatus || {})[index] || '';
              return (
                <Cell 
                  key={`cell-${index}`}
                  fill={
                    originalName === 'valid' 
                      ? '#388e3c' 
                      : originalName === 'invalid - norisk' || originalName === 'invalid-norisk'
                      ? '#f57c00'
                      : '#1976d2'
                  }
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="analysis-breakdown-chart-legend">
        <div style={{ marginBottom: '0.5rem' }}>
          <strong>Analysis Breakdown:</strong>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <div>
            <span style={{ color: '#388e3c' }}>●</span> Valid: {kaiStatusData.find(item => item.name === 'Valid')?.value.toLocaleString() || 0}
          </div>
          <div>
            <span style={{ color: '#f57c00' }}>●</span> Invalid (Manual): {kaiStatusData.find(item => item.name === 'Invalid (Manual)')?.value.toLocaleString() || 0}
          </div>
          <div>
            <span style={{ color: '#1976d2' }}>●</span> Invalid (AI): {kaiStatusData.find(item => item.name === 'Invalid (AI)')?.value.toLocaleString() || 0}
          </div>
        </div>
      </div>
    </>
  );
}

