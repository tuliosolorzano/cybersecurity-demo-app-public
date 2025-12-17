import { useNavigate } from 'react-router-dom';
import { Card } from '@/components';
import type { Summary } from '@/types/vulnerability';
import { useVulnerabilitiesStore } from '@/state/store';

interface KPICardsProps {
  summary?: Summary;
}

const KPICards = ({ summary }: KPICardsProps) => {
  const navigate = useNavigate();
  const { setSeverityActive } = useVulnerabilitiesStore();

  if (!summary) {
    return null;
  }

  const kpis = [
    { label: 'Total Vulnerabilities', value: summary.totalCount || 0 },
    { label: 'Critical', value: summary.bySeverity?.critical || 0, color: 'var(--color-critical)', severity: 'critical' },
    { label: 'High', value: summary.bySeverity?.high || 0, color: 'var(--color-high)', severity: 'high' },
    { label: 'Medium', value: summary.bySeverity?.medium || 0, color: 'var(--color-medium)', severity: 'medium' },
    { label: 'Low', value: summary.bySeverity?.low || 0, color: 'var(--color-low)', severity: 'low' },
  ];

  const handleCardClick = (severity?: string) => {
    if (!severity) return;
    setSeverityActive(severity);
    navigate('/vulnerabilities');
  };

  return (
    <div className='kpi-cards'>
      {kpis.map((kpi) => (
        <Card
          key={kpi.label}
          className='kpi-card'
          style={{
            border: kpi.color ? `1px solid ${kpi.color}` : undefined,
            borderLeft: kpi.color ? `4px solid ${kpi.color}` : undefined,
            borderTop: kpi.color ? `1px solid ${kpi.color}` : undefined,
            borderRight: kpi.color ? `1px solid ${kpi.color}` : undefined,
            borderBottom: kpi.color ? `1px solid ${kpi.color}` : undefined,
            cursor: kpi.severity ? 'pointer' : undefined,
          }}
          onClick={() => handleCardClick(kpi.severity)}
        >
          <div className='kpi-card-label'>
            {kpi.label}
          </div>
          <div className='kpi-card-value'>
            {kpi.value.toLocaleString()}
          </div>
        </Card>
      ))}
    </div>
  );
}

export default KPICards;