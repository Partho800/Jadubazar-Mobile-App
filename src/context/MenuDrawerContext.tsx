import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { useUser } from './UserContext';
import { rootNavigate } from '../navigation/navigationRef';

interface MenuDrawerContextType {
  isMenuDrawerOpen: boolean;
  openMenuDrawer: () => void;
  closeMenuDrawer: () => void;
  toggleMenuDrawer: () => void;
  isAccountSideDrawerOpen: boolean;
  openAccountSideDrawer: (activeTab?: string) => void;
  closeAccountSideDrawer: () => void;
  toggleAccountSideDrawer: () => void;
  sideDrawerActiveTab: string;
  setSideDrawerActiveTab: (tab: string) => void;
}

const MenuDrawerContext = createContext<MenuDrawerContextType | undefined>(undefined);

let globalOpenMenuDrawer: (() => void) | null = null;
let globalCloseMenuDrawer: (() => void) | null = null;
let globalOpenAccountSideDrawer: ((activeTab?: string) => void) | null = null;
let globalCloseAccountSideDrawer: (() => void) | null = null;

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

export const openGlobalAccountSideDrawer = (activeTab?: string) => {
  if (globalOpenAccountSideDrawer) {
    globalOpenAccountSideDrawer(activeTab);
  }
};

export const closeGlobalAccountSideDrawer = () => {
  if (globalCloseAccountSideDrawer) {
    globalCloseAccountSideDrawer();
  }
};

export const MenuDrawerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isLoggedIn } = useUser();
  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState<boolean>(false);
  const [isAccountSideDrawerOpen, setIsAccountSideDrawerOpen] = useState<boolean>(false);
  const [sideDrawerActiveTab, setSideDrawerActiveTab] = useState<string>('dashboard');

  const openMenuDrawer = React.useCallback(() => {
    if (isLoggedIn) {
      setIsMenuDrawerOpen(false);
      DeviceEventEmitter.emit('SWITCH_PROFILE_TAB', 'dashboard');
      try {
        rootNavigate('MainTabs', {
          screen: 'ProfileTab',
          params: { viewMode: 'dashboard', timestamp: Date.now() },
        });
        rootNavigate('ProfileTab', { viewMode: 'dashboard', timestamp: Date.now() });
      } catch (e) {}
      return;
    }
    setIsMenuDrawerOpen(true);
  }, [isLoggedIn]);
  const closeMenuDrawer = React.useCallback(() => setIsMenuDrawerOpen(false), []);
  const toggleMenuDrawer = React.useCallback(() => setIsMenuDrawerOpen((prev) => !prev), []);

  const openAccountSideDrawer = React.useCallback((activeTab?: string) => {
    if (activeTab) {
      setSideDrawerActiveTab(activeTab);
    }
    setIsAccountSideDrawerOpen(true);
  }, []);
  const closeAccountSideDrawer = React.useCallback(() => setIsAccountSideDrawerOpen(false), []);
  const toggleAccountSideDrawer = React.useCallback(() => setIsAccountSideDrawerOpen((prev) => !prev), []);

  useEffect(() => {
    globalOpenMenuDrawer = openMenuDrawer;
    globalCloseMenuDrawer = closeMenuDrawer;
    globalOpenAccountSideDrawer = openAccountSideDrawer;
    globalCloseAccountSideDrawer = closeAccountSideDrawer;
    return () => {
      globalOpenMenuDrawer = null;
      globalCloseMenuDrawer = null;
      globalOpenAccountSideDrawer = null;
      globalCloseAccountSideDrawer = null;
    };
  }, [openMenuDrawer, closeMenuDrawer, openAccountSideDrawer, closeAccountSideDrawer]);

  return (
    <MenuDrawerContext.Provider
      value={{
        isMenuDrawerOpen,
        openMenuDrawer,
        closeMenuDrawer,
        toggleMenuDrawer,
        isAccountSideDrawerOpen,
        openAccountSideDrawer,
        closeAccountSideDrawer,
        toggleAccountSideDrawer,
        sideDrawerActiveTab,
        setSideDrawerActiveTab,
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
      isAccountSideDrawerOpen: false,
      openAccountSideDrawer: (activeTab?: string) => {
        if (globalOpenAccountSideDrawer) globalOpenAccountSideDrawer(activeTab);
      },
      closeAccountSideDrawer: () => {
        if (globalCloseAccountSideDrawer) globalCloseAccountSideDrawer();
      },
      toggleAccountSideDrawer: () => {},
      sideDrawerActiveTab: 'dashboard',
      setSideDrawerActiveTab: () => {},
    };
  }
  return context;
};
