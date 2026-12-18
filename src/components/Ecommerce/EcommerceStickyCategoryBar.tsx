import React, { useRef, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory } from '../../context/CategoryContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { AppText as Text } from '../common/AppText';

export const STICKY_CATEGORY_BAR_HEIGHT = 50;

const VERTICAL_CATEGORIES = [
  {
    id: 'ecommerce',
    labelEn: 'Ecommerce',
    labelBn: 'ই-কমার্স',
    iconName: 'bag-handle-outline',
    iconColor: '#2563EB',
    activeBg: '#2563EB',
  },
  {
    id: 'grocery',
    labelEn: 'Grocery',
    labelBn: 'গ্রোসারি',
    iconName: 'cart-outline',
    iconColor: '#059669',
    activeBg: '#059669',
  },
  {
    id: 'food',
    labelEn: 'Food Delivery',
    labelBn: 'ফুড ডেলিভারি',
    iconName: 'restaurant-outline',
    iconColor: '#FF6B00',
    activeBg: '#FF6B00',
  },
  {
    id: 'pharmacy',
    labelEn: 'Pharmacy',
    labelBn: 'ফার্মেসি',
    iconName: 'medical-outline',
    iconColor: '#009689',
    activeBg: '#009689',
  },
  {
    id: 'services',
    labelEn: 'Services',
    labelBn: 'সার্ভিসেস',
    iconName: 'construct-outline',
    iconColor: '#432DD7',
    activeBg: '#432DD7',
  },
];

interface EcommerceStickyCategoryBarProps {
  onSelectCategory?: (categoryId: string) => void;
}

export const EcommerceStickyCategoryBar: React.FC<EcommerceStickyCategoryBarProps> = ({
  onSelectCategory,
}) => {
  const { theme, isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { activeCategory, setActiveCategory, subHeaderTabs } = useCategory();

  const iconMetaById: Record<string, { iconName: string; defaultColor: string }> = {
    ecommerce: { iconName: 'bag-handle-outline', defaultColor: '#2563EB' },
    grocery: { iconName: 'cart-outline', defaultColor: '#059669' },
    food: { iconName: 'restaurant-outline', defaultColor: '#FF6B00' },
    pharmacy: { iconName: 'medical-outline', defaultColor: '#009689' },
    services: { iconName: 'construct-outline', defaultColor: '#432DD7' },
    offers: { iconName: 'pricetag-outline', defaultColor: '#E11D48' },
  };

  const renderedCategories =
    subHeaderTabs.length > 0
      ? subHeaderTabs
          .filter((tab) => tab.id !== 'offers')
          .map((tab) => {
          const meta = iconMetaById[tab.id] || {
            iconName: 'grid-outline',
            defaultColor: '#2563EB',
          };
          const color = tab.color || meta.defaultColor;
          return {
            id: tab.id,
            labelEn: tab.label || tab.id,
            labelBn: tab.labelBn || tab.label || tab.id,
            iconName: meta.iconName,
            iconColor: color,
            activeBg: color,
            isComingSoon: Boolean(tab.isComingSoon),
            comingSoonMessage: tab.comingSoonMessage,
            comingSoonMessageBn: tab.comingSoonMessageBn,
          };
        })
      : VERTICAL_CATEGORIES.map((c) => ({
          ...c,
          isComingSoon: false,
          comingSoonMessage: '',
          comingSoonMessageBn: '',
        }));

  const handlePress = (cat: (typeof renderedCategories)[number]) => {
    if (cat.isComingSoon) {
      Alert.alert(
        isBangla ? cat.labelBn : cat.labelEn,
        isBangla
          ? cat.comingSoonMessageBn || 'শীঘ্রই আসছে!'
          : cat.comingSoonMessage || 'Coming soon!'
      );
      return;
    }

    if (cat.id === 'offers') {
      rootNavigate('OffersTab');
      return;
    }

    if (onSelectCategory) {
      onSelectCategory(cat.id);
    } else {
      setActiveCategory(cat.id);
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.background,
          borderBottomColor: isDarkMode
            ? 'rgba(51, 65, 85, 0.5)'
            : 'rgba(226, 232, 240, 0.7)',
        },
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {renderedCategories.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              activeOpacity={0.78}
              onPress={() => handlePress(cat)}
              style={[
                styles.pill,
                {
                  backgroundColor: isActive
                    ? cat.activeBg
                    : isDarkMode
                    ? '#1E293B'
                    : '#F1F5F9',
                  borderColor: isActive
                    ? cat.activeBg
                    : isDarkMode
                    ? '#334155'
                    : '#E2E8F0',
                },
              ]}
            >
              <Ionicons
                name={cat.iconName as any}
                size={16}
                color={isActive ? '#FFFFFF' : cat.iconColor}
                style={styles.pillIcon}
              />
              <Text
                style={[
                  styles.pillText,
                  {
                    color: isActive
                      ? '#FFFFFF'
                      : isDarkMode
                      ? '#F1F5F9'
                      : '#334155',
                  },
                ]}
              >
                {isBangla ? cat.labelBn : cat.labelEn}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

export function useStickyCategoryScroll() {
  const lastScrollY = useRef(0);
  const isVisibleRef = useRef(true);
  const menuTranslateY = useRef(new Animated.Value(0)).current;

  const setStickyMenuVisible = useCallback(
    (visible: boolean) => {
      if (isVisibleRef.current === visible) return;
      isVisibleRef.current = visible;
      Animated.timing(menuTranslateY, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }).start();
    },
    [menuTranslateY]
  );

  const resetStickyMenu = useCallback(() => {
    lastScrollY.current = 0;
    setStickyMenuVisible(true);
  }, [setStickyMenuVisible]);

  const handleStickyScroll = useCallback(
    (currentY: number, layoutHeight: number, contentHeight?: number) => {
      const dy = currentY - lastScrollY.current;
      const isAtBottomBounce =
        Boolean(contentHeight) &&
        currentY + layoutHeight >= (contentHeight || 0) - 12;

      if (currentY <= 10) {
        setStickyMenuVisible(true);
      } else if (dy > 6 && currentY > 36) {
        setStickyMenuVisible(false);
      } else if (dy < -4 && !isAtBottomBounce) {
        setStickyMenuVisible(true);
      }
      lastScrollY.current = currentY;
    },
    [setStickyMenuVisible]
  );

  return { menuTranslateY, resetStickyMenu, handleStickyScroll };
}

export const stickyBarSharedStyles = StyleSheet.create({
  contentWrapper: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  stickyWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    elevation: 6,
  },
});

const styles = StyleSheet.create({
  container: {
    height: STICKY_CATEGORY_BAR_HEIGHT,
    width: '100%',
    justifyContent: 'center',
    borderBottomWidth: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillIcon: {
    marginRight: 6,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
