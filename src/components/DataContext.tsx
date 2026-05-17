import { createContext, useContext } from 'react';
import type { DepsIndex, IncompatibilityFile, Mod } from '@/types/mod';

interface DataContextValue {
  mods: Mod[];
  deps: DepsIndex;
  incompat: IncompatibilityFile;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ value, children }: { value: DataContextValue; children: React.ReactNode }) {
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
