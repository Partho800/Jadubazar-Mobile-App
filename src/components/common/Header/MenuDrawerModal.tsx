import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
  Platform,
  DeviceEventEmitter,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { rootNavigate } from '../../../navigation/navigationRef';
import { useMenuDrawer } from '../../../context/MenuDrawerContext';
import { useTheme } from '../../../context/ThemeContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useUser } from '../../../context/UserContext';
import { AppText as Text } from '../AppText';
import { useLogoutMutation } from '../../../api/rtk/authApi';

interface MenuDrawerModalProps {
  onNavigateToTab?: (tabName: string) => void;
}

export const MenuDrawerModal: React.FC<MenuDrawerModalProps> = ({ onNavigateToTab }) => {
  const insets = useSafeAreaInsets();
  const topPadding = insets.top > 0 ? insets.top + 8 : (Platform.OS === 'ios' ? 44 : 20);
  const { isMenuDrawerOpen, closeMenuDrawer } = useMenuDrawer();
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { user, isLoggedIn, logoutUser } = useUser();
  const [logoutMutation] = useLogoutMutation();
  const [searchQuery, setSearchQuery] = useState('');

  if (!isMenuDrawerOpen) return null;

  const logoSource = isDarkMode
    ? require('../../../assets/images/jadubazar-logo-dark.webp')
    : require('../../../assets/images/jadubazar-logo-light.png');

  const handleNavPress = (tabName: string, params?: any) => {
    closeMenuDrawer();
    if (tabName === 'ProfileTab' && params?.viewMode) {
      DeviceEventEmitter.emit('SWITCH_PROFILE_TAB', params.viewMode);
    }
    if (onNavigateToTab) {
      onNavigateToTab(tabName);
    } else {
      try {
        rootNavigate('MainTabs', { screen: tabName, params });
        rootNavigate(tabName, params);
      } catch (e) {
        console.log('Navigation error', e);
      }
    }
  };

  const handleSearchSubmit = () => {
    closeMenuDrawer();
    const query = searchQuery.trim();
    rootNavigate('MainTabs', { screen: 'SearchTab', params: { query } });
    rootNavigate('SearchTab', { query });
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

  const userName = user?.name || user?.firstName || 'Raju';
  const initialLetter = userName.charAt(0).toUpperCase() || 'R';

  // 4 Core Clean Menu Items: Dashboard first, Cart removed
  const cleanMenuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: 'grid-outline',
      onPress: () =>
        handleNavPress('ProfileTab', { viewMode: 'dashboard', timestamp: Date.now() }),
    },
    {
      id: 'orders',
      label: 'Orders',
      icon: 'clipboard-outline',
      onPress: () => handleNavPress('OrdersTab'),
    },
    {
      id: 'wishlist',
      label: 'Wishlist',
      icon: 'heart-outline',
      onPress: () => handleNavPress('WishlistTab'),
    },
    {
      id: 'notifications',
      label: isBangla ? 'নোটিফিকেশন' : 'Notifications',
      icon: 'notifications-outline',
      onPress: () => handleNavPress('Notifications'),
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: 'settings-outline',
      onPress: () =>
        handleNavPress('ProfileTab', { viewMode: 'settings', timestamp: Date.now() }),
    },
  ];

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          zIndex: 99999,
          elevation: 99999,
          justifyContent: 'flex-start',
        },
      ]}
    >
      {/* 1. Backdrop Tap Area */}
      <TouchableOpacity
        activeOpacity={1}
        onPress={closeMenuDrawer}
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isDarkMode ? 'rgba(0, 0, 0, 0.72)' : 'rgba(0, 0, 0, 0.45)',
          },
        ]}
      />

      {/* 2. Top Drawer Card matching Image 1 */}
      <View
        style={{
          width: '100%',
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 24,
          paddingTop: topPadding,
          paddingBottom: 18,
          backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
          borderBottomWidth: 1,
          borderBottomColor: isDarkMode ? '#1E293B' : '#E2E8F0',
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.3,
          shadowRadius: 18,
          elevation: 28,
        }}
      >
        {/* Top Close Drag Bar */}
        <View
          style={{
            alignItems: 'center',
            paddingBottom: 8,
          }}
        >
          <View
            style={{
              width: 38,
              height: 4,
              borderRadius: 2,
              backgroundColor: isDarkMode ? '#334155' : '#CBD5E1',
            }}
          />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: 6 }}
          keyboardShouldPersistTaps="handled"
        >
          {!isLoggedIn ? (
            /* --- LOGGED OUT AUTH VIEW --- */
            <View className="py-2 px-1">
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

              <View className="flex-row gap-3 mb-2 mt-2">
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
            /* --- LOGGED IN MENU VIEW MATCHING IMAGE 1 --- */
            <View>
              {/* 1. Search Box matching Image 1 */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: isDarkMode ? '#1E293B' : '#F8FAFC',
                  borderWidth: 1,
                  borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                  borderRadius: 14,
                  paddingHorizontal: 14,
                  paddingVertical: Platform.OS === 'ios' ? 10 : 8,
                  marginBottom: 16,
                }}
              >
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onSubmitEditing={handleSearchSubmit}
                  returnKeyType="search"
                  placeholder="Search groceries, food, medicine, services..."
                  placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                  style={{
                    flex: 1,
                    fontSize: 14,
                    color: isDarkMode ? '#F8FAFC' : '#0F172A',
                    padding: 0,
                  }}
                />
                <TouchableOpacity activeOpacity={0.7} onPress={handleSearchSubmit}>
                  <Ionicons
                    name="search-outline"
                    size={20}
                    color={isDarkMode ? '#94A3B8' : '#64748B'}
                  />
                </TouchableOpacity>
              </View>

              {/* 2. Four Clean Menu Items matching Image 1 */}
              <View style={{ gap: 4, marginBottom: 8 }}>
                {cleanMenuItems.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.7}
                    onPress={item.onPress}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 12,
                      paddingHorizontal: 8,
                      borderRadius: 12,
                    }}
                  >
                    <Ionicons
                      name={item.icon as any}
                      size={22}
                      color={isDarkMode ? '#94A3B8' : '#64748B'}
                      style={{ marginRight: 16, width: 24 }}
                    />
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: '700',
                        color: isDarkMode ? '#F1F5F9' : '#334155',
                      }}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* 3. Divider */}
              <View
                style={{
                  height: 1,
                  backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                  marginVertical: 8,
                }}
              />

              {/* 4. Bottom User Profile Row matching Image 1 */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 6,
                  paddingTop: 8,
                  paddingBottom: 4,
                }}
              >
                {/* Left: Square Avatar + User Name */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    handleNavPress('ProfileTab', { viewMode: 'dashboard', timestamp: Date.now() })
                  }
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      backgroundColor: isDarkMode ? '#1E293B' : '#EFF6FF',
                      borderWidth: 1,
                      borderColor: '#93C5FD',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 18, fontWeight: '900', color: '#2563EB' }}>
                      {initialLetter}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 16,
                      fontWeight: '800',
                      color: isDarkMode ? '#F8FAFC' : '#1E293B',
                      flex: 1,
                    }}
                  >
                    {userName}
                  </Text>
                </TouchableOpacity>

                {/* Right: Red Exit / Logout Icon */}
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={async () => {
                    closeMenuDrawer();
                    try {
                      await logoutMutation().unwrap();
                    } catch (e) {}
                    await logoutUser();
                    rootNavigate('MainTabs', { screen: 'HomeTab' });
                  }}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  style={{
                    padding: 6,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  accessibilityLabel="Log Out"
                >
                  <Ionicons name="exit-outline" size={24} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
};
