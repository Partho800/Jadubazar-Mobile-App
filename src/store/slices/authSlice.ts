/**
 * Auth & User Redux Slice
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { storage } from '../../storage/storage';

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

export interface AuthState {
  user: UserProfile;
  token: string | null;
  isLoggedIn: boolean;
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

const initialState: AuthState = {
  user: emptyUser,
  token: null,
  isLoggedIn: false,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ user: Partial<UserProfile>; token?: string }>
    ) => {
      const incoming = action.payload.user;
      state.user = {
        ...state.user,
        ...incoming,
        id: incoming.id || state.user.id || `usr-${Date.now()}`,
        name: incoming.name || state.user.name || 'User',
        firstName: incoming.firstName || incoming.name?.split(' ')[0] || state.user.firstName || 'User',
        email: incoming.email ?? state.user.email,
        phone: incoming.phone ?? state.user.phone,
        address: incoming.address ?? state.user.address,
        isVerified: true,
      };
      if (action.payload.token) {
        state.token = action.payload.token;
      }
      state.isLoggedIn = true;

      storage.setItem('jadubazar_is_logged_in', 'true');
      storage.setItem('jadubazar_user_profile', JSON.stringify(state.user));
      if (action.payload.token) {
        storage.setItem('auth_token', action.payload.token);
      }
    },
    updateProfile: (state, action: PayloadAction<Partial<UserProfile>>) => {
      state.user = {
        ...state.user,
        ...action.payload,
      };
      storage.setItem('jadubazar_user_profile', JSON.stringify(state.user));
    },
    logoutUser: (state) => {
      state.user = emptyUser;
      state.token = null;
      state.isLoggedIn = false;

      storage.removeItemSync('jadubazar_is_logged_in');
      storage.removeItemSync('jadubazar_user_profile');
      storage.removeItemSync('auth_token');
      storage.removeItemSync('auth_user');
    },
  },
});

export const { setCredentials, updateProfile, logoutUser } = authSlice.actions;

export const selectCurrentUser = (state: { auth: AuthState }) => state.auth.user;
export const selectIsLoggedIn = (state: { auth: AuthState }) => state.auth.isLoggedIn;
export const selectAuthToken = (state: { auth: AuthState }) => state.auth.token;

export default authSlice.reducer;
