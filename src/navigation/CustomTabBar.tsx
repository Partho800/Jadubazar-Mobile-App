import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Animated,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useCategory } from '../context/CategoryContext';
import { useMenuDrawer } from '../context/MenuDrawerContext';
import { AppText as Text } from '../components/common/AppText';
import { cartStore } from '../store/cartStore';

export const CustomTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { activeCategoryColor, openCategorySheet } = useCategory();
  const { isMenuDrawerOpen, openMenuDrawer } = useMenuDrawer();
  const [cartCount, setCartCount] = useState(cartStore.getTotalCount());

  // Animation values for Pop / Hop bounce when adding items to cart
  const badgeScale = useRef(new Animated.Value(1)).current;
  const badgeY = useRef(new Animated.Value(0)).current;

  // Scale animation for center button on press
  const centerScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    return cartStore.subscribe(() => {
      const newCount = cartStore.getTotalCount();
      setCartCount(newCount);

      // Trigger Hop / Bounce Pop Animation
      badgeScale.setValue(0.5);
      badgeY.setValue(-10);

      Animated.parallel([
        Animated.spring(badgeScale, {
          toValue: 1,
          friction: 3,
          tension: 140,
          useNativeDriver: true,
        }),
        Animated.spring(badgeY, {
          toValue: 0,
          friction: 4,
          tension: 140,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [badgeScale, badgeY]);

  const handleCenterPressIn = () => {
    Animated.spring(centerScale, {
      toValue: 0.92,
      useNativeDriver: true,
      friction: 4,
    }).start();
  };

  const handleCenterPressOut = () => {
    Animated.spring(centerScale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 4,
    }).start();
  };

  const getTranslatedLabel = (routeName: string, rawLabel: any) => {
    switch (routeName) {
      case 'HomeTab':
        return isBangla ? 'হোম' : 'Home';
      case 'SearchTab':
        return isBangla ? 'সার্চ' : 'Explore';
      case 'CartTab':
        return isBangla ? 'কার্ট' : 'Cart';
      case 'MenuTab':
        return isBangla ? 'মেনু' : 'Menu';
      default:
        return typeof rawLabel === 'string' ? rawLabel : routeName;
    }
  };

  const getIconName = (routeName: string, focused: boolean): keyof typeof Ionicons.glyphMap => {
    switch (routeName) {
      case 'HomeTab':
        return focused ? 'home' : 'home-outline';
      case 'SearchTab':
        return focused ? 'search' : 'search-outline';
      case 'CartTab':
        return focused ? 'bag-handle' : 'bag-handle-outline';
      case 'MenuTab':
        return focused ? 'menu' : 'menu-outline';
      default:
        return 'square-outline';
    }
  };

  const routesToRender = ['HomeTab', 'SearchTab', 'CategoriesTab', 'CartTab', 'MenuTab'];

  return (
    <View style={styles.containerPointerEvents} pointerEvents="box-none">
      <View
        style={[
          styles.tabBarContainer,
          isDarkMode ? styles.darkTabBar : styles.lightTabBar,
        ]}
      >
        {routesToRender.map((routeName) => {
          const route = state.routes.find((r) => r.name === routeName);
          if (!route) return null;

          const { options } = descriptors[route.key];
          const currentActiveRoute = state.routes[state.index];
          const isMenuTab = route.name === 'MenuTab';
          const isFocused = isMenuTab ? isMenuDrawerOpen : currentActiveRoute?.key === route.key;
          const isCenterTab = route.name === 'CategoriesTab';
          const isCartTab = route.name === 'CartTab';

          const label =
            options.tabBarLabel !== undefined
              ? options.tabBarLabel
              : options.title !== undefined
              ? options.title
              : route.name;

          const onPress = () => {
            if (route.name === 'CategoriesTab') {
              openCategorySheet();
              return;
            }

            if (route.name === 'MenuTab') {
              openMenuDrawer();
              return;
            }

            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          // 1. Center Tab: Elevated Circular Floating Button matching Image 1
          if (isCenterTab) {
            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel || 'Categories'}
                testID={(options as any).tabBarTestID}
                onPress={onPress}
                onLongPress={onLongPress}
                onPressIn={handleCenterPressIn}
                onPressOut={handleCenterPressOut}
                activeOpacity={0.9}
                hitSlop={{ top: 20, bottom: 10, left: 12, right: 12 }}
                style={styles.centerTabItem}
              >
                <Animated.View
                  style={[
                    styles.centerCircle,
                    {
                      backgroundColor: activeCategoryColor,
                      shadowColor: activeCategoryColor,
                      borderColor: isDarkMode ? '#0F172A' : '#FFFFFF',
                      transform: [{ scale: centerScale }],
                    },
                  ]}
                >
                  <Ionicons name="grid" size={24} color="#FFFFFF" />
                </Animated.View>
              </TouchableOpacity>
            );
          }

          // 2. Regular Symmetrical Tabs (Home, Search, Cart, Menu)
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={(options as any).tabBarTestID}
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.7}
              style={styles.tabItem}
            >
              <View style={styles.iconContainer}>
                <Ionicons
                  name={getIconName(route.name, isFocused)}
                  size={22}
                  color={
                    isFocused
                      ? activeCategoryColor
                      : isDarkMode
                      ? '#94A3B8'
                      : '#64748B'
                  }
                />

                {/* Cart Item Badge with Hop / Bounce animation */}
                {isCartTab && cartCount > 0 && (
                  <Animated.View
                    style={[
                      styles.cartBadge,
                      {
                        borderColor: isDarkMode ? '#0F172A' : '#FFFFFF',
                        backgroundColor:
                          activeCategoryColor === '#EF4444' ? '#E11D48' : '#EF4444',
                        transform: [
                          { scale: badgeScale },
                          { translateY: badgeY },
                        ],
                      },
                    ]}
                  >
                    <Text style={styles.badgeText}>{cartCount}</Text>
                  </Animated.View>
                )}
              </View>

              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  {
                    color: isFocused
                      ? activeCategoryColor
                      : isDarkMode
                      ? '#94A3B8'
                      : '#64748B',
                    fontWeight: isFocused ? '800' : '600',
                  },
                ]}
              >
                {getTranslatedLabel(route.name, label)}
              </Text>

              {/* Elegant Active Indicator Pill Dot */}
              {isFocused ? (
                <View
                  style={[
                    styles.activeIndicator,
                    { backgroundColor: activeCategoryColor },
                  ]}
                />
              ) : (
                <View style={styles.inactiveIndicator} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  containerPointerEvents: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 16,
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 1000,
  },
  tabBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    height: 64,
    borderRadius: 34,
    paddingHorizontal: 8,
    overflow: 'visible',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 16,
  },
  lightTabBar: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.9)',
  },
  darkTabBar: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.8)',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 64,
    paddingVertical: 4,
  },
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 24,
  },
  tabLabel: {
    fontSize: 10.5,
    marginTop: 2,
    textAlign: 'center',
    letterSpacing: 0.15,
  },
  activeIndicator: {
    width: 12,
    height: 3,
    borderRadius: 1.5,
    marginTop: 3,
  },
  inactiveIndicator: {
    width: 12,
    height: 3,
    marginTop: 3,
    backgroundColor: 'transparent',
  },
  centerTabItem: {
    width: 66,
    alignItems: 'center',
    justifyContent: 'center',
    height: 64,
    zIndex: 30,
  },
  centerCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
    borderWidth: 4,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 14,
  },
  cartBadge: {
    position: 'absolute',
    top: -5,
    right: -10,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 12,
  },
});
