/**
 * Tests for FilterModePills component
 * 
 * These tests verify the behavior of the filter mode buttons:
 * - "All Findings" (all mode)
 * - "Analysis" (hide invalid-norisk)
 * - "AI Analysis" (hide ai-invalid-norisk and invalid-norisk)
 */

import * as React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import FilterModePills from '../FilterModePills';
import { FILTER_MODES } from '../../types/uiDemo';

// Mock the Button component
jest.mock('@/components', () => ({
  Button: ({ children, onClick, className, title }: any) => (
    <button onClick={onClick} className={className} title={title}>
      {children}
    </button>
  ),
}));

describe('FilterModePills', () => {
  const mockOnModeChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render all filter mode buttons', () => {
    render(<FilterModePills currentMode="all" onModeChange={mockOnModeChange} />);
    
    const allButton = screen.getByText(FILTER_MODES.all.label);
    const analysisButton = screen.getByText(FILTER_MODES.analysis.label);
    const aiAnalysisButton = screen.getByText(FILTER_MODES['ai-analysis'].label);

    expect(allButton).toBeInTheDocument();
    expect(analysisButton).toBeInTheDocument();
    expect(aiAnalysisButton).toBeInTheDocument();
  });

  it('should display the current mode description', () => {
    render(<FilterModePills currentMode="all" onModeChange={mockOnModeChange} />);
    
    const description = screen.getByText(FILTER_MODES.all.description);
    expect(description).toBeInTheDocument();
  });

  it('should highlight the active mode button', () => {
    render(<FilterModePills currentMode="analysis" onModeChange={mockOnModeChange} />);
    
    const analysisButton = screen.getByText(FILTER_MODES.analysis.label);
    expect(analysisButton).toHaveClass('active');
  });

  it('should call onModeChange when a button is clicked', () => {
    render(<FilterModePills currentMode="all" onModeChange={mockOnModeChange} />);
    
    const analysisButton = screen.getByText(FILTER_MODES.analysis.label);
    fireEvent.click(analysisButton);
    
    expect(mockOnModeChange).toHaveBeenCalledWith('analysis');
    expect(mockOnModeChange).toHaveBeenCalledTimes(1);
  });

  it('should call onModeChange with "ai-analysis" when AI Analysis button is clicked', () => {
    render(<FilterModePills currentMode="all" onModeChange={mockOnModeChange} />);
    
    const aiAnalysisButton = screen.getByText(FILTER_MODES['ai-analysis'].label);
    fireEvent.click(aiAnalysisButton);
    
    expect(mockOnModeChange).toHaveBeenCalledWith('ai-analysis');
    expect(mockOnModeChange).toHaveBeenCalledTimes(1);
  });

  it('should call onModeChange with "all" when All Findings button is clicked', () => {
    render(<FilterModePills currentMode="analysis" onModeChange={mockOnModeChange} />);
    
    const allButton = screen.getByText(FILTER_MODES.all.label);
    fireEvent.click(allButton);
    
    expect(mockOnModeChange).toHaveBeenCalledWith('all');
    expect(mockOnModeChange).toHaveBeenCalledTimes(1);
  });

  it('should update description when mode changes', () => {
    const { rerender } = render(
      <FilterModePills currentMode="all" onModeChange={mockOnModeChange} />
    );
    
    expect(screen.getByText(FILTER_MODES.all.description)).toBeInTheDocument();
    
    rerender(<FilterModePills currentMode="analysis" onModeChange={mockOnModeChange} />);
    
    expect(screen.getByText(FILTER_MODES.analysis.description)).toBeInTheDocument();
    
    rerender(<FilterModePills currentMode="ai-analysis" onModeChange={mockOnModeChange} />);
    
    expect(screen.getByText(FILTER_MODES['ai-analysis'].description)).toBeInTheDocument();
  });

  it('should display correct tooltips for each button', () => {
    render(<FilterModePills currentMode="all" onModeChange={mockOnModeChange} />);
    
    const allButton = screen.getByText(FILTER_MODES.all.label);
    const analysisButton = screen.getByText(FILTER_MODES.analysis.label);
    const aiAnalysisButton = screen.getByText(FILTER_MODES['ai-analysis'].label);

    expect(allButton).toHaveAttribute('title', FILTER_MODES.all.description);
    expect(analysisButton).toHaveAttribute('title', FILTER_MODES.analysis.description);
    expect(aiAnalysisButton).toHaveAttribute('title', FILTER_MODES['ai-analysis'].description);
  });

  it('should render "View Mode:" label', () => {
    render(<FilterModePills currentMode="all" onModeChange={mockOnModeChange} />);
    
    const label = screen.getByText('View Mode:');
    expect(label).toBeInTheDocument();
  });

  describe('Filter Mode Behavior', () => {
    it('should correctly identify "Analysis" mode excludes invalid-norisk', () => {
      const analysisConfig = FILTER_MODES.analysis;
      expect(analysisConfig.excludeKaiStatus).toContain('invalid-norisk');
      expect(analysisConfig.excludeKaiStatus).not.toContain('ai-invalid-norisk');
    });

    it('should correctly identify "AI Analysis" mode excludes both invalid-norisk and ai-invalid-norisk', () => {
      const aiAnalysisConfig = FILTER_MODES['ai-analysis'];
      expect(aiAnalysisConfig.excludeKaiStatus).toContain('invalid-norisk');
      expect(aiAnalysisConfig.excludeKaiStatus).toContain('ai-invalid-norisk');
    });

    it('should correctly identify "All" mode excludes nothing', () => {
      const allConfig = FILTER_MODES.all;
      expect(allConfig.excludeKaiStatus).toHaveLength(0);
    });
  });
});

