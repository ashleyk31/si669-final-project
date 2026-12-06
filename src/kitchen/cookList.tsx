import React, { createContext, useContext, useState } from 'react';

/**
 * Which of my kitchen items the cook page should tick first (in memory only).
 * The recipe page reads `focusIds` with `useCookList()`.
 */
type CookListContextValue = {
  focusIds: string[];
  setFocusIds: (ids: string[]) => void;
};

const CookListContext = createContext<CookListContextValue | null>(null);

export function CookListProvider({ children }: { children: React.ReactNode }) {
  const [focusIds, setFocusIds] = useState<string[]>([]);
  return <CookListContext.Provider value={{ focusIds, setFocusIds }}>{children}</CookListContext.Provider>;
}

export function useCookList() {
  const value = useContext(CookListContext);
  if (!value) throw new Error('useCookList must be used inside CookListProvider');
  return value;
}
