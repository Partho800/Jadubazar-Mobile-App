import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BottomTabNavigator } from './BottomTabNavigator';
import { CheckoutScreen } from '../screens/Checkout/CheckoutScreen';
import { OrderSuccessScreen } from '../screens/Checkout/OrderSuccessScreen';
import { OrderTrackingScreen } from '../screens/Orders/OrderTrackingScreen';
import { LiveTrackingMapScreen } from '../screens/Orders/LiveTrackingMapScreen';
import { OrdersScreen } from '../screens/Orders/OrdersScreen';
import { WishlistScreen } from '../screens/Wishlist/WishlistScreen';
import { ProfileScreen } from '../screens/Profile/ProfileScreen';
import { NotificationsScreen } from '../screens/Notifications/NotificationsScreen';
import { LoginScreen } from '../screens/Auth/Login/LoginScreen';
import { RegisterScreen } from '../screens/Auth/Register/RegisterScreen';
import { ForgotPasswordScreen } from '../screens/Auth/ForgotPassword/ForgotPasswordScreen';

const Stack = createNativeStackNavigator();

export const MainNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
      
      {/* Auth screens */}
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      
      {/* Supporting legacy & clean navigation route aliases */}
      <Stack.Screen name="CheckoutTab" component={CheckoutScreen} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} />
      
      <Stack.Screen name="OrderSuccessTab" component={OrderSuccessScreen} />
      <Stack.Screen name="OrderSuccess" component={OrderSuccessScreen} />
      
      <Stack.Screen name="OrderTrackingTab" component={OrderTrackingScreen} />
      <Stack.Screen name="OrderTracking" component={OrderTrackingScreen} />
      <Stack.Screen name="LiveTrackingMap" component={LiveTrackingMapScreen} />
      <Stack.Screen name="LiveTrackingMapScreen" component={LiveTrackingMapScreen} />
      
      <Stack.Screen name="OrdersTab" component={OrdersScreen} />
      <Stack.Screen name="Orders" component={OrdersScreen} />
      
      <Stack.Screen name="WishlistTab" component={WishlistScreen} />
      <Stack.Screen name="Wishlist" component={WishlistScreen} />
      
      <Stack.Screen name="ProfileTab" component={ProfileScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      
      <Stack.Screen name="NotificationsTab" component={NotificationsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="NotificationsScreen" component={NotificationsScreen} />
    </Stack.Navigator>
  );
};


