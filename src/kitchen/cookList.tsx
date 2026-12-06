import React, { createContext, useContext, useState } from 'react';
import type { CookEntry } from './logic';

/**
 * The ingredients handed to the recipe page: my food plus food neighbors are sharing.
 * The AI recipe page reads `entries` with `useCookList()`.
 */
type CookListContextValue = {
  entries: CookEntry[];
  setEntries: (entries: CookEntry[]) => void;
};

const CookListContext = createContext<CookListContextValue | null>(null);

export function CookListProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<CookEntry[]>([]);
  return <CookListContext.Provider value={{ entries, setEntries }}>{children}</CookListContext.Provider>;
}

export function useCookList() {
  const value = useContext(CookListContext);
  if (!value) throw new Error('useCookList must be used inside CookListProvider');
  return value;
}
