import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { Summary } from '@/types/vulnerability';

interface RiskFactorsChartProps {
  riskFactors: Summary['topRiskFactors'];
}

export default function RiskFactorsChart({ riskFactors }: RiskFactorsChartProps) {
  if (!riskFactors || riskFactors.length === 0) {
    return null;
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart 
        data={riskFactors.slice(0, 20)}
        layout="vertical"
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
        <XAxis type="number" stroke="#999" />
        <YAxis 
          type="category" 
          dataKey="name" 
          stroke="#999"
          width={200}
          tick={{ fontSize: 12 }}
        />
        <Tooltip 
          contentStyle={{ backgroundColor: '#1e1e1e', border: '1px solid #333' }}
        />
        <Legend />
        <Bar dataKey="count" fill="#646cff" name="Count" />
      </BarChart>
    </ResponsiveContainer>
  );
}

