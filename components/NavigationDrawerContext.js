'use client';

import { createContext, useContext, useMemo, useState, useCallback } from 'react';

export const DRAWER_WIDTH_EXPANDED = 240;
export const DRAWER_WIDTH_COLLAPSED = 72;

const NavigationDrawerContext = createContext({
  expanded: true,
  width: DRAWER_WIDTH_EXPANDED,
  toggleExpanded: () => {},
  setExpanded: () => {},
});

export function NavigationDrawerProvider({ children }) {
  const [expanded, setExpanded] = useState(true);

  const toggleExpanded = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);

  const value = useMemo(
    () => ({
      expanded,
      width: expanded ? DRAWER_WIDTH_EXPANDED : DRAWER_WIDTH_COLLAPSED,
      toggleExpanded,
      setExpanded,
    }),
    [expanded, toggleExpanded]
  );

  return (
    <NavigationDrawerContext.Provider value={value}>
      {children}
    </NavigationDrawerContext.Provider>
  );
}

export function useNavigationDrawer() {
  return useContext(NavigationDrawerContext);
}
