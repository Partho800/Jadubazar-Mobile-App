import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  ScrollView,
  TouchableWithoutFeedback,
  Image,
  ActivityIndicator,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { rootNavigate } from '../../../navigation/navigationRef';
import { useMenuDrawer } from '../../../context/MenuDrawerContext';
import { useTheme } from '../../../context/ThemeContext';
import { useCategory } from '../../../context/CategoryContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useUser } from '../../../context/UserContext';
import { fonts } from '../../../theme/theme';
import { DefaultUserAvatar } from '../DefaultUserAvatar';
import { AppText as Text } from '../AppText';
import { useLogoutMutation } from '../../../api/rtk/authApi';

interface MenuDrawerModalProps {
  onNavigateToTab?: (tabName: string) => void;
}

export const MenuDrawerModal: React.FC<MenuDrawerModalProps> = ({ onNavigateToTab }) => {
  const insets = useSafeAreaInsets();
  const topSafeArea = Math.max(
    insets.top,
    Platform.OS === 'android' ? (RNStatusBar.currentHeight || 0) : 0,
    Platform.OS === 'ios' ? 44 : 24
  );
  const containerPaddingTop = Math.max(topSafeArea, 24) + 8;

  const { isMenuDrawerOpen, closeMenuDrawer } = useMenuDrawer();
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { user, isLoggedIn, loginUser, logoutUser } = useUser();
  const { activeCategoryColor } = useCategory();
  const [logoutMutation] = useLogoutMutation();

  // Profile Menu active item state (default is 'dashboard')
  const [activeMenuItem, setActiveMenuItem] = useState<string>('dashboard');

  useEffect(() => {
    if (isMenuDrawerOpen) {
      setActiveMenuItem('dashboard');
    }
  }, [isMenuDrawerOpen]);

  if (!isMenuDrawerOpen) return null;

  const logoSource = isDarkMode
    ? require('../../../assets/images/jadubazar-logo-dark.webp')
    : require('../../../assets/images/jadubazar-logo-light.png');

  const handleNavPress = (tabName: string, params?: any) => {
    closeMenuDrawer();
    if (onNavigateToTab) {
      onNavigateToTab(tabName);
    } else {
      try {
        rootNavigate(tabName, params);
      } catch (e) {
        console.log('Navigation error', e);
      }
    }
  };

  const navigateToAuthScreen = (target: 'Login' | 'Register') => {
    closeMenuDrawer();
    try {
      if (target === 'Register') {
        rootNavigate('Login', { tab: 'register' });
      } else {
        rootNavigate('Login', { tab: 'login' });
      }
    } catch (e) {
      console.log('Auth navigation error', e);
    }
  };

  const menuItems = [
    {
      id: 'dashboard',
      label: isBangla ? 'ড্যাশবোর্ড' : 'Dashboard',
      icon: 'grid-outline',
      onPress: () => handleNavPress('ProfileTab', { viewMode: 'dashboard', timestamp: Date.now() }),
    },
    {
      id: 'settings',
      label: isBangla ? 'প্রোফাইল সেটিংস' : 'Profile Settings',
      icon: 'person-outline',
      onPress: () => handleNavPress('ProfileTab', { viewMode: 'settings', timestamp: Date.now() }),
    },
    {
      id: 'delivery',
      label: isBangla ? 'ডেলিভারি ম্যান' : 'Delivery Man',
      icon: 'bicycle-outline',
      onPress: () => handleNavPress('ProfileTab', { viewMode: 'delivery', timestamp: Date.now() }),
    },
    {
      id: 'orders',
      label: isBangla ? 'আমার অর্ডারসমূহ' : 'My Orders',
      icon: 'clipboard-outline',
      onPress: () => handleNavPress('OrdersTab'),
    },
    {
      id: 'bookings',
      label: isBangla ? 'সার্ভিস বুকিং' : 'Service Bookings',
      icon: 'book-outline',
      onPress: () => handleNavPress('OrdersTab'),
    },
    {
      id: 'wishlist',
      label: isBangla ? 'উইশলিস্ট ম্যানেজার' : 'Wishlist Manager',
      icon: 'heart-outline',
      onPress: () => handleNavPress('WishlistTab'),
    },
    {
      id: 'addresses',
      label: isBangla ? 'সংরক্ষিত ঠিকানা' : 'Saved Addresses',
      icon: 'location-outline',
      onPress: () => handleNavPress('ProfileTab', { viewMode: 'addresses', timestamp: Date.now() }),
    },
    {
      id: 'notifications',
      label: isBangla ? 'নোটিফিকেশন' : 'Notifications',
      icon: 'notifications-outline',
      onPress: () => handleNavPress('ProfileTab', { viewMode: 'notifications', timestamp: Date.now() }),
    },
    {
      id: 'reviews',
      label: isBangla ? 'আমার রিভিউসমূহ' : 'My Reviews',
      icon: 'star-outline',
      onPress: () => handleNavPress('ProfileTab', { viewMode: 'reviews', timestamp: Date.now() }),
    },
  ];

  return (
    <Modal
      visible={isMenuDrawerOpen}
      animationType="slide"
      transparent={true}
      onRequestClose={closeMenuDrawer}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={closeMenuDrawer}>
        <View className={`flex-1 justify-start ${isDarkMode ? 'bg-black/75' : 'bg-black/40'}`}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View
              style={{ paddingTop: containerPaddingTop }}
              className={`w-full max-h-[95vh] rounded-b-[28px] pb-6 shadow-2xl border-b ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              {/* Top Drag Pill & Close Button Header */}
              <View className="flex-row items-center justify-between px-5 pb-3">
                {/* Left Spacer for center balance */}
                <View className="w-9 h-9" />

                {/* Center Drag Handle Pill */}
                <View
                  className={`w-10 h-1.5 rounded-full ${
                    isDarkMode ? 'bg-slate-700' : 'bg-slate-300'
                  }`}
                />

                {/* Right Close Button */}
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={closeMenuDrawer}
                  hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
                  className={`w-9 h-9 rounded-full items-center justify-center ${
                    isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                  }`}
                  accessibilityLabel="Close Menu"
                >
                  <Ionicons name="close" size={20} color={isDarkMode ? '#94A3B8' : '#475569'} />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: 20 }}
                keyboardShouldPersistTaps="handled"
              >
                {!isLoggedIn ? (
                  /* --- LOGGED OUT AUTH BUTTONS VIEW --- */
                  <View className="py-2 px-1">
                    {/* Clickable Brand Logo & Title Header */}
                    <TouchableOpacity
                      onPress={() => navigateToAuthScreen('Login')}
                      activeOpacity={0.85}
                      className="items-center mb-4 mt-1"
                    >
                      <Image source={logoSource} style={{ width: 170, height: 46 }} resizeMode="contain" />
                      <Text
                        className={`text-xl font-extrabold text-center mt-2 mb-1 ${
                          isDarkMode ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {isBangla ? 'যদুবাজারে স্বাগতম' : 'Welcome to JaduBazar'}
                      </Text>
                      <Text
                        className={`text-xs text-center px-4 ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {isBangla
                          ? 'আপনার অ্যাকাউন্টে সাইন ইন করুন অথবা নতুন অ্যাকাউন্ট তৈরি করুন'
                          : 'Sign in to your account or create a new one to continue'}
                      </Text>
                    </TouchableOpacity>

                    {/* Action Buttons in 1 Row */}
                    <View className="flex-row gap-3 mb-2 mt-2">
                      {/* Sign In Button */}
                      <TouchableOpacity
                        className="flex-1 h-12 bg-[#FFBE00] rounded-2xl justify-center items-center shadow-md flex-row"
                        onPress={() => navigateToAuthScreen('Login')}
                        activeOpacity={0.88}
                      >
                        <Ionicons name="log-in-outline" size={18} color="#000000" style={{ marginRight: 6 }} />
                        <Text className="text-black text-sm font-bold">
                          {isBangla ? 'সাইন ইন' : 'Sign In'}
                        </Text>
                      </TouchableOpacity>

                      {/* Register Button */}
                      <TouchableOpacity
                        className={`flex-1 h-12 border rounded-2xl justify-center items-center flex-row ${
                          isDarkMode ? 'bg-slate-800/80 border-slate-700' : 'bg-slate-100 border-slate-200'
                        }`}
                        onPress={() => navigateToAuthScreen('Register')}
                        activeOpacity={0.88}
                      >
                        <Ionicons
                          name="person-add-outline"
                          size={18}
                          color={isDarkMode ? '#F8FAFC' : '#1E293B'}
                          style={{ marginRight: 6 }}
                        />
                        <Text
                          className={`text-sm font-bold ${
                            isDarkMode ? 'text-slate-100' : 'text-slate-800'
                          }`}
                        >
                          {isBangla ? 'রেজিস্টার' : 'Register'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  /* --- USER PROFILE DASHBOARD MENU (LOGGED IN) --- */
                  <>
                    {/* 1. USER PROFILE HEADER */}
                    <View className="flex-row items-center px-2 pt-1 pb-4">
                      <View className="mr-3.5">
                        <DefaultUserAvatar
                          uri={user.avatar}
                          size={50}
                          isDarkMode={isDarkMode}
                          borderColor="#F59E0B"
                        />
                      </View>
                      <View className="flex-1">
                        <Text
                          className={`text-base font-black tracking-tight ${
                            isDarkMode ? 'text-slate-50' : 'text-slate-900'
                          }`}
                        >
                          {user.name}
                        </Text>
                        <Text
                          className={`text-xs font-semibold mt-0.5 ${
                            isDarkMode ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {user.email}
                        </Text>
                      </View>
                    </View>

                    {/* HORIZONTAL DIVIDER LINE */}
                    <View
                      className={`h-[1px] w-full my-2 ${
                        isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                      }`}
                    />

                    {/* 2. ACCOUNT MENU ITEMS LIST WITH ACTIVE HIGHLIGHT */}
                    <View className="gap-1 px-1 py-2">
                      {menuItems.map((item) => {
                        const isActive = activeMenuItem === item.id;
                        return (
                          <TouchableOpacity
                            key={item.id}
                            activeOpacity={0.85}
                            onPress={() => {
                              setActiveMenuItem(item.id);
                              item.onPress();
                            }}
                            style={{
                              backgroundColor: isActive ? activeCategoryColor : 'transparent',
                            }}
                            className={`flex-row items-center gap-3.5 px-3.5 py-3 rounded-xl ${
                              isActive
                                ? 'shadow-sm active:scale-[0.99]'
                                : 'active:bg-slate-100 dark:active:bg-slate-800'
                            }`}
                          >
                            <Ionicons
                              name={item.icon as any}
                              size={20}
                              color={isActive ? '#FFFFFF' : isDarkMode ? '#94A3B8' : '#475569'}
                            />
                            <Text
                              className={`text-sm ${
                                isActive
                                  ? 'font-black text-white'
                                  : isDarkMode
                                  ? 'font-bold text-slate-200'
                                  : 'font-bold text-slate-700'
                              }`}
                            >
                              {item.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}

                      {/* LOG OUT BUTTON */}
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={async () => {
                          closeMenuDrawer();
                          try {
                            await logoutMutation().unwrap();
                          } catch (e) {}
                          await logoutUser();
                          rootNavigate('MainTabs', { screen: 'HomeTab' });
                        }}
                        className={`flex-row items-center gap-3.5 px-3.5 py-3 rounded-xl mt-2 ${
                          isDarkMode ? 'bg-slate-800/60' : 'bg-slate-100'
                        }`}
                      >
                        <Ionicons name="log-out-outline" size={20} color="#E11D48" />
                        <Text className="text-sm font-bold text-rose-600">
                          {isBangla ? 'লগ আউট' : 'Log Out'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};


