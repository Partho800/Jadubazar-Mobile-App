import * as Location from 'expo-location';
import { PermissionsAndroid, Platform, Alert } from 'react-native';
import { requestPushNotificationPermission } from '../services/pushNotificationService';

/**
 * Requests essential app permissions on app startup or when entering key features.
 * Handles Android runtime permission popups and iOS/Web permission dialogs.
 */
export const requestAppStartupPermissions = async (): Promise<boolean> => {
  // Run safely in background without blocking the UI thread or Expo Go event loop
  try {
    // 1. Notification Permission (for Heads-up Push Banners)
    requestPushNotificationPermission().catch(() => {});

    // 2. Location Permission
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status !== Location.PermissionStatus.GRANTED) {
      // Non-blocking request only if not already determined
      const req = await Location.requestForegroundPermissionsAsync();
      return req.status === Location.PermissionStatus.GRANTED;
    }
    return true;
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
 * Specifically requests Phone Call permission for calling support or delivery rider.
 */
export const requestCallPermission = async (isBangla: boolean = false): Promise<boolean> => {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CALL_PHONE,
        {
          title: isBangla ? 'ফোন কল পারমিশন প্রয়োজন' : 'Phone Call Permission',
          message: isBangla
            ? 'রাইডার বা হেল্পডেস্কে সরাসরি কল করতে ফোন কল অনুমতি দিন।'
            : 'JaduBazar needs Phone Call permission to connect you with delivery riders and support.',
          buttonPositive: isBangla ? 'অনুমতি দিন' : 'OK',
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn('Call permission error:', err);
      return false;
    }
  }

  return true;
};
