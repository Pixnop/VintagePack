/* eslint-disable react-refresh/only-export-components */
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { ThemeProvider } from '../contexts/ThemeContext';
import { ToastProvider } from '../contexts/ToastContext';
import { AppDataProvider } from '../contexts/AppDataContext';

interface WrapperProps {
  children: ReactNode;
}

/**
 * Custom render function that wraps components with all providers
 * Following the Decorator pattern for test setup
 */
function AllProviders({ children }: WrapperProps) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AppDataProvider>
          {children}
        </AppDataProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

function customRender(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  return render(ui, { wrapper: AllProviders, ...options });
}

// Re-export everything
export * from '@testing-library/react';
export { customRender as render };
