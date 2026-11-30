import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  StyleSheet,
  Alert,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory, CATEGORY_COLORS } from '../../context/CategoryContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { Header } from '../../components/common/Header/Header';
import {
  EcommerceStickyCategoryBar,
  STICKY_CATEGORY_BAR_HEIGHT,
  useStickyCategoryScroll,
  stickyBarSharedStyles,
} from '../../components/Ecommerce/EcommerceStickyCategoryBar';
import { cartStore } from '../../store/cartStore';
import { useProduct } from '../../context/ProductContext';
import { useService } from '../../context/ServiceContext';
import { ProductDetailView } from '../../components/product/ProductDetailView';
import { ServiceDetailView } from '../../components/Services/ServiceDetailView';
import { AppText as Text } from '../../components/common/AppText';
import { SearchSkeleton } from '../../components/common/Skeleton';
import {
  useSearchGlobalQuery,
  SearchProductItem,
} from '../../api/rtk/searchApi';
import { resolveImageUrl } from '../../api/config';

export type { SearchProductItem };

const POPULAR_SEARCH_TAGS = [
  'Biryani',
  'Mustard Oil',
  'Umbrella',
  'Paracetamol',
  'AC Servicing',
  'Burger',
  'Fresh Produce',
  'Electronics',
  'Pizza',
  'Electrical Wiring',
];

