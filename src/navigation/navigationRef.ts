import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef<any>();

export function rootNavigate(name: string, params?: any) {
  if (navigationRef.isReady()) {
    try {
      (navigationRef as any).navigate(name, params);
    } catch (e) {
      console.warn('rootNavigate error', e);
    }
  }
}
