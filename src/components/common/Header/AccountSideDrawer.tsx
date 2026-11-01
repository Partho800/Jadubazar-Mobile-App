import React, { useEffect, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Dimensions,
  Animated,
  Platform,
  DeviceEventEmitter,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { rootNavigate } from '../../../navigation/navigationRef';
import { useMenuDrawer } from '../../../context/MenuDrawerContext';
import { useTheme } from '../../../context/ThemeContext';
import { useUser } from '../../../context/UserContext';
import { AppText as Text } from '../AppText';
import { useLogoutMutation } from '../../../api/rtk/authApi';
import { openGlobalSupportChat } from '../SupportChatFloatingButton';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.82, 330);

export const AccountSideDrawer: React.FC = () => {
  const insets = useSafeAreaInsets();
  const topPadding = insets.top > 0 ? insets.top + 10 : (Platform.OS === 'ios' ? 48 : 24);
  const bottomPadding = insets.bottom > 0 ? insets.bottom + 10 : 20;

  const {
    isAccountSideDrawerOpen,
    closeAccountSideDrawer,
    sideDrawerActiveTab,
    setSideDrawerActiveTab,
  } = useMenuDrawer();

  const { isDarkMode } = useTheme();
  const { user, logoutUser } = useUser();
  const [logoutMutation] = useLogoutMutation();

  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isAccountSideDrawerOpen) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -DRAWER_WIDTH,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isAccountSideDrawerOpen, slideAnim, fadeAnim]);

  if (!isAccountSideDrawerOpen) return null;

  const handleNavPress = (tabName: string, activeId: string, params?: any) => {
    setSideDrawerActiveTab(activeId);
    closeAccountSideDrawer();
    if (tabName === 'ProfileTab' && params?.viewMode) {
      DeviceEventEmitter.emit('SWITCH_PROFILE_TAB', params.viewMode);
    }
    try {
      rootNavigate('MainTabs', { screen: tabName, params });
      rootNavigate(tabName, params);
    } catch (e) {
      console.log('Navigation error', e);
    }
  };

  const userName = user?.name || user?.firstName || 'Raju';
  const userEmail = user?.email || 'parthosamadder00@gmail.com';
  const initialLetter = userName.charAt(0).toUpperCase() || 'R';

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: 'grid-outline',
      onPress: () =>
        handleNavPress('ProfileTab', 'dashboard', { viewMode: 'dashboard', timestamp: Date.now() }),
    },
    {
      id: 'settings',
      label: 'Profile Settings',
      icon: 'person-outline',
      onPress: () =>
        handleNavPress('ProfileTab', 'settings', { viewMode: 'settings', timestamp: Date.now() }),
    },
    {
      id: 'orders',
      label: 'My Orders',
      icon: 'clipboard-outline',
      onPress: () => handleNavPress('OrdersTab', 'orders'),
    },
    {
      id: 'support',
      label: 'Customer Support Chat',
      icon: 'headset-outline',
      isLive: true,
      onPress: () => {
        closeAccountSideDrawer();
        openGlobalSupportChat();
      },
    },
    {
      id: 'bookings',
      label: 'Service Bookings',
      icon: 'book-outline',
      onPress: () => handleNavPress('OrdersTab', 'bookings'),
    },
    {
      id: 'wishlist',
      label: 'Wishlist Manager',
      icon: 'heart-outline',
      onPress: () => handleNavPress('WishlistTab', 'wishlist'),
    },
    {
      id: 'addresses',
      label: 'Saved Addresses',
      icon: 'location-outline',
      onPress: () =>
        handleNavPress('ProfileTab', 'addresses', { viewMode: 'addresses', timestamp: Date.now() }),
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: 'notifications-outline',
      onPress: () =>
        handleNavPress('ProfileTab', 'notifications', { viewMode: 'notifications', timestamp: Date.now() }),
    },
    {
      id: 'reviews',
      label: 'My Reviews',
      icon: 'star-outline',
      onPress: () =>
        handleNavPress('ProfileTab', 'reviews', { viewMode: 'reviews', timestamp: Date.now() }),
    },
  ];

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* 1. Backdrop */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isDarkMode ? 'rgba(0, 0, 0, 0.72)' : 'rgba(0, 0, 0, 0.45)',
            opacity: fadeAnim,
            zIndex: 99998,
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={StyleSheet.absoluteFill}
          onPress={closeAccountSideDrawer}
        />
      </Animated.View>

      {/* 2. Sliding Left Sheet (Image 3) */}
      <Animated.View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: DRAWER_WIDTH,
          backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
          zIndex: 99999,
          elevation: 32,
          paddingTop: topPadding,
          paddingBottom: bottomPadding,
          transform: [{ translateX: slideAnim }],
          shadowColor: '#000000',
          shadowOffset: { width: 4, height: 0 },
          shadowOpacity: 0.35,
          shadowRadius: 16,
        }}
      >
        {/* Top User Header Row: Avatar, Name, Email & Close Icon */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 18,
            paddingBottom: 16,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            {/* Circle Avatar with Initial */}
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: isDarkMode ? '#1E293B' : '#EFF6FF',
                borderWidth: 1.5,
                borderColor: '#3B82F6',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: '900', color: '#2563EB' }}>
                {initialLetter}
              </Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 16,
                  fontWeight: '800',
                  color: isDarkMode ? '#F8FAFC' : '#0F172A',
                }}
              >
                {userName}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 11,
                  fontWeight: '500',
                  color: isDarkMode ? '#94A3B8' : '#64748B',
                  marginTop: 2,
                }}
              >
                {userEmail}
              </Text>
            </View>
          </View>

          {/* Close "X" Button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={closeAccountSideDrawer}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
              marginLeft: 8,
            }}
          >
            <Ionicons name="close" size={20} color={isDarkMode ? '#94A3B8' : '#64748B'} />
          </TouchableOpacity>
        </View>

        {/* Divider */}
        <View
          style={{
            height: 1,
            backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
            marginBottom: 8,
          }}
        />

        {/* Menu Items List */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 6 }}
        >
          {menuItems.map((item) => {
            const isActive = sideDrawerActiveTab === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.8}
                onPress={item.onPress}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  borderRadius: 14,
                  backgroundColor: isActive ? '#2563EB' : 'transparent',
                  marginVertical: 2,
                }}
              >
                <Ionicons
                  name={item.icon as any}
                  size={20}
                  color={isActive ? '#FFFFFF' : isDarkMode ? '#94A3B8' : '#475569'}
                  style={{ marginRight: 12 }}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 14,
                    fontWeight: isActive ? '800' : '600',
                    color: isActive ? '#FFFFFF' : isDarkMode ? '#E2E8F0' : '#334155',
                  }}
                >
                  {item.label}
                </Text>

                {item.isLive && (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#DCFCE7',
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 10,
                      gap: 4,
                    }}
                  >
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: '#16A34A',
                      }}
                    />
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#16A34A' }}>
                      Live
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}

          {/* LOG OUT BUTTON */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={async () => {
              closeAccountSideDrawer();
              try {
                await logoutMutation().unwrap();
              } catch (e) {}
              await logoutUser();
              rootNavigate('MainTabs', { screen: 'HomeTab' });
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 14,
              paddingVertical: 12,
              borderRadius: 14,
              marginTop: 10,
            }}
          >
            <Ionicons
              name="log-out-outline"
              size={20}
              color="#E11D48"
              style={{ marginRight: 12 }}
            />
            <Text
              style={{
                fontSize: 14,
                fontWeight: '700',
                color: '#E11D48',
              }}
            >
              Log Out
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>
    </View>
  );
};
