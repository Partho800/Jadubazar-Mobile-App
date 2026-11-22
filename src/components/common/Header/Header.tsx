import React, { useState, useRef, useCallback } from 'react';
import {
  StyleSheet,
  View,
  TouchableOpacity,
  TextInput,
  Image,
  Keyboard,
  Pressable,
  ActivityIndicator,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { HeaderLogo } from './HeaderLogo';
import { rootNavigate } from '../../../navigation/navigationRef';
import { useTheme } from '../../../context/ThemeContext';
import { useLanguage } from '../../../context/LanguageContext';
import { useProduct } from '../../../context/ProductContext';
import { useService } from '../../../context/ServiceContext';
import { cartStore } from '../../../store/cartStore';
import { useSearchGlobalQuery, SearchProductItem } from '../../../api/rtk/searchApi';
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
  { id: 'ecommerce', labelKey: 'ecommerce', iconName: 'bag-handle-outline', iconColor: '#2563EB', activeBg: '#2563EB' },
  { id: 'grocery', labelKey: 'grocery', iconName: 'cart-outline', iconColor: '#059669', activeBg: '#059669' },
  { id: 'food', labelKey: 'foodDelivery', iconName: 'restaurant-outline', iconColor: '#FF6B00', activeBg: '#FF6B00' },
  { id: 'pharmacy', labelKey: 'pharmacy', iconName: 'medical-outline', iconColor: '#009689', activeBg: '#009689' },
  { id: 'services', labelKey: 'services', iconName: 'construct-outline', iconColor: '#432DD7', activeBg: '#432DD7' },
];

export const HeaderTopBar: React.FC<any> = () => null;
export const HeaderCategoryBar: React.FC<any> = () => null;

const VERTICAL_COLORS: Record<string, string> = {
  ecommerce: '#2563EB',
  grocery: '#059669',
  food: '#FF6B00',
  pharmacy: '#009689',
  services: '#432DD7',
};

