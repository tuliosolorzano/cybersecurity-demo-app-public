import type { FilterMode } from '@/types/uiDemo';
import { FILTER_MODES } from '@/types/uiDemo';
import {Button, Card } from '@/components';

interface FilterModePillsProps {
  currentMode: FilterMode;
  onModeChange: (mode: FilterMode) => void;
}

export const FilterModePills = ({ currentMode, onModeChange }: FilterModePillsProps) => {
  return (
    <Card className="filter-mode-pills">
      <div className="filter-mode-pills__label">View Mode:</div>
      <div className="filter-mode-pills__buttons">
        {Object.values(FILTER_MODES).map((config) => (
          <Button
            key={config.mode}
            className={`filter-mode-pill ${currentMode === config.mode ? 'active' : ''}`}
            onClick={() => onModeChange(config.mode)}
            title={config.description}
          >
            {config.label}
          </Button>
        ))}
      </div>
      <div className="filter-mode-pills__description">
        {FILTER_MODES[currentMode].description}
      </div>
    </Card>
  );
};

export default FilterModePills;

