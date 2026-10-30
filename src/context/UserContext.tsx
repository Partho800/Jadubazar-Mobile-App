import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { Platform } from 'react-native';
import { storage } from '../storage/storage';
import { authService } from '../api/services/auth.service';
import { store } from '../store';
import { setCredentials, updateProfile as rtkUpdateProfile, logoutUser as rtkLogoutUser } from '../store/slices/authSlice';
import { notificationApi } from '../api/rtk/notificationApi';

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
  saveProfileToServer: (updatedFields: Partial<UserProfile>) => Promise<UserProfile>;
  refreshUserProfile: () => Promise<UserProfile | null>;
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
  saveProfileToServer: async () => emptyUser,
  refreshUserProfile: async () => null,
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

  const userRef = useRef<UserProfile>(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    // Restore session asynchronously from storage
    (async () => {
      try {
        const savedAuth = await storage.getItem(AUTH_STORAGE_KEY);
        const savedToken = await storage.getItem(AUTH_TOKEN_KEY);
        const savedUser = await storage.getItem(USER_STORAGE_KEY);

        if ((savedAuth === 'true' || savedToken) && savedUser) {
          const parsed: UserProfile = JSON.parse(savedUser);
          userRef.current = parsed;
          setUser(parsed);
          setIsLoggedIn(true);
          setGlobalIsLoggedIn(true);
          store.dispatch(setCredentials({ user: parsed, token: savedToken || undefined }));

          // Background sync profile with backend ERP without wiping out valid local data
          if (savedToken) {
            authService.getCurrentUser().then((serverUser) => {
              if (serverUser) {
                const prev = userRef.current;
                const formatted = authService.formatUserProfile(serverUser, prev);
                const updated: UserProfile = {
                  ...prev,
                  ...formatted,
                  name: (formatted.name && formatted.name !== 'User') ? formatted.name : (prev.name || 'User'),
                  firstName: (formatted.firstName && formatted.firstName !== 'User') ? formatted.firstName : (prev.firstName || 'User'),
                  email: formatted.email || prev.email || '',
                  phone: formatted.phone || prev.phone || '',
                  address: formatted.address || prev.address || '',
                  dateOfBirth: formatted.dateOfBirth || prev.dateOfBirth || '',
                  avatar: formatted.avatar || prev.avatar,
                };

                userRef.current = updated;
                setUser(updated);

                storage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
                store.dispatch(rtkUpdateProfile(updated));

                // Cache user details for future session restoration
                if (updated.email) {
                  storage.setItem(`user_cache_${updated.email.toLowerCase()}`, JSON.stringify(updated));
                }
                if (updated.phone) {
                  storage.setItem(`user_cache_${updated.phone}`, JSON.stringify(updated));
                }
              }
            }).catch(() => {
              // Silently ignore background refresh errors
            });

            // Auto-register device push token to backend ERP
            try {
              const devToken = `app_client_${Platform.OS}_${(parsed.phone || parsed.id || Date.now()).toString()}`;
              store.dispatch(
                notificationApi.endpoints.registerPushToken.initiate({
                  fcmToken: devToken,
                  platform: Platform.OS === 'ios' ? 'ios' : 'android',
                })
              );
            } catch (e) {
              // Ignore background token sync errors
            }
          }
        }
      } catch (e) {
        console.error('Error loading saved user session:', e);
      }
    })();
  }, []);

  /**
   * Refetches user profile from backend ERP and updates local state & storage.
   */
  const refreshUserProfile = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const savedToken =
        storage.getItemSync(AUTH_TOKEN_KEY) ||
        storage.getItemSync('auth_token') ||
        (await storage.getItem(AUTH_TOKEN_KEY)) ||
        (await storage.getItem('auth_token'));

      if (!savedToken) return null;

      const serverUser = await authService.getCurrentUser();
      if (serverUser) {
        const prev = userRef.current;
        const formatted = authService.formatUserProfile(serverUser, prev);
        const updated: UserProfile = {
          ...prev,
          ...formatted,
          name: (formatted.name && formatted.name !== 'User') ? formatted.name : (prev.name || 'User'),
          firstName: (formatted.firstName && formatted.firstName !== 'User') ? formatted.firstName : (prev.firstName || 'User'),
          email: formatted.email || prev.email || '',
          phone: formatted.phone || prev.phone || '',
          address: formatted.address || prev.address || '',
          dateOfBirth: formatted.dateOfBirth || prev.dateOfBirth || '',
          avatar: formatted.avatar || prev.avatar,
        };

        userRef.current = updated;
        setUser(updated);

        storage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
        store.dispatch(rtkUpdateProfile(updated));

        if (updated.email) {
          storage.setItem(`user_cache_${updated.email.toLowerCase()}`, JSON.stringify(updated));
        }
        if (updated.phone) {
          storage.setItem(`user_cache_${updated.phone}`, JSON.stringify(updated));
        }
        return updated;
      }
    } catch (e) {
      console.warn('[UserContext] refreshUserProfile error:', e);
    }
    return null;
  }, []);

  /**
   * Saves profile details to both backend ERP and local state.
   * Throws if backend network call fails.
   */
  const saveProfileToServer = useCallback(async (updatedFields: Partial<UserProfile>): Promise<UserProfile> => {
    const prev = userRef.current;
    const newName =
      updatedFields.name !== undefined && updatedFields.name !== ''
        ? updatedFields.name
        : prev.name;
    const computedFirstName =
      updatedFields.firstName || newName.trim().split(' ')[0] || newName;

    const updated: UserProfile = {
      ...prev,
      ...updatedFields,
      name: newName,
      firstName: computedFirstName,
    };

    userRef.current = updated;
    setUser(updated);

    storage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
    store.dispatch(rtkUpdateProfile(updated));

    if (updated.email) {
      storage.setItem(`user_cache_${updated.email.toLowerCase()}`, JSON.stringify(updated));
    }
    if (updated.phone) {
      storage.setItem(`user_cache_${updated.phone}`, JSON.stringify(updated));
    }

    try {
      const res = await authService.updateProfile(updated);
      if (res) {
        const serverFormatted = authService.formatUserProfile(res, updated);
        const finalized: UserProfile = {
          ...updated,
          ...serverFormatted,
          name: serverFormatted.name && serverFormatted.name !== 'User' ? serverFormatted.name : updated.name,
        };
        userRef.current = finalized;
        setUser(finalized);
        storage.setItem(USER_STORAGE_KEY, JSON.stringify(finalized));
        store.dispatch(rtkUpdateProfile(finalized));
        return finalized;
      }
    } catch (err) {
      console.warn('[UserContext] saveProfileToServer network error:', err);
      throw err;
    }

    return updated;
  }, []);

  const updateUser = useCallback((updatedFields: Partial<UserProfile>) => {
    const prev = userRef.current;
    const newName =
      updatedFields.name !== undefined && updatedFields.name !== ''
        ? updatedFields.name
        : prev.name;
    const computedFirstName =
      updatedFields.firstName || newName.trim().split(' ')[0] || newName;

    const updated: UserProfile = {
      ...prev,
      ...updatedFields,
      name: newName,
      firstName: computedFirstName,
    };

    userRef.current = updated;
    setUser(updated);

    storage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
    store.dispatch(rtkUpdateProfile(updated));

    // Cache updated profile by email and phone
    if (updated.email) {
      storage.setItem(`user_cache_${updated.email.toLowerCase()}`, JSON.stringify(updated));
    }
    if (updated.phone) {
      storage.setItem(`user_cache_${updated.phone}`, JSON.stringify(updated));
    }

    // Background sync to backend if any profile attributes changed
    const hasProfileFields =
      updatedFields.name !== undefined ||
      updatedFields.phone !== undefined ||
      updatedFields.dateOfBirth !== undefined ||
      updatedFields.address !== undefined ||
      updatedFields.avatar !== undefined;

    if (hasProfileFields) {
      authService.updateProfile(updated).catch((err) => {
        console.warn('[UserContext] Background profile sync failed:', err);
      });
    }
  }, []);

  const loginUser = useCallback((userData?: Partial<UserProfile>, token?: string) => {
    const prev = userRef.current;
    // Pick best name: incoming valid name > existing valid name > email prefix > 'User'
    const existingName = prev.name && prev.name !== 'User' ? prev.name : '';
    const incomingName = userData?.name && userData.name !== 'User' ? userData.name : '';
    const rawName =
      incomingName ||
      existingName ||
      (userData?.email ? userData.email.split('@')[0] : prev.email ? prev.email.split('@')[0] : 'User');
    const computedFirstName =
      userData?.firstName && userData.firstName !== 'User'
        ? userData.firstName
        : rawName.trim().split(' ')[0] || rawName;

    const newUser: UserProfile = {
      id: userData?.id || prev.id || `usr-${Date.now().toString().slice(-5)}`,
      name: rawName,
      firstName: computedFirstName,
      email: userData?.email || prev.email || '',
      phone: userData?.phone || prev.phone || '',
      dateOfBirth: userData?.dateOfBirth || prev.dateOfBirth || '',
      avatar: userData?.avatar || prev.avatar,
      address: userData?.address || prev.address || '',
      isVerified: true,
      savedAddressesCount: userData?.savedAddressesCount ?? prev.savedAddressesCount ?? 0,
    };

    userRef.current = newUser;
    setUser(newUser);
    setIsLoggedIn(true);
    setGlobalIsLoggedIn(true);

    storage.setItem(AUTH_STORAGE_KEY, 'true');
    storage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));
    store.dispatch(setCredentials({ user: newUser, token }));

    // Cache profile by email and phone for instant restoration on login
    if (newUser.email) {
      storage.setItem(`user_cache_${newUser.email.toLowerCase()}`, JSON.stringify(newUser));
    }
    if (newUser.phone) {
      storage.setItem(`user_cache_${newUser.phone}`, JSON.stringify(newUser));
    }

    if (token) {
      storage.setItem(AUTH_TOKEN_KEY, token);
    }

    // Auto-register device push token to backend ERP upon login
    try {
      const devToken = `app_client_${Platform.OS}_${(newUser.phone || newUser.id || Date.now()).toString()}`;
      store.dispatch(
        notificationApi.endpoints.registerPushToken.initiate({
          fcmToken: devToken,
          platform: Platform.OS === 'ios' ? 'ios' : 'android',
        })
      );
    } catch (e) {
      console.warn('[UserContext] Auto push token registration skipped:', e);
    }
  }, []);

  const logoutUser = useCallback(async () => {
    // 1. Grab token before clearing
    const existingToken =
      storage.getItemSync(AUTH_TOKEN_KEY) ||
      storage.getItemSync('auth_token') ||
      undefined;

    // 2. Instantly reset React state synchronously
    setIsLoggedIn(false);
    setGlobalIsLoggedIn(false);
    setUser(emptyUser);
    store.dispatch(rtkLogoutUser());

    // 3. Instantly wipe synchronous local storage so page reload never sees old session
    storage.removeItemSync(AUTH_STORAGE_KEY);
    storage.removeItemSync(USER_STORAGE_KEY);
    storage.removeItemSync(AUTH_TOKEN_KEY);
    storage.removeItemSync('auth_token');
    storage.removeItemSync('auth_user');

    // 4. Asynchronously wipe AsyncStorage
    await Promise.allSettled([
      storage.removeItem(AUTH_STORAGE_KEY),
      storage.removeItem(USER_STORAGE_KEY),
      storage.removeItem(AUTH_TOKEN_KEY),
      storage.removeItem('auth_token'),
      storage.removeItem('auth_user'),
    ]);

    // 5. Fire server logout in the background without blocking the UI
    authService.logout(existingToken).catch((e) => {
      console.warn('Logout API error:', e);
    });
  }, []);

  return (
    <UserContext.Provider
      value={{
        user,
        updateUser,
        saveProfileToServer,
        refreshUserProfile,
        isLoggedIn,
        loginUser,
        logoutUser,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
