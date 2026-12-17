import * as Location from 'expo-location';
import { PermissionsAndroid, Platform, Alert } from 'react-native';
import { requestRecordingPermissionsAsync } from 'expo-audio';
import { requestPushNotificationPermission } from '../services/pushNotificationService';

/**
 * Requests essential app permissions on app startup or when entering key features.
 * Handles Android runtime permission popups and iOS/Web permission dialogs.
 */
export const requestAppStartupPermissions = async (): Promise<boolean> => {
  // Run safely in background without blocking the UI thread or Expo Go event loop.
  // Note: Location permission is NOT requested on cold startup (requested contextually on Checkout/Address detection)
  // to comply with Google Play UX & privacy best practices.
  try {
    // 1. Notification Permission (for Heads-up Push Banners)
    const granted = await requestPushNotificationPermission().catch(() => false);
    return granted;
  } catch (err) {
    // Silently ignore startup permission check in Expo Go
    return false;
  }
};

/**
 * Specifically requests Location permission for Checkout & Delivery Address detection.
 */
export const requestLocationPermission = async (isBangla: boolean = false): Promise<boolean> => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === Location.PermissionStatus.GRANTED) {
      return true;
    } else {
      Alert.alert(
        isBangla ? 'লোকেশন পারমিশন প্রয়োজন' : 'Location Permission Required',
        isBangla
          ? 'আপনার সঠিক ডেলিভারি ঠিকানা অটো-ডিটেক্ট করতে লোকেশন পারমিশন অনুমতি দিন।'
          : 'Please grant location permission to auto-detect your delivery address.'
      );
      return false;
    }
  } catch (err) {
    console.warn('Location permission error:', err);
    return false;
  }
};

/**
 * Specifically requests Microphone permission for in-app app-to-app voice calls with support or delivery rider.
 */
export const requestMicrophonePermission = async (isBangla: boolean = false): Promise<boolean> => {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: isBangla ? 'মাইক্রোফোন পারমিশন প্রয়োজন' : 'Microphone Permission',
          message: isBangla
            ? 'রাইডার বা হেল্পডেস্কের সাথে অ্যাপ-টু-অ্যাপ ভয়েস কল করতে মাইক্রোফোন অনুমতি দিন।'
            : 'JaduBazar needs Microphone permission for in-app voice calls with delivery riders and support.',
          buttonPositive: isBangla ? 'অনুমতি দিন' : 'OK',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn('Microphone permission error:', err);
      return false;
    }
  }

  try {
    const { granted } = await requestRecordingPermissionsAsync();
    return granted;
  } catch (err) {
    console.warn('iOS Microphone permission error:', err);
    return true;
  }
};
