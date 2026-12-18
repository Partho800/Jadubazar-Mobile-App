import React from 'react';
import { View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

WebBrowser.maybeCompleteAuthSession();
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { ThemeProvider } from './src/context/ThemeContext';
import { LanguageProvider } from './src/context/LanguageContext';
import { ProductProvider } from './src/context/ProductContext';
import { ServiceProvider } from './src/context/ServiceContext';
import { CategoryProvider } from './src/context/CategoryContext';
import { ScrollProvider } from './src/context/ScrollContext';
import { FlyToCartProvider } from './src/context/FlyToCartContext';
import { MenuDrawerProvider } from './src/context/MenuDrawerContext';
import { UserProvider } from './src/context/UserContext';
import { CallProvider } from './src/context/CallContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { navigationRef } from './src/navigation/navigationRef';

import { requestAppStartupPermissions } from './src/utils/permissionHelper';
import {
  initializePushNotificationChannels,
  setupNotificationListeners,
} from './src/services/pushNotificationService';

import { Provider } from 'react-redux';
import { store } from './src/store';
import { LoadingMascot } from './src/components/common/LoadingMascot';

export default function App() {
  React.useEffect(() => {
    const timer = setTimeout(() => {
      requestAppStartupPermissions();
      initializePushNotificationChannels();
      setupNotificationListeners();
    }, 150);

    return () => clearTimeout(timer);
  }, []);

  const [fontsLoaded, fontError] = useFonts({
    'LiAdorNoirrit': require('./src/assets/fonts/LiAdorNoirrit-Regular.ttf'),
    'LiAdorNoirrit-Regular': require('./src/assets/fonts/LiAdorNoirrit-Regular.ttf'),
    'LiAdorNoirrit-SemiBold': require('./src/assets/fonts/LiAdorNoirrit-SemiBold.ttf'),
    'LiAdorNoirrit-Bold': require('./src/assets/fonts/LiAdorNoirrit-Bold.ttf'),
    'Geist-Regular': require('./src/assets/fonts/Geist-Regular.ttf'),
    'Geist-Medium': require('./src/assets/fonts/Geist-Medium.ttf'),
    'Geist-SemiBold': require('./src/assets/fonts/Geist-SemiBold.ttf'),
    'Geist-Bold': require('./src/assets/fonts/Geist-Bold.ttf'),
  });

  if (fontError) {
    console.warn('Font loading error:', fontError);
  }

  if (!fontsLoaded && !fontError) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F172A' }}>
        <LoadingMascot size={130} />
      </View>
    );
  }

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <ThemeProvider>
          <LanguageProvider>
            <UserProvider>
              <CallProvider>
                <ProductProvider>
                <ServiceProvider>
                  <CategoryProvider>
                    <ScrollProvider>
                      <FlyToCartProvider>
                        <MenuDrawerProvider>
                          <NavigationContainer ref={navigationRef}>
                            <AppNavigator />
                          </NavigationContainer>
                        </MenuDrawerProvider>
                      </FlyToCartProvider>
                    </ScrollProvider>
                  </CategoryProvider>
                </ServiceProvider>
              </ProductProvider>
              </CallProvider>
            </UserProvider>
          </LanguageProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </Provider>
  );
}


