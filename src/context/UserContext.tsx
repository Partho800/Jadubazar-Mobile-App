import React, { createContext, useContext, useState, useEffect } from 'react';
import { storage } from '../storage/storage';
import { authService } from '../api/services/auth.service';

export interface UserProfile {
  id: string;
  name: string;
  firstName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  avatar?: string;
  address: string;
  isVerified: boolean;
  savedAddressesCount: number;
}

interface UserContextType {
  user: UserProfile;
  updateUser: (updatedFields: Partial<UserProfile>) => void;
  isLoggedIn: boolean;
  loginUser: (userData?: Partial<UserProfile>, token?: string) => Promise<void> | void;
  logoutUser: () => Promise<void>;
}

const emptyUser: UserProfile = {
  id: '',
  name: '',
  firstName: '',
  email: '',
  phone: '',
  dateOfBirth: '',
  avatar: undefined,
  address: '',
  isVerified: false,
  savedAddressesCount: 0,
};

const USER_STORAGE_KEY = 'jadubazar_user_profile';
const AUTH_STORAGE_KEY = 'jadubazar_is_logged_in';
const AUTH_TOKEN_KEY = 'auth_token';

// Module-level synchronous state for non-React stores (like cartStore)
let globalIsLoggedIn: boolean = storage.getItemSync(AUTH_STORAGE_KEY) === 'true';

export const getIsUserLoggedIn = (): boolean => globalIsLoggedIn;
export const setGlobalIsLoggedIn = (val: boolean) => {
  globalIsLoggedIn = val;
};

const UserContext = createContext<UserContextType>({
  user: emptyUser,
  updateUser: () => {},
  isLoggedIn: false,
  loginUser: () => {},
  logoutUser: async () => {},
});

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const syncUser = storage.getItemSync(USER_STORAGE_KEY);
      if (syncUser) {
        return JSON.parse(syncUser);
      }
    } catch (e) {}
    return emptyUser;
  });

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return storage.getItemSync(AUTH_STORAGE_KEY) === 'true';
  });

  useEffect(() => {
    // Restore session asynchronously from storage
    (async () => {
      try {
        const savedAuth = await storage.getItem(AUTH_STORAGE_KEY);
        const savedToken = await storage.getItem(AUTH_TOKEN_KEY);
        const savedUser = await storage.getItem(USER_STORAGE_KEY);

        if ((savedAuth === 'true' || savedToken) && savedUser) {
          const parsed = JSON.parse(savedUser);
          setUser(parsed);
          setIsLoggedIn(true);
          setGlobalIsLoggedIn(true);

          // Background sync profile with backend ERP
          if (savedToken) {
            authService.getCurrentUser().then((serverUser) => {
              if (serverUser) {
                const formatted = authService.formatUserProfile(serverUser);
                setUser((prev) => {
                  const updated = { ...prev, ...formatted };
                  storage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
                  return updated;
                });
              }
            }).catch(() => {
              // Silently ignore background refresh errors
            });
          }
        }
      } catch (e) {
        console.error('Error loading saved user session:', e);
      }
    })();
  }, []);

  const updateUser = (updatedFields: Partial<UserProfile>) => {
    setUser((prev) => {
      const newName = updatedFields.name !== undefined ? updatedFields.name : prev.name;
      const computedFirstName = newName.trim().split(' ')[0] || newName;
      const updated = {
        ...prev,
        ...updatedFields,
        firstName: updatedFields.firstName || computedFirstName,
      };
      storage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const loginUser = (userData?: Partial<UserProfile>, token?: string) => {
    const rawName = userData?.name || (userData?.email ? userData.email.split('@')[0] : 'User');
    const computedFirstName = userData?.firstName || rawName.trim().split(' ')[0] || rawName;

    const newUser: UserProfile = {
      id: userData?.id || `usr-${Date.now().toString().slice(-5)}`,
      name: rawName,
      firstName: computedFirstName,
      email: userData?.email || '',
      phone: userData?.phone || '',
      dateOfBirth: userData?.dateOfBirth || '',
      avatar: userData?.avatar,
      address: userData?.address || '',
      isVerified: true,
      savedAddressesCount: userData?.savedAddressesCount || 0,
      ...userData,
    };

    setUser(newUser);
    setIsLoggedIn(true);
    setGlobalIsLoggedIn(true);
    storage.setItem(AUTH_STORAGE_KEY, 'true');
    storage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));

    if (token) {
      storage.setItem(AUTH_TOKEN_KEY, token);
    }
  };

  const logoutUser = async () => {
    try {
      await authService.logout();
    } catch (e) {
      console.warn('Logout API error:', e);
    } finally {
      setIsLoggedIn(false);
      setGlobalIsLoggedIn(false);
      setUser(emptyUser);
      await storage.removeItem(AUTH_STORAGE_KEY);
      await storage.removeItem(USER_STORAGE_KEY);
      await storage.removeItem(AUTH_TOKEN_KEY);
    }
  };

  return (
    <UserContext.Provider value={{ user, updateUser, isLoggedIn, loginUser, logoutUser }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
