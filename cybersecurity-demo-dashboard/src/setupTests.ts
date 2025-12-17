// Add custom jest matchers from jest-dom
// This setup file is configured in jest.config.js
import '@testing-library/jest-dom';

// Extend Jest matchers with jest-dom types
declare global {
  namespace jest {
    interface Matchers<R> {
      toBeInTheDocument(): R;
      toHaveClass(className: string): R;
      toHaveAttribute(attr: string, value?: string): R;
    }
  }
}