export interface HeaderProps {
  onMenuPress?: () => void;
  onCategoryChange?: (categoryId: string) => void;
  showSearchBar?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  showSearchBar = true,
}) => {
  const { theme, isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { openProductDetails } = useProduct();
  const { openServiceDetails } = useService();

  const [searchQuery, setSearchQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [addedItemId, setAddedItemId] = useState<string | null>(null);
  const searchInputRef = useRef<any>(null);

  const trimmedQuery = searchQuery.trim();

  // RTK Query for live product search
  const {
    data: searchResults = [],
    isLoading,
    isFetching,
  } = useSearchGlobalQuery(
    { query: trimmedQuery, vertical: 'all', limit: 8 },
    { skip: !trimmedQuery }
  );

  const isDropdownOpen = showSearchBar && isFocused && trimmedQuery.length > 0;

  const handleClear = useCallback(() => {
    setSearchQuery('');
    searchInputRef.current?.focus();
  }, []);

  const handleDismiss = useCallback(() => {
    setIsFocused(false);
    Keyboard.dismiss();
  }, []);

  const handleLogoPress = useCallback(() => {
    handleDismiss();
    setSearchQuery('');
    rootNavigate('HomeTab');
  }, [handleDismiss]);

  const handleSelectProduct = useCallback((item: SearchProductItem) => {
    handleDismiss();
    setSearchQuery('');

    if (item.categoryKey === 'services') {
      openServiceDetails({
        id: item.id,
        title: item.name,
        price: item.price,
        rating: item.rating,
        reviewsCount: item.reviews,
        imageUrl: item.imageUrl,
        description: item.description,
      });
    } else {
      openProductDetails({
        id: item.id,
        title: item.name,
        brand: item.brand,
        category: item.categoryLabel,
        price: item.priceFormatted,
        oldPrice: item.oldPriceFormatted,
        rating: item.rating,
        reviewsCount: item.reviews,
        imageUrl: item.imageUrl,
        description: item.description,
      });
    }
    rootNavigate('HomeTab');
  }, [handleDismiss, openServiceDetails, openProductDetails]);

  const handleQuickAdd = useCallback((item: SearchProductItem) => {
    cartStore.addItem({
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.imageUrl,
    });
    setAddedItemId(item.id);
    setTimeout(() => {
      setAddedItemId(null);
    }, 1800);
  }, []);

  const handleSubmitSearch = useCallback(() => {
    if (!trimmedQuery) return;
    handleDismiss();
    rootNavigate('SearchTab', { initialQuery: trimmedQuery, query: trimmedQuery });
  }, [trimmedQuery, handleDismiss]);

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={[styles.headerContainer, { backgroundColor: theme.background }]}>
        {/* Top Sticky Header Row */}
        <View style={styles.topRow}>
          {/* 1. Brand Logo (One Side) */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleLogoPress}
            style={styles.logoWrapper}
          >
            <HeaderLogo width={100} height={30} />
          </TouchableOpacity>

          {/* 2. Stylish Search Bar (Other Side) */}
          {showSearchBar && (
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                  borderColor: isFocused
                    ? theme.primary
                    : isDarkMode
                    ? '#334155'
                    : '#E2E8F0',
                },
              ]}
            >
              <Ionicons
                name="search-outline"
                size={16}
                color={isFocused ? theme.primary : isDarkMode ? '#94A3B8' : '#64748B'}
                style={styles.searchIcon}
              />
              <TextInput
                ref={searchInputRef}
                style={[
                  styles.searchInput,
                  {
                    color: theme.textPrimary,
                    fontFamily: fonts.medium,
                  },
                ]}
                placeholder={isBangla ? 'পণ্য বা খাবার খুঁজুন...' : 'Search products...'}
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                value={searchQuery}
                onChangeText={setSearchQuery}
                onFocus={() => setIsFocused(true)}
                returnKeyType="search"
                onSubmitEditing={handleSubmitSearch}
                autoCorrect={false}
                autoCapitalize="none"
              />
              {isFetching && (
                <ActivityIndicator
                  size="small"
                  color={theme.primary}
                  style={styles.searchIndicator}
                />
              )}
              {searchQuery.length > 0 && !isFetching && (
                <TouchableOpacity
                  onPress={handleClear}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={styles.clearBtn}
                >
                  <Ionicons
                    name="close-circle"
                    size={16}
                    color={isDarkMode ? '#94A3B8' : '#64748B'}
                  />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* 3. Live Auto-Suggest Product Dropdown List */}
        {isDropdownOpen && (
          <>
            {/* Backdrop Dismiss Overlay */}
            <Pressable
              style={styles.backdrop}
              onPress={handleDismiss}
            />

            {/* Floating Dropdown Card */}
            <View
              style={[
                styles.dropdownContainer,
                {
                  backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
                  borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                },
              ]}
            >
              {/* Dropdown Header */}
              <View
                style={[
                  styles.dropdownHeader,
                  { borderBottomColor: isDarkMode ? '#1E293B' : '#F1F5F9' },
                ]}
              >
                <Text style={[styles.dropdownHeaderText, { color: theme.textSecondary }]}>
                  {isBangla ? 'সরাসরি পণ্য ফলাফল' : 'LIVE PRODUCT SUGGESTIONS'}
                </Text>
                {searchResults.length > 0 && (
                  <Text
                    style={[
                      styles.dropdownCountBadge,
                      {
                        color: theme.primary,
                        backgroundColor: isDarkMode ? '#1E293B' : '#EFF6FF',
                      },
                    ]}
                  >
                    {searchResults.length} {isBangla ? 'টি পাওয়া গেছে' : 'found'}
                  </Text>
                )}
              </View>

              {/* Loading State */}
              {isLoading && searchResults.length === 0 ? (
                <View style={styles.stateContainer}>
                  <ActivityIndicator size="small" color={theme.primary} />
                  <Text style={[styles.stateText, { color: theme.textSecondary }]}>
                    {isBangla ? 'অনুসন্ধান করা হচ্ছে...' : 'Searching catalog...'}
                  </Text>
                </View>
              ) : searchResults.length === 0 ? (
                /* Empty Results State */
                <View style={styles.stateContainer}>
                  <Ionicons
                    name="search"
                    size={24}
                    color={isDarkMode ? '#475569' : '#94A3B8'}
                  />
                  <Text style={[styles.stateText, { color: theme.textSecondary }]}>
                    {isBangla
                      ? 'কোনো পণ্য পাওয়া যায়নি'
                      : `No products found for "${trimmedQuery}"`}
                  </Text>
                </View>
              ) : (
                /* Product Items Scrollable List */
                <ScrollView
                  style={styles.dropdownScroll}
                  keyboardShouldPersistTaps="handled"
                  nestedScrollEnabled={true}
                  showsVerticalScrollIndicator={true}
                >
                  {searchResults.map((item) => {
                    const badgeColor = VERTICAL_COLORS[item.categoryKey] || theme.primary;
                    const isAdded = addedItemId === item.id;

                    return (
                      <TouchableOpacity
                        key={item.id}
                        activeOpacity={0.7}
                        onPress={() => handleSelectProduct(item)}
                        style={[
                          styles.productRow,
                          { borderBottomColor: isDarkMode ? '#1E293B' : '#F8FAFC' },
                        ]}
                      >
                        {/* Thumbnail Image */}
                        <View
                          style={[
                            styles.imageWrapper,
                            { backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9' },
                          ]}
                        >
                          {item.imageUrl ? (
                            <Image
                              source={{ uri: item.imageUrl }}
                              style={styles.productThumb}
                              resizeMode="cover"
                            />
                          ) : (
                            <Ionicons
                              name="cube-outline"
                              size={18}
                              color={isDarkMode ? '#64748B' : '#94A3B8'}
                            />
                          )}
                        </View>

                        {/* Product Info */}
                        <View style={styles.productInfo}>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.productName,
                              { color: theme.textPrimary, fontFamily: fonts.semibold },
                            ]}
                          >
                            {item.name}
                          </Text>

                          <View style={styles.metaRow}>
                            <View
                              style={[
                                styles.categoryTag,
                                { backgroundColor: `${badgeColor}18` },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.categoryTagText,
                                  { color: badgeColor, fontFamily: fonts.bold },
                                ]}
                              >
                                {item.categoryLabel}
                              </Text>
                            </View>

                            <Text
                              style={[
                                styles.productPrice,
                                {
                                  color: isDarkMode ? '#34D399' : '#059669',
                                  fontFamily: fonts.bold,
                                },
                              ]}
                            >
                              {item.priceFormatted}
                            </Text>

                            {item.oldPriceFormatted && (
                              <Text
                                style={[
                                  styles.oldPrice,
                                  { color: theme.textSecondary, fontFamily: fonts.regular },
                                ]}
                              >
                                {item.oldPriceFormatted}
                              </Text>
                            )}
                          </View>
                        </View>

                        {/* Quick Add Button */}
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => handleQuickAdd(item)}
                          style={[
                            styles.quickAddBtn,
                            isAdded
                              ? { backgroundColor: '#10B981' }
                              : {
                                  backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                                  borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                                  borderWidth: 1,
                                },
                          ]}
                        >
                          <Ionicons
                            name={isAdded ? 'checkmark' : 'add'}
                            size={16}
                            color={isAdded ? '#FFFFFF' : theme.textPrimary}
                          />
                        </TouchableOpacity>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              {/* Footer: View All in Search */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleSubmitSearch}
                style={[
                  styles.dropdownFooter,
                  {
                    borderTopColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                    backgroundColor: isDarkMode ? '#111827' : '#F8FAFC',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.footerText,
                    { color: theme.primary, fontFamily: fonts.semibold },
                  ]}
                >
                  {isBangla
                    ? `"${trimmedQuery}" এর সব ফলাফল সার্চে দেখুন`
                    : `View all results for "${trimmedQuery}"`}
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={14}
                  color={theme.primary}
                  style={{ marginLeft: 4 }}
                />
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    zIndex: 1000,
    elevation: 10,
  },
  headerContainer: {
    position: 'relative',
    zIndex: 1000,
    elevation: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 8,
  },
  logoWrapper: {
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingVertical: 2,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 38,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 10,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
    height: '100%',
  },
  clearBtn: {
    padding: 3,
  },
  searchIndicator: {
    marginHorizontal: 3,
  },
  backdrop: {
    position: 'absolute',
    top: 52,
    left: -200,
    right: -200,
    height: 3000,
    backgroundColor: 'rgba(0,0,0,0.3)',
    zIndex: 9998,
  },
  dropdownContainer: {
    position: 'absolute',
    top: 50,
    left: 12,
    right: 12,
    maxHeight: 380,
    borderRadius: 16,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 16,
    zIndex: 10000,
    overflow: 'hidden',
  },
  dropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  dropdownHeaderText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  dropdownCountBadge: {
    fontSize: 10,
    fontWeight: '700',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  dropdownScroll: {
    maxHeight: 280,
  },
  stateContainer: {
    paddingVertical: 26,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  stateText: {
    fontSize: 12.5,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 10,
  },
  imageWrapper: {
    width: 44,
    height: 44,
    borderRadius: 8,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productThumb: {
    width: 44,
    height: 44,
  },
  productInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  productName: {
    fontSize: 13,
    marginBottom: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryTag: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  categoryTagText: {
    fontSize: 9,
  },
  productPrice: {
    fontSize: 12.5,
  },
  oldPrice: {
    fontSize: 11,
    textDecorationLine: 'line-through',
  },
  quickAddBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderTopWidth: 1,
  },
  footerText: {
    fontSize: 12,
  },
});
