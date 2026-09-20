import * as Location from 'expo-location';
import { PermissionsAndroid, Platform, Alert } from 'react-native';

/**
 * Requests essential app permissions on app startup or when entering key features.
 * Handles Android runtime permission popups and iOS/Web permission dialogs.
 */
export const requestAppStartupPermissions = async (): Promise<boolean> => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    console.log('Location permission status on startup:', status);

    if (Platform.OS === 'android') {
      const permissionsToRequest: any[] = [
        PermissionsAndroid.PERMISSIONS.CALL_PHONE,
      ];

      // Add camera and storage permissions if available
      if (PermissionsAndroid.PERMISSIONS.CAMERA) {
        permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.CAMERA);
      }
      if (PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE) {
        permissionsToRequest.push(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
      }

      await PermissionsAndroid.requestMultiple(permissionsToRequest);
    }

    return status === Location.PermissionStatus.GRANTED;
  } catch (err) {
    console.warn('App startup permissions error:', err);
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
