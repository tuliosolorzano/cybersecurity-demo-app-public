import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { TimelineData } from '@/types/vulnerability';

interface TimelineChartProps {
  timeline: TimelineData;
}

export default function TimelineChart({ timeline }: TimelineChartProps) {
  const timelineData = timeline.map((item) => ({
    ...item,
    displayKey: item.month || item.date || '',
  }));

  if (timelineData.length === 0) {
    return null;
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={timelineData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#333" />
        <XAxis 
          dataKey="displayKey"
          stroke="#999"
          tick={{ fontSize: 12 }}
          angle={-45}
          textAnchor="end"
          height={80}
        />
        <YAxis stroke="#999" />
        <Tooltip 
          contentStyle={{ backgroundColor: '#1e1e1e', border: '1px solid #333' }}
        />
        <Legend />
        <Area 
          type="monotone" 
          dataKey="count" 
          stroke="#646cff" 
          fill="#646cff" 
          fillOpacity={0.3}
          name="Findings"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

