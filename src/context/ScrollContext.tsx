import React, { createContext, useContext, useRef, useCallback } from 'react';

type ScrollListener = (scrollY: number, viewportHeight: number) => void;

interface ScrollContextType {
  registerListener: (listener: ScrollListener) => () => void;
  notifyScroll: (scrollY: number, viewportHeight: number) => void;
}

const ScrollContext = createContext<ScrollContextType>({
  registerListener: () => () => {},
  notifyScroll: () => {},
});

export const ScrollProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const listenersRef = useRef<Set<ScrollListener>>(new Set());

  const registerListener = useCallback((listener: ScrollListener) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const notifyScroll = useCallback((scrollY: number, viewportHeight: number) => {
    listenersRef.current.forEach((fn) => {
      try {
        fn(scrollY, viewportHeight);
      } catch (e) {
        console.warn('ScrollListener error:', e);
      }
    });
  }, []);

  return (
    <ScrollContext.Provider value={{ registerListener, notifyScroll }}>
      {children}
    </ScrollContext.Provider>
  );
};

export const useScrollNotifier = () => useContext(ScrollContext);
