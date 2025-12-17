import { List, type RowComponentProps } from 'react-window';
import type React from 'react';
import VulnerabilityCard from './VulnerabilityCard';
import type { Vulnerability } from '@/types/vulnerability';

interface VirtualizedListProps {
  items: Vulnerability[];
  onSelect: (item: Vulnerability) => void;
  height?: number;
  itemHeight?: number;
}

// Estimated height per item (matches CSS min-height: 120px)
const DEFAULT_ITEM_HEIGHT = 120;
const DEFAULT_LIST_HEIGHT = 600;

// Row component props type for react-window v2
interface RowProps {
  items: Vulnerability[];
  onSelect: (item: Vulnerability) => void;
}

// Row renderer component - react-window v2 will handle memoization internally
function Row({ index, style, items, onSelect }: RowComponentProps<RowProps>) {
  const item = items[index];
  
  // Return empty div if item is invalid (react-window requires ReactElement, not null)
  if (!item || !item.id) {
    return <div className="vulnerabilities-list-item" style={style} />;
  }

  return (
    <div className="vulnerabilities-list-item" style={style}>
      <VulnerabilityCard 
        item={item} 
        index={index}
        onSelect={onSelect} 
      />
    </div>
  );
}

export default function VirtualizedList({ 
  items, 
  onSelect, 
  height = DEFAULT_LIST_HEIGHT,
  itemHeight = DEFAULT_ITEM_HEIGHT 
}: VirtualizedListProps) {
  // Handle empty list
  if (items.length === 0) {
    return null;
  }

  // Don't virtualize if we have very few items (overhead not worth it)
  if (items.length < 20) {
    return (
      <div style={{ maxHeight: `${height}px`, overflowY: 'auto' }}>
        {items.map((item, index) => {
          if (!item || !item.id) return null;
          return (
            <VulnerabilityCard 
              key={`${item.id}-${index}`} 
              item={item} 
              index={index}
              onSelect={onSelect} 
            />
          );
        })}
      </div>
    );
  }

  return (
    <List<RowProps>
      rowComponent={Row}
      rowCount={items.length}
      rowHeight={itemHeight}
      rowProps={{ items, onSelect }}
      overscanCount={5} // Render 5 extra items above/below viewport for smooth scrolling
      className="vulnerabilities-list-items"
      style={{ '--list-height': `${height}px` } as React.CSSProperties}
    />
  );
}

