import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { storage } from '../storage/storage';
import { API_BASE_URL, API_SECRET_KEY } from '../api/config';
import { rootNavigate } from '../navigation/navigationRef';

export const FCM_STORAGE_KEY = 'fcm_device_token';
export const FCM_SYNC_TIME_KEY = 'fcm_token_last_synced';

/**
 * Configure Foreground Notification Behavior.
 * Ensures notifications always show as a heads-up banner at the top of the mobile screen,
 * play sound, and show badge, just like WhatsApp or top e-commerce apps.
 */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Initializes High-Priority Android Notification Channels for heads-up top banners.
 */
export async function initializePushNotificationChannels(): Promise<void> {
  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'JaduBazar Alerts & Notifications',
        importance: Notifications.AndroidImportance.MAX, // Pops down from the top of the mobile screen
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#F59E0B',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
      });

      await Notifications.setNotificationChannelAsync('orders', {
        name: 'Order Tracking & Delivery',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#10B981',
        showBadge: true,
      });

      await Notifications.setNotificationChannelAsync('incoming_calls', {
        name: 'Incoming Voice Calls',
        importance: Notifications.AndroidImportance.MAX,
        sound: 'default',
        vibrationPattern: [0, 500, 500, 500],
        lightColor: '#FFBE00',
        enableVibrate: true,
        showBadge: true,
      });
    } catch (e) {
      console.warn('[PushNotificationService] Error setting notification channels:', e);
    }
  }
}

/**
 * Requests push notification permissions on device.
 */
export async function requestPushNotificationPermission(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    return finalStatus === 'granted';
  } catch (e) {
    console.warn('[PushNotificationService] Permission check error:', e);
    return false;
  }
}

/**
 * Retrieves the stored FCM token or fetches real device token / generates persistent device token.
 */
export async function getOrGenerateDeviceToken(): Promise<string> {
  try {
    const existing = await storage.getItem(FCM_STORAGE_KEY);
    if (existing && typeof existing === 'string' && existing.trim().length > 0) {
      return existing.trim();
    }

    // Try fetching device push token from native OS
    try {
      const tokenObj = await Notifications.getDevicePushTokenAsync();
      if (tokenObj?.data && typeof tokenObj.data === 'string') {
        const nativeToken = tokenObj.data.trim();
        await storage.setItem(FCM_STORAGE_KEY, nativeToken);
        return nativeToken;
      }
    } catch {
      // In development / Expo Go or unsupported simulators, fallback to persistent unique identifier
    }

    // Fallback: generate persistent unique device token
    const randomSuffix = Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
    const newToken = `fcm_${Platform.OS}_${randomSuffix}`;
    await storage.setItem(FCM_STORAGE_KEY, newToken);
    return newToken;
  } catch {
    return `fcm_${Platform.OS}_${Date.now().toString(36)}`;
  }
}

export interface PushTokenRegistrationResult {
  success: boolean;
  message: string;
  token?: string;
  platform?: string;
}

/**
 * Registers the device push token to backend ERP via POST /api/ecommerce/notifications/token
 * Sends Content-Type: application/json, Authorization: Bearer <token>, and x-api-secret headers.
 */
export async function registerDevicePushToken(
  customFcmToken?: string
): Promise<PushTokenRegistrationResult> {
  try {
    await initializePushNotificationChannels();
    await requestPushNotificationPermission();

    const fcmToken = customFcmToken || (await getOrGenerateDeviceToken());
    const platform = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'web' ? 'web' : 'android';
    const baseUrl = API_BASE_URL.replace(/\/+$/, '');
    const token = (await storage.getItem('auth_token')) || storage.getItemSync('auth_token');
    const secret =
      API_SECRET_KEY ||
      process.env.EXPO_PUBLIC_API_SECRET ||
      process.env.API_SECRET_KEY ||
      '';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
    if (secret) headers['x-api-secret'] = secret;
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const payload = {
      fcmToken,
      platform,
    };

    const response = await fetch(`${baseUrl}/notifications/token`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => null);

    if (response.ok && data?.success) {
      await storage.setItem(FCM_STORAGE_KEY, data.token || fcmToken);
      await storage.setItem(FCM_SYNC_TIME_KEY, new Date().toISOString());
      return {
        success: true,
        message: data.message || 'Device push token registered successfully.',
        token: data.token || fcmToken,
        platform: data.platform || platform,
      };
    } else {
      return {
        success: false,
        message: data?.message || `Failed to register token (HTTP ${response.status})`,
        token: fcmToken,
        platform,
      };
    }
  } catch (error: any) {
    console.warn('[PushNotificationService] Failed to register push token:', error);
    return {
      success: false,
      message: error?.message || 'Network error registering push token',
    };
  }
}

/**
 * Instantly triggers a system push notification banner from the top of the mobile screen.
 * Works both when the app is in the foreground and background!
 */
export async function displayLocalPushNotification(
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<string> {
  await initializePushNotificationChannels();
  return await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: data || {},
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
      badge: 1,
    },
    trigger: null, // Display immediately as a top drop-down banner!
  });
}

/**
 * Displays a high-priority incoming call heads-up notification when app is backgrounded.
 */
export async function displayIncomingCallNotification(
  callerName: string,
  data: Record<string, any>
): Promise<string> {
  await initializePushNotificationChannels();
  return await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Incoming Voice Call',
      body: `${callerName} is calling you on JaduBazar`,
      data: { ...data, type: 'incoming_call' },
      sound: 'default',
      priority: Notifications.AndroidNotificationPriority.MAX,
      badge: 1,
    },
    trigger: null,
  });
}

let incomingCallHandler: ((data: Record<string, any>) => void) | null = null;
let pendingIncomingCallData: Record<string, any> | null = null;

export function registerIncomingCallHandler(
  handler: (data: Record<string, any>) => void
): () => void {
  incomingCallHandler = handler;
  if (pendingIncomingCallData) {
    const data = pendingIncomingCallData;
    pendingIncomingCallData = null;
    handler(data);
  }
  return () => {
    if (incomingCallHandler === handler) {
      incomingCallHandler = null;
    }
  };
}

/**
 * Sets up global listener for when user taps on a push notification from the phone's notification shade.
 */
let responseListenerSubscription: any = null;

export function setupNotificationListeners(): void {
  if (responseListenerSubscription) return;

  const handleResponseData = (data: Record<string, any> | undefined) => {
    if (!data) return;
    if (data.type === 'incoming_call' || data.callId) {
      if (incomingCallHandler) {
        incomingCallHandler(data);
      } else {
        pendingIncomingCallData = data;
      }
      return;
    }
    if (data.orderId) {
      rootNavigate('OrderTracking', { orderId: data.orderId });
    } else {
      rootNavigate('Notifications');
    }
  };

  // Handle cold-start tap when app was killed
  Notifications.getLastNotificationResponseAsync()
    .then((lastResponse) => {
      if (lastResponse) {
        handleResponseData(lastResponse.notification.request.content.data as Record<string, any>);
      }
    })
    .catch(() => {});

  responseListenerSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
    try {
      const data = response.notification.request.content.data as Record<string, any>;
      handleResponseData(data);
    } catch (e) {
      console.warn('[PushNotificationService] Error handling notification tap:', e);
    }
  });
}
