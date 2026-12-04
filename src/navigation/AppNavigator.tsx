import React from 'react';
import { View, StyleSheet, StatusBar as RNStatusBar } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '../context/ThemeContext';
import { MainNavigator } from './MainNavigator';
import { CategoryBottomSheetModal } from '../components/Category/CategoryBottomSheetModal';
import { MenuDrawerModal } from '../components/common/Header/MenuDrawerModal';
import { AccountSideDrawer } from '../components/common/Header/AccountSideDrawer';
import { SupportChatFloatingButton } from '../components/common/SupportChatFloatingButton';
import { PromoPopupBanner } from '../components/common/PromoPopupBanner';
import { VariantPickerModal } from '../components/common/VariantPickerModal';

export const AppNavigator: React.FC = () => {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <RNStatusBar
        barStyle={theme.statusBarStyle === 'dark' ? 'dark-content' : 'light-content'}
      />
      <StatusBar style={theme.statusBarStyle} />
      <MainNavigator />
      <SupportChatFloatingButton />
      <CategoryBottomSheetModal />
      <MenuDrawerModal />
      <AccountSideDrawer />
      <PromoPopupBanner />
      <VariantPickerModal />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
