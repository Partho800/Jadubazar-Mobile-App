import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface MenuDrawerContextType {
  isMenuDrawerOpen: boolean;
  openMenuDrawer: () => void;
  closeMenuDrawer: () => void;
  toggleMenuDrawer: () => void;
}

const MenuDrawerContext = createContext<MenuDrawerContextType | undefined>(undefined);

let globalOpenMenuDrawer: (() => void) | null = null;
let globalCloseMenuDrawer: (() => void) | null = null;

export const openGlobalMenuDrawer = () => {
  if (globalOpenMenuDrawer) {
    globalOpenMenuDrawer();
  }
};

export const closeGlobalMenuDrawer = () => {
  if (globalCloseMenuDrawer) {
    globalCloseMenuDrawer();
  }
};

export const MenuDrawerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState<boolean>(false);

  const openMenuDrawer = React.useCallback(() => setIsMenuDrawerOpen(true), []);
  const closeMenuDrawer = React.useCallback(() => setIsMenuDrawerOpen(false), []);
  const toggleMenuDrawer = React.useCallback(() => setIsMenuDrawerOpen((prev) => !prev), []);

  useEffect(() => {
    globalOpenMenuDrawer = openMenuDrawer;
    globalCloseMenuDrawer = closeMenuDrawer;
    return () => {
      globalOpenMenuDrawer = null;
      globalCloseMenuDrawer = null;
    };
  }, [openMenuDrawer, closeMenuDrawer]);

  return (
    <MenuDrawerContext.Provider
      value={{
        isMenuDrawerOpen,
        openMenuDrawer,
        closeMenuDrawer,
        toggleMenuDrawer,
      }}
    >
      {children}
    </MenuDrawerContext.Provider>
  );
};

export const useMenuDrawer = (): MenuDrawerContextType => {
  const context = useContext(MenuDrawerContext);
  if (!context) {
    return {
      isMenuDrawerOpen: false,
      openMenuDrawer: () => {
        if (globalOpenMenuDrawer) globalOpenMenuDrawer();
      },
      closeMenuDrawer: () => {
        if (globalCloseMenuDrawer) globalCloseMenuDrawer();
      },
      toggleMenuDrawer: () => {},
    };
  }
  return context;
};
