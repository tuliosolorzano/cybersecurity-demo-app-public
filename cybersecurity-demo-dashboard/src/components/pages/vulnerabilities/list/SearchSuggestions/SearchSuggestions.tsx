import { useMemo, useState, useEffect, useRef } from 'react';
import type { Vulnerability } from '@/types/vulnerability';
import './SearchSuggestions.scss';

interface SearchSuggestionsProps {
  searchValue: string;
  vulnerabilities: Vulnerability[];
  onSelect: (value: string) => void;
  onClose: () => void;
}

interface Suggestion {
  text: string;
  type: 'title' | 'id' | 'cve';
  vulnerability?: Vulnerability;
}

export default function SearchSuggestions({
  searchValue,
  vulnerabilities,
  onSelect,
  onClose,
}: SearchSuggestionsProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Generate suggestions from vulnerabilities
  const suggestions = useMemo(() => {
    if (!searchValue || searchValue.length < 2) {
      return [];
    }

    const searchLower = searchValue.toLowerCase();
    const results: Suggestion[] = [];
    const seen = new Set<string>();

    // Limit search to first 1000 vulnerabilities for performance
    const searchLimit = Math.min(vulnerabilities.length, 1000);

    for (let i = 0; i < searchLimit && results.length < 10; i++) {
      const vuln = vulnerabilities[i];
      if (!vuln) continue;

      // Search in title
      if (vuln.title && vuln.title.toLowerCase().includes(searchLower)) {
        const key = `title-${vuln.title}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            text: vuln.title,
            type: 'title',
            vulnerability: vuln,
          });
        }
      }

      // Search in ID
      if (vuln.id && vuln.id.toLowerCase().includes(searchLower)) {
        const key = `id-${vuln.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            text: vuln.id,
            type: 'id',
            vulnerability: vuln,
          });
        }
      }

      // Search in CVE
      if (vuln.cve && vuln.cve.toLowerCase().includes(searchLower)) {
        const key = `cve-${vuln.cve}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            text: vuln.cve,
            type: 'cve',
            vulnerability: vuln,
          });
        }
      }
    }

    return results.slice(0, 8); // Limit to 8 suggestions
  }, [searchValue, vulnerabilities]);

  // Reset selected index when suggestions change
  useEffect(() => {
    setSelectedIndex(0);
  }, [suggestions.length]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (suggestions.length === 0) return;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % suggestions.length);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
          break;
        case 'Enter':
          e.preventDefault();
          if (suggestions[selectedIndex]) {
            onSelect(suggestions[selectedIndex].text);
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [suggestions, selectedIndex, onSelect, onClose]);

  // Scroll selected item into view
  useEffect(() => {
    if (itemRefs.current[selectedIndex]) {
      itemRefs.current[selectedIndex]?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [selectedIndex]);

  if (suggestions.length === 0) {
    return null;
  }

  const getTypeLabel = (type: Suggestion['type']) => {
    switch (type) {
      case 'title':
        return 'Title';
      case 'id':
        return 'ID';
      case 'cve':
        return 'CVE';
      default:
        return '';
    }
  };

  const getTypeIcon = (type: Suggestion['type']) => {
    switch (type) {
      case 'title':
        return '📄';
      case 'id':
        return '🔍';
      case 'cve':
        return '🛡️';
      default:
        return '';
    }
  };

  return (
    <div 
      id="search-suggestions"
      className="search-suggestions" 
      ref={suggestionsRef}
      role="listbox"
      aria-label="Search suggestions"
    >
      <div className="search-suggestions-header">
        <span className="search-suggestions-hint">
          💡 Search by title, ID, or CVE • Use ↑↓ to navigate, Enter to select
        </span>
      </div>
      <div className="search-suggestions-list">
        {suggestions.map((suggestion, index) => (
          <div
            key={`${suggestion.type}-${suggestion.text}-${index}`}
            ref={(el) => { itemRefs.current[index] = el; }}
            className={`search-suggestion-item ${index === selectedIndex ? 'selected' : ''}`}
            onClick={() => onSelect(suggestion.text)}
            onMouseEnter={() => setSelectedIndex(index)}
            role="option"
            aria-selected={index === selectedIndex}
          >
            <span className="search-suggestion-icon">{getTypeIcon(suggestion.type)}</span>
            <span className="search-suggestion-text">{suggestion.text}</span>
            <span className="search-suggestion-type">{getTypeLabel(suggestion.type)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