export const SearchScreen: React.FC<{ route?: any }> = ({ route }) => {
  const { theme, isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();
  const { activeCategory, setActiveCategory } = useCategory();
  const { selectedProduct, openProductDetails, closeProductDetails } = useProduct();
  const { selectedService, openServiceDetails, closeServiceDetails } = useService();
  const { menuTranslateY, resetStickyMenu, handleStickyScroll } = useStickyCategoryScroll();

  const handleTopCategorySelect = (catId: string) => {
    resetStickyMenu();
    setActiveCategory(catId);
    try {
      rootNavigate('HomeTab');
    } catch (e) {}
  };

  const initialQuery = route?.params?.initialQuery || route?.params?.query || '';
  const [query, setQuery] = useState<string>(initialQuery);

  React.useEffect(() => {
    const passedQuery = route?.params?.initialQuery || route?.params?.query;
    if (passedQuery !== undefined && passedQuery !== null && passedQuery !== '') {
      setQuery(passedQuery);
    }
  }, [route?.params?.initialQuery, route?.params?.query]);
  const [selectedVertical, setSelectedVertical] = useState<
    'all' | 'ecommerce' | 'grocery' | 'food' | 'pharmacy' | 'services'
  >('all');
  const [addedItemId, setAddedItemId] = useState<string | null>(null);

  const trimmedQuery = query.trim();

  // Unified Search Query connecting directly to live backend (GET /api/ecommerce/search)
  const {
    data: searchResults = [],
    isLoading,
    isFetching,
  } = useSearchGlobalQuery(
    { query: trimmedQuery, vertical: selectedVertical },
    { skip: !trimmedQuery }
  );

  const handleSelectTag = (tag: string) => {
    setQuery(tag);
  };

  const handleAddToCart = (item: SearchProductItem) => {
    const added = cartStore.addItem({
      id: item.id,
      name: item.name,
      price: item.price,
      image: item.imageUrl,
    });
    if (!added) return;

    setAddedItemId(item.id);
    Alert.alert(
      isBangla ? 'কার্টে যোগ করা হয়েছে' : 'Added to Cart',
      isBangla ? `"${item.name}" আপনার কার্টে যোগ করা হয়েছে।` : `"${item.name}" added to your cart.`
    );
    setTimeout(() => {
      setAddedItemId(null);
    }, 2000);
  };

  const handleOpenItem = (item: SearchProductItem) => {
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
  };

  if (selectedProduct) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Header />
        <View style={{ flex: 1 }}>
          <ProductDetailView />
        </View>
      </View>
    );
  }

  if (selectedService) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Header />
        <View style={{ flex: 1 }}>
          <ServiceDetailView />
        </View>
      </View>
    );
  }

  const VERTICAL_TABS = [
    { key: 'all' as const, label: isBangla ? 'সব' : 'All' },
    { key: 'ecommerce' as const, label: isBangla ? 'ই-কমার্স' : 'Retail' },
    { key: 'grocery' as const, label: isBangla ? 'মুদি' : 'Grocery' },
    { key: 'food' as const, label: isBangla ? 'খাবার' : 'Food' },
    { key: 'pharmacy' as const, label: isBangla ? 'ফার্মেসি' : 'Pharmacy' },
    { key: 'services' as const, label: isBangla ? 'সার্ভিস' : 'Services' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.background, zIndex: 60 }} />

      {/* 2. Main Body Container with 5-Category Sticky Top Bar */}
      <View style={stickyBarSharedStyles.contentWrapper}>
        <Animated.View
          style={[
            stickyBarSharedStyles.stickyWrapper,
            { transform: [{ translateY: menuTranslateY }] },
          ]}
        >
          <EcommerceStickyCategoryBar onSelectCategory={handleTopCategorySelect} />
        </Animated.View>

        {/* Dynamic Content Area */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: STICKY_CATEGORY_BAR_HEIGHT + 12 },
          ]}
          onScroll={(e) => {
            const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
            handleStickyScroll(contentOffset.y, layoutMeasurement.height, contentSize?.height);
          }}
          scrollEventThrottle={16}
        >
          {/* Search Input Box */}
          <View
            style={[
              styles.searchBar,
              {
                marginHorizontal: 0,
                backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                borderColor: isDarkMode ? '#334155' : '#E2E8F0',
              },
            ]}
          >
            <Ionicons
              name="search-outline"
              size={20}
              color={isDarkMode ? '#64748B' : '#94A3B8'}
              style={{ marginRight: 10 }}
            />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('searchPlaceholder')}
              placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
              style={[
                styles.searchInput,
                { color: isDarkMode ? '#F8FAFC' : '#0F172A' },
              ]}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Ionicons
                  name="close-circle"
                  size={20}
                  color={isDarkMode ? '#64748B' : '#94A3B8'}
                />
              </TouchableOpacity>
            )}
          </View>

          {/* EMPTY QUERY STATE: Show Popular Searches */}
          {!trimmedQuery && (
            <View style={styles.emptyQuerySection}>
              <View style={styles.popularHeader}>
                <Ionicons
                  name="flame"
                  size={18}
                  color="#FF6B00"
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.popularTitle,
                    { color: isDarkMode ? '#F8FAFC' : '#0F172A' },
                  ]}
                >
                  {t('popularSearchesTitle')}
                </Text>
              </View>

              <View style={styles.tagsContainer}>
                {POPULAR_SEARCH_TAGS.map((tag, idx) => (
                  <TouchableOpacity
                    key={idx}
                    activeOpacity={0.8}
                    onPress={() => handleSelectTag(tag)}
                    style={[
                      styles.tagPill,
                      {
                        backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                        borderColor: isDarkMode ? '#334155' : '#E2E8F0',
                      },
                    ]}
                  >
                    <Ionicons
                      name="search-outline"
                      size={13}
                      color={isDarkMode ? '#94A3B8' : '#64748B'}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.tagText,
                        { color: isDarkMode ? '#E2E8F0' : '#334155' },
                      ]}
                    >
                      {tag}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.promptState}>
                <Ionicons
                  name="search-outline"
                  size={54}
                  color={isDarkMode ? '#334155' : '#CBD5E1'}
                />
                <Text
                  style={[
                    styles.promptText,
                    { color: isDarkMode ? '#94A3B8' : '#64748B' },
                  ]}
                >
                  {t('searchPromptText')}
                </Text>
              </View>
            </View>
          )}

          {/* LOADING SKELETON STATE */}
          {Boolean(trimmedQuery && (isLoading || isFetching)) && (
            <SearchSkeleton />
          )}

          {/* NO MATCHES STATE */}
          {Boolean(
            trimmedQuery &&
              !isLoading &&
              !isFetching &&
              searchResults.length === 0
          ) && (
            <View style={styles.noResultsState}>
              <Ionicons
                name="alert-circle-outline"
                size={48}
                color={isDarkMode ? '#475569' : '#94A3B8'}
              />
              <Text
                style={[
                  styles.noResultsTitle,
                  { color: isDarkMode ? '#F8FAFC' : '#0F172A' },
                ]}
              >
                {t('noProductsFound')}
              </Text>
              <Text
                style={[
                  styles.noResultsSub,
                  { color: isDarkMode ? '#94A3B8' : '#64748B' },
                ]}
              >
                {t('noProductsSub')}
              </Text>
            </View>
          )}

          {/* SEARCH RESULTS LIST FEED */}
          {Boolean(trimmedQuery && !isLoading && searchResults.length > 0) && (
            <View style={styles.resultsFeed}>
              {/* Count Header */}
              <Text
                style={[
                  styles.resultsHeaderCount,
                  { color: isDarkMode ? '#94A3B8' : '#64748B' },
                ]}
              >
                {isBangla ? (
                  <>
                    "{query}" এর জন্য মোট{' '}
                    <Text style={{ fontWeight: '900', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}>
                      {searchResults.length}
                    </Text>{' '}
                    টি ফলাফল পাওয়া গেছে
                  </>
                ) : (
                  <>
                    Found{' '}
                    <Text style={{ fontWeight: '900', color: isDarkMode ? '#F8FAFC' : '#0F172A' }}>
                      {searchResults.length}
                    </Text>{' '}
                    results for "{query}"
                  </>
                )}
              </Text>

              {/* Vertical Category Filter Pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterTabsRow}
              >
                {VERTICAL_TABS.map((tab) => {
                  const isSelected = selectedVertical === tab.key;
                  const activeColor =
                    tab.key === 'all'
                      ? '#2563EB'
                      : CATEGORY_COLORS[tab.key] || '#2563EB';

                  return (
                    <TouchableOpacity
                      key={tab.key}
                      onPress={() => setSelectedVertical(tab.key)}
                      style={[
                        styles.filterTabPill,
                        {
                          backgroundColor: isSelected
                            ? activeColor
                            : isDarkMode
                            ? '#1E293B'
                            : '#F1F5F9',
                          borderColor: isSelected
                            ? activeColor
                            : isDarkMode
                            ? '#334155'
                            : '#E2E8F0',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterTabText,
                          {
                            color: isSelected
                              ? '#FFFFFF'
                              : isDarkMode
                              ? '#94A3B8'
                              : '#64748B',
                            fontWeight: isSelected ? '800' : '600',
                          },
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Product Cards Feed */}
              {searchResults.map((item) => {
                const catColor = CATEGORY_COLORS[item.categoryKey] || '#2563EB';
                const imageUri = resolveImageUrl(item.imageUrl);

                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.88}
                    onPress={() => handleOpenItem(item)}
                    style={[
                      styles.resultCard,
                      {
                        backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                        borderColor: isDarkMode ? '#334155' : '#F1F5F9',
                      },
                    ]}
                  >
                    {/* Thumbnail Image */}
                    <View style={styles.cardImageWrapper}>
                      {imageUri ? (
                        <Image
                          source={{ uri: imageUri }}
                          style={styles.cardImage}
                          resizeMode="cover"
                        />
                      ) : (
                        <View
                          style={[
                            styles.cardImage,
                            {
                              backgroundColor: isDarkMode ? '#334155' : '#E2E8F0',
                              justifyContent: 'center',
                              alignItems: 'center',
                            },
                          ]}
                        >
                          <Ionicons
                            name="image-outline"
                            size={28}
                            color={isDarkMode ? '#64748B' : '#94A3B8'}
                          />
                        </View>
                      )}
                    </View>

                    {/* Card Content Details */}
                    <View style={styles.cardContent}>
                      <View style={styles.cardMetaRow}>
                        <View
                          style={[
                            styles.categoryBadge,
                            { backgroundColor: `${catColor}15`, borderColor: `${catColor}30` },
                          ]}
                        >
                          <Text style={[styles.categoryBadgeText, { color: catColor }]}>
                            {item.categoryLabel}
                          </Text>
                        </View>

                        <View style={styles.ratingRow}>
                          <Ionicons name="star" size={13} color="#F59E0B" />
                          <Text
                            style={[
                              styles.ratingText,
                              { color: isDarkMode ? '#F8FAFC' : '#0F172A' },
                            ]}
                          >
                            {item.rating} ({item.reviews})
                          </Text>
                        </View>
                      </View>

                      <Text
                        numberOfLines={1}
                        style={[
                          styles.cardTitle,
                          { color: isDarkMode ? '#F8FAFC' : '#0F172A' },
                        ]}
                      >
                        {item.name}
                      </Text>

                      <Text
                        numberOfLines={1}
                        style={[
                          styles.cardDesc,
                          { color: isDarkMode ? '#94A3B8' : '#64748B' },
                        ]}
                      >
                        {item.description || (typeof item.brand === 'object' && item.brand ? ((item.brand as any).name || (item.brand as any).title) : item.brand) || item.categoryLabel}
                      </Text>

                      <View style={styles.cardPriceRow}>
                        <View style={styles.priceGroup}>
                          <Text style={[styles.priceText, { color: catColor }]}>
                            {item.priceFormatted}
                          </Text>
                          {item.oldPriceFormatted && (
                            <Text style={styles.oldPriceText}>
                              {item.oldPriceFormatted}
                            </Text>
                          )}
                        </View>

                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => handleAddToCart(item)}
                          style={[
                            styles.addBtn,
                            { backgroundColor: addedItemId === item.id ? '#10B981' : catColor },
                          ]}
                        >
                          <Ionicons
                            name={addedItemId === item.id ? 'checkmark' : 'cart-outline'}
                            size={14}
                            color="#FFFFFF"
                          />
                          <Text style={styles.addBtnText}>
                            {addedItemId === item.id ? 'ADDED' : 'ADD'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bodyContainer: {
    flex: 1,
    paddingTop: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 0,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  emptyQuerySection: {
    paddingTop: 10,
  },
  popularHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  popularTitle: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 36,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
  },
  promptState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  promptText: {
    fontSize: 14,
    fontWeight: '600',
  },
  noResultsState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    gap: 10,
  },
  noResultsTitle: {
    fontSize: 18,
    fontWeight: '900',
  },
  noResultsSub: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 18,
  },
  resultsFeed: {
    paddingTop: 4,
  },
  resultsHeaderCount: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 14,
  },
  filterTabPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterTabText: {
    fontSize: 12,
  },
  resultCard: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1,
    padding: 10,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardImageWrapper: {
    width: 90,
    height: 90,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardContent: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'space-between',
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  categoryBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  cardDesc: {
    fontSize: 11,
    fontWeight: '500',
  },
  cardPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  priceGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  priceText: {
    fontSize: 15,
    fontWeight: '900',
  },
  oldPriceText: {
    fontSize: 11,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
});
