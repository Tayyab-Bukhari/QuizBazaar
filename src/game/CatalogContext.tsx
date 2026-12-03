import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getCategories, syncQuestionVersion } from '@/services/questionService';
import type { Category } from './types';

type Status = 'loading' | 'ready' | 'error';

interface CatalogValue {
  status: Status;
  categories: Category[];
  getCategory: (id: string) => Category | undefined;
  reload: () => void;
}

const CatalogContext = createContext<CatalogValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [categories, setCategories] = useState<Category[]>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await syncQuestionVersion();
        const list = await getCategories();
        if (!alive) return;
        setCategories(list);
        setStatus('ready');
      } catch {
        if (alive) setStatus('error');
      }
    })();
    return () => { alive = false; };
  }, [attempt]);

  const reload = useCallback(() => {
    setStatus('loading');
    setAttempt((n) => n + 1);
  }, []);
  const value = useMemo<CatalogValue>(
    () => ({
      status,
      categories,
      getCategory: (id) => categories.find((c) => c.id === id),
      reload,
    }),
    [status, categories, reload],
  );
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside <CatalogProvider>');
  return ctx;
}
