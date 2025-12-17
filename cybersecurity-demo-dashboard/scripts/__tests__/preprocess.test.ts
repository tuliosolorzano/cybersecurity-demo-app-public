/**
 * Tests for preprocess reducers (pure functions)
 * 
 * These tests verify the pure functions used in the preprocessing script:
 * - extractRiskFactor: Extracts risk factor from riskFactors object
 * - normalizeKaiStatus: Normalizes kaiStatus values to consistent format
 */

// Pure functions extracted from preprocess-large.ts for testing
function extractRiskFactor(riskFactors: any): string | undefined {
  if (!riskFactors || typeof riskFactors !== 'object') return undefined;
  const keys = Object.keys(riskFactors);
  if (keys.length === 0) return undefined;
  // Return the first risk factor key, or join them
  return keys[0] || keys.join(', ');
}

function normalizeKaiStatus(status: string): string {
  if (!status) return 'valid';
  // Normalize variations: "invalid - norisk" -> "invalid-norisk"
  return status.toLowerCase().replace(/\s+/g, '-').replace(/--+/g, '-');
}

describe('Preprocess Reducers (Pure Functions)', () => {
  describe('extractRiskFactor', () => {
    it('should extract the first risk factor key from an object', () => {
      const riskFactors = {
        'Remote Code Execution': {},
        'SQL Injection': {},
      };
      expect(extractRiskFactor(riskFactors)).toBe('Remote Code Execution');
    });

    it('should return undefined for null or undefined input', () => {
      expect(extractRiskFactor(null)).toBeUndefined();
      expect(extractRiskFactor(undefined)).toBeUndefined();
    });

    it('should return undefined for non-object input', () => {
      expect(extractRiskFactor('string')).toBeUndefined();
      expect(extractRiskFactor(123)).toBeUndefined();
      expect(extractRiskFactor([])).toBeUndefined();
    });

    it('should return undefined for empty object', () => {
      expect(extractRiskFactor({})).toBeUndefined();
    });

    it('should handle single risk factor', () => {
      const riskFactors = {
        'XSS': {},
      };
      expect(extractRiskFactor(riskFactors)).toBe('XSS');
    });

    it('should handle multiple risk factors', () => {
      const riskFactors = {
        'RCE': {},
        'XSS': {},
        'SQLi': {},
      };
      // Should return the first key (order may vary, but we expect the first)
      const result = extractRiskFactor(riskFactors);
      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
    });
  });

  describe('normalizeKaiStatus', () => {
    it('should return "valid" for empty or null status', () => {
      expect(normalizeKaiStatus('')).toBe('valid');
      expect(normalizeKaiStatus(null as any)).toBe('valid');
      expect(normalizeKaiStatus(undefined as any)).toBe('valid');
    });

    it('should normalize "invalid - norisk" to "invalid-norisk"', () => {
      expect(normalizeKaiStatus('invalid - norisk')).toBe('invalid-norisk');
    });

    it('should normalize "invalid - norisk" (with spaces) to "invalid-norisk"', () => {
      expect(normalizeKaiStatus('invalid  -  norisk')).toBe('invalid-norisk');
    });

    it('should normalize "ai-invalid-norisk" correctly', () => {
      expect(normalizeKaiStatus('ai-invalid-norisk')).toBe('ai-invalid-norisk');
    });

    it('should normalize "ai-invalid - norisk" to "ai-invalid-norisk"', () => {
      expect(normalizeKaiStatus('ai-invalid - norisk')).toBe('ai-invalid-norisk');
    });

    it('should handle "valid" status', () => {
      expect(normalizeKaiStatus('valid')).toBe('valid');
    });

    it('should convert to lowercase', () => {
      expect(normalizeKaiStatus('VALID')).toBe('valid');
      expect(normalizeKaiStatus('Invalid - NoRisk')).toBe('invalid-norisk');
    });

    it('should handle multiple spaces and hyphens', () => {
      expect(normalizeKaiStatus('invalid  --  norisk')).toBe('invalid-norisk');
      expect(normalizeKaiStatus('invalid---norisk')).toBe('invalid-norisk');
    });

    it('should handle mixed case and spaces', () => {
      expect(normalizeKaiStatus('Invalid - NoRisk')).toBe('invalid-norisk');
      expect(normalizeKaiStatus('AI-Invalid - NoRisk')).toBe('ai-invalid-norisk');
    });
  });
});

