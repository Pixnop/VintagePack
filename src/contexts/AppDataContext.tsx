import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getGameVersions, getTags } from '../services/api';

interface Tag {
  tagid: number;
  name: string;
  color: string;
}

interface AppDataContextType {
  gameVersions: string[];
  tags: Tag[];
  isLoading: boolean;
  error: string | null;
}

const AppDataContext = createContext<AppDataContextType | undefined>(undefined);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [gameVersions, setGameVersions] = useState<string[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getGameVersions(), getTags()])
      .then(([versions, tagsList]) => {
        setGameVersions(versions);
        setTags(tagsList);
        setError(null);
      })
      .catch((err) => {
        console.error('Failed to load app data:', err);
        setError('Impossible de charger les donnees');
      })
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <AppDataContext.Provider value={{ gameVersions, tags, isLoading, error }}>
      {children}
    </AppDataContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppData() {
  const context = useContext(AppDataContext);
  if (context === undefined) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return context;
}
