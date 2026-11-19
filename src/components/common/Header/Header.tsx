import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HeaderLogo } from './HeaderLogo';
import { rootNavigate } from '../../../navigation/navigationRef';
import { useTheme } from '../../../context/ThemeContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useCategory } from '../../../context/CategoryContext';
import { useMenuDrawer } from '../../../context/MenuDrawerContext';
import { fonts } from '../../../theme/theme';
import { AppText as Text } from '../AppText';

export interface CategoryItem {
  id: string;
  labelKey: string;
  iconName: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  activeBg?: string;
}

export const CATEGORIES: CategoryItem[] = [
  {
    id: 'ecommerce',
    labelKey: 'ecommerce',
    iconName: 'bag-handle-outline',
    iconColor: '#2563EB',
    activeBg: '#2563EB',
  },
  {
    id: 'grocery',
    labelKey: 'grocery',
    iconName: 'cart-outline',
    iconColor: '#059669',
    activeBg: '#059669',
  },
  {
    id: 'food',
    labelKey: 'foodDelivery',
    iconName: 'restaurant-outline',
    iconColor: '#FF6B00',
    activeBg: '#FF6B00',
  },
  {
    id: 'pharmacy',
    labelKey: 'pharmacy',
    iconName: 'medical-outline',
    iconColor: '#009689',
    activeBg: '#009689',
  },
  {
    id: 'services',
    labelKey: 'services',
    iconName: 'construct-outline',
    iconColor: '#432DD7',
    activeBg: '#432DD7',
  },
];

interface HeaderTopBarProps {
  onMenuPress?: () => void;
}

export const HeaderTopBar: React.FC<HeaderTopBarProps> = () => {
  return null;
};

interface HeaderCategoryBarProps {
  activeCategory?: string;
  onCategoryChange?: (categoryId: string) => void;
}

export const HeaderCategoryBar: React.FC<HeaderCategoryBarProps> = () => {
  return null;
};

interface HeaderProps {
  onMenuPress?: () => void;
  onCategoryChange?: (categoryId: string) => void;
}

export const Header: React.FC<HeaderProps> = () => {
  return <SafeAreaView edges={['top']} />;
};

const styles = StyleSheet.create({
  stickySafeArea: {
    zIndex: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  langContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    padding: 2,
  },
  langOption: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
  },
  langActivePill: {
    backgroundColor: '#2563EB',
  },
  langText: {
    fontSize: 13,
    fontWeight: '700',
  },
  langActiveText: {
    color: '#FFFFFF',
  },
  iconButton: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  divider: {
    height: 1,
    width: '100%',
  },
  categoryBarContainer: {
    paddingTop: 8,
    paddingBottom: 0,
  },
  categoryScrollContainer: {
    paddingHorizontal: 16,
    gap: 10,
    alignItems: 'center',
    paddingBottom: 2,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 22,
  },
  activeCategoryPill: {
    backgroundColor: '#2563EB',
  },
  inactiveCategoryPill: {
    borderWidth: 1,
  },
  categoryIcon: {
    marginRight: 6,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  activeCategoryText: {
    color: '#FFFFFF',
  },
});
