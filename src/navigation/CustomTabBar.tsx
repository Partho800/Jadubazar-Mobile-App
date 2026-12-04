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
import { useFlyToCart } from '../context/FlyToCartContext';
import { useProduct } from '../context/ProductContext';
import { useService } from '../context/ServiceContext';
import { AppText as Text } from '../components/common/AppText';
import { cartStore } from '../store/cartStore';

export const CustomTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { activeCategoryColor, isCategorySheetOpen, openCategorySheet, closeCategorySheet } = useCategory();
  const { isMenuDrawerOpen, openMenuDrawer, closeMenuDrawer } = useMenuDrawer();
  const { closeProductDetails } = useProduct();
  const { closeServiceDetails } = useService();
  const { setCartTarget } = useFlyToCart();
  const cartIconRef = useRef<any>(null);
  const [cartCount, setCartCount] = useState(cartStore.getTotalCount());

  // Animation values for Pop / Hop bounce when adding items to cart
  const badgeScale = useRef(new Animated.Value(1)).current;
  const badgeY = useRef(new Animated.Value(0)).current;

  // Scale animation for active floating circular button
  const activeScale = useRef(new Animated.Value(1)).current;

  const activeKey = isMenuDrawerOpen
    ? 'MenuTab'
    : isCategorySheetOpen
    ? 'CategoriesTab'
    : state.routes[state.index]?.name;

  useEffect(() => {
    activeScale.setValue(0.86);
    Animated.spring(activeScale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 5,
      tension: 150,
    }).start();
  }, [activeKey, activeScale]);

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

  const handleActivePressIn = () => {
    Animated.spring(activeScale, {
      toValue: 0.92,
      useNativeDriver: true,
      friction: 4,
    }).start();
  };

  const handleActivePressOut = () => {
    Animated.spring(activeScale, {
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
        return isBangla ? 'সার্চ' : 'Search';
      case 'CategoriesTab':
        return isBangla ? 'ক্যাটাগরি' : 'Categories';
      case 'OffersTab':
        return isBangla ? 'অফার' : 'Offers';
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
      case 'CategoriesTab':
        return focused ? 'grid' : 'grid-outline';
      case 'OffersTab':
        return focused ? 'gift' : 'gift-outline';
      case 'CartTab':
        return focused ? 'bag-handle' : 'bag-handle-outline';
      case 'MenuTab':
        return focused ? 'menu' : 'menu-outline';
      default:
        return 'square-outline';
    }
  };

  const routesToRender = ['HomeTab', 'CategoriesTab', 'OffersTab', 'CartTab', 'SearchTab'];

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
          const isCenterTab = route.name === 'CategoriesTab';
          const isCartTab = route.name === 'CartTab';
          const isFocused = isMenuTab
            ? isMenuDrawerOpen
            : isCenterTab
            ? isCategorySheetOpen || (!isMenuDrawerOpen && currentActiveRoute?.key === route.key)
            : !isMenuDrawerOpen && !isCategorySheetOpen && currentActiveRoute?.key === route.key;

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

            if (route.name === 'HomeTab') {
              closeProductDetails();
              closeServiceDetails();
              closeCategorySheet();
              closeMenuDrawer();
              navigation.navigate('HomeTab');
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

          const cartBadgeView =
            isCartTab && cartCount > 0 ? (
              <Animated.View
                style={[
                  styles.cartBadge,
                  isFocused ? styles.activeCircleBadgePos : null,
                  {
                    borderColor: isDarkMode ? '#0F172A' : '#FFFFFF',
                    backgroundColor:
                      activeCategoryColor === '#EF4444' ? '#E11D48' : '#EF4444',
                    transform: [{ scale: badgeScale }, { translateY: badgeY }],
                  },
                ]}
              >
                <Text style={styles.badgeText}>{cartCount}</Text>
              </Animated.View>
            ) : null;

          // Whichever tab is currently active renders as the elevated circular floating button
          if (isFocused) {
            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={{ selected: true }}
                accessibilityLabel={options.tabBarAccessibilityLabel || getTranslatedLabel(route.name, label)}
                testID={(options as any).tabBarTestID}
                onPress={onPress}
                onLongPress={onLongPress}
                onPressIn={handleActivePressIn}
                onPressOut={handleActivePressOut}
                activeOpacity={0.9}
                hitSlop={{ top: 20, bottom: 10, left: 8, right: 8 }}
                style={styles.activeTabItem}
              >
                <Animated.View
                  style={[
                    styles.activeCircle,
                    {
                      backgroundColor: activeCategoryColor,
                      shadowColor: activeCategoryColor,
                      transform: [{ scale: activeScale }],
                    },
                  ]}
                >
                  <Ionicons
                    name={getIconName(route.name, true)}
                    size={24}
                    color="#FFFFFF"
                  />
                  {cartBadgeView}
                </Animated.View>
              </TouchableOpacity>
            );
          }

          // All inactive tabs (including center CategoriesTab by default) render as symmetrical items
          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={{}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={(options as any).tabBarTestID}
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.7}
              style={styles.tabItem}
            >
              <View
                ref={isCartTab ? cartIconRef : undefined}
                onLayout={
                  isCartTab
                    ? () => {
                        setTimeout(() => {
                          cartIconRef.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
                            if (w > 0 && h > 0) {
                              setCartTarget(x + w / 2, y + h / 2);
                            }
                          });
                        }, 80);
                      }
                    : undefined
                }
                style={styles.iconContainer}
              >
                <Ionicons
                  name={getIconName(route.name, false)}
                  size={22}
                  color={isDarkMode ? '#94A3B8' : '#64748B'}
                />
                {cartBadgeView}
              </View>

              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  {
                    color: isDarkMode ? '#94A3B8' : '#64748B',
                    fontWeight: '600',
                  },
                ]}
              >
                {getTranslatedLabel(route.name, label)}
              </Text>

              <View style={styles.inactiveIndicator} />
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
  inactiveIndicator: {
    width: 12,
    height: 3,
    marginTop: 3,
    backgroundColor: 'transparent',
  },
  activeTabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 64,
    zIndex: 30,
  },
  activeCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -26,
    position: 'relative',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 14,
  },
  activeCircleBadgePos: {
    top: -2,
    right: -2,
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
