import { useEffect } from 'react';
import { TurboModuleRegistry, NativeModules } from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';

WebBrowser.maybeCompleteAuthSession();

export interface GoogleAuthResult {
  name: string;
  email: string;
  picture?: string;
  given_name?: string;
  id?: string;
  idToken?: string;
}

interface UseGoogleSignInOptions {
  onSuccess: (user: GoogleAuthResult) => void;
  onError?: (error: string) => void;
}

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const IS_CONFIGURED =
  !!WEB_CLIENT_ID &&
  WEB_CLIENT_ID !== 'your-web-client-id.apps.googleusercontent.com';

// Safe placeholder: Google.useAuthRequest must always be called (React hooks rules)
const SAFE_CLIENT_ID = IS_CONFIGURED ? WEB_CLIENT_ID : 'placeholder.apps.googleusercontent.com';

// Safe Native module detection (Expo Go vs Development/Production Build)
const isNativeGoogleSigninAvailable = (): boolean => {
  try {
    const hasTurbo =
      typeof TurboModuleRegistry?.get === 'function' &&
      TurboModuleRegistry.get('RNGoogleSignin') !== null;
    const hasBridge = Boolean((NativeModules as any)?.RNGoogleSignin);
    return Boolean(hasTurbo || hasBridge);
  } catch {
    return false;
  }
};

let nativeGoogleModule: any = null;

const getNativeGoogleSignin = () => {
  if (nativeGoogleModule) return nativeGoogleModule;
  if (!isNativeGoogleSigninAvailable()) return null;

  try {
    const module = require('@react-native-google-signin/google-signin');
    if (module?.GoogleSignin && IS_CONFIGURED) {
      module.GoogleSignin.configure({
        webClientId: WEB_CLIENT_ID,
        offlineAccess: false,
      });
    }
    nativeGoogleModule = module;
    return nativeGoogleModule;
  } catch {
    return null;
  }
};

export const useGoogleSignIn = ({ onSuccess, onError }: UseGoogleSignInOptions) => {
  // Expo Auth Request for fallback (Web/Expo Go)
  const [, response, promptAsync] = Google.useAuthRequest({
    webClientId: SAFE_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || SAFE_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || SAFE_CLIENT_ID,
    selectAccount: true,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const { authentication } = response;
      if (authentication?.accessToken) {
        fetchUserInfo(authentication.accessToken, authentication?.idToken);
      }
    } else if (response?.type === 'error') {
      onError?.('Google sign-in failed. Please try again.');
    }
  }, [response]);

  const fetchUserInfo = async (accessToken: string, idToken?: string) => {
    try {
      const res = await fetch('https://www.googleapis.com/userinfo/v2/me', {
        headers: { Authorization: 'Bearer ' + accessToken },
      });
      const data = await res.json();
      onSuccess({
        name: data.name || data.given_name || 'Google User',
        email: data.email || '',
        picture: data.picture,
        given_name: data.given_name,
        id: data.id,
        idToken,
      });
    } catch {
      onError?.('Failed to fetch user info from Google.');
    }
  };

  const signIn = async () => {
    if (!IS_CONFIGURED) {
      onError?.('GOOGLE_CLIENT_ID_NOT_CONFIGURED');
      return;
    }

    // Try 1: Native Google Sign-In (if running in Development Build / APK with RNGoogleSignin native module)
    try {
      const nativeModule = getNativeGoogleSignin();
      if (nativeModule?.GoogleSignin && typeof nativeModule.GoogleSignin.hasPlayServices === 'function') {
        await nativeModule.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        const signInResult: any = await nativeModule.GoogleSignin.signIn();

        // Support both v13+ (data.user) and earlier shapes
        const googleUser = signInResult?.data?.user || signInResult?.user;
        const idToken = signInResult?.data?.idToken || signInResult?.idToken;

        if (googleUser && googleUser.email) {
          onSuccess({
            name: googleUser.name || googleUser.givenName || 'Google User',
            email: googleUser.email,
            picture: googleUser.photo,
            given_name: googleUser.givenName,
            id: googleUser.id,
            idToken,
          });
          return;
        }
      }
    } catch (nativeErr: any) {
      const statusCodes = nativeGoogleModule?.statusCodes;
      if (
        nativeErr?.code === statusCodes?.SIGN_IN_CANCELLED ||
        nativeErr?.message?.includes('CANCELLED') ||
        nativeErr?.message?.includes('canceled')
      ) {
        return;
      }

      // If running inside APK where Native Google Sign-In exists, do NOT open web browser fallback
      if (isNativeGoogleSigninAvailable()) {
        const errorMsg =
          nativeErr?.code === 10 || nativeErr?.message?.includes('10')
            ? 'Google Sign-In configuration mismatch (Developer Error 10). Please ensure Android SHA-1 fingerprint is added in Google Cloud Console.'
            : nativeErr?.message || 'Google sign-in failed.';
        onError?.(errorMsg);
        return;
      }
    }

    // Try 2: Fallback to Expo AuthSession (Expo Go / Browser)
    try {
      await promptAsync();
    } catch (e: any) {
      onError?.(e?.message || 'Google sign-in failed.');
    }
  };

  return { signIn };
};
