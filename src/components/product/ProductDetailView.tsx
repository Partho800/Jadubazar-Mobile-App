import React, { useState, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { rootNavigate } from '../../navigation/navigationRef';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useUser } from '../../context/UserContext';
import { useMenuDrawer } from '../../context/MenuDrawerContext';
import { useCategory } from '../../context/CategoryContext';
import { useProduct, DEFAULT_IPHONE_PRODUCT } from '../../context/ProductContext';
import { useFlyToCart } from '../../context/FlyToCartContext';
import { cartStore } from '../../store/cartStore';
import { useWishlist } from '../../hooks/useWishlist';
import { AppText as Text } from '../common/AppText';
import { DiscountRibbonBadge } from '../common/DiscountRibbonBadge';
import { ProductDetailSkeleton } from '../common/Skeleton';
import { useGetRetailProductDetailQuery, useGetRetailProductsQuery } from '../../api/rtk/retailApi';
import { useGetGroceryProductsQuery } from '../../api/rtk/groceryApi';
import { useGetFoodDishesQuery } from '../../api/rtk/foodApi';
import { useGetPharmacyProductsQuery } from '../../api/rtk/pharmacyApi';
import { useGetServicesCatalogQuery } from '../../api/rtk/servicesApi';
import { useGetReviewsQuery, useSubmitReviewMutation } from '../../api/rtk/reviewApi';
import { formatAmount, formatTaka } from '../../utils/formatPrice';
import { isProductOutOfStock } from '../../utils/stock';
import { formatReviewDate, toBanglaNumber } from '../../api/services/review.service';
import { resolveImageUrl } from '../../api/config';
import { ProductDealCarousel } from '../Ecommerce/ProductDealCarousel';
import { extractProductVariants } from '../../utils/productVariants';

const getSafeString = (val: any): string => {
  if (val === undefined || val === null) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    if (val.symbol) return String(val.symbol);
    if (val.details) return String(val.details);
    if (val.name) return String(val.name);
    if (val.title) return String(val.title);
    if (val.label) return String(val.label);
    if (val.value) return String(val.value);
    return '';
  }
  return String(val);
};

export const ProductDetailView: React.FC = () => {
  const { isDarkMode, theme } = useTheme();
  const { isBangla, t } = useLanguage();
  const { user, isLoggedIn } = useUser();
  const { openMenuDrawer } = useMenuDrawer();
  const { activeCategory } = useCategory();
  const { selectedProduct, closeProductDetails } = useProduct();
  const { triggerFlyToCart } = useFlyToCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const productSlug = (selectedProduct as any)?.slug || (selectedProduct?.id && !selectedProduct.id.startsWith('prod-') ? selectedProduct.id : '');
  const { data: detailData, isLoading: isDetailLoading } = useGetRetailProductDetailQuery(productSlug, {
    skip: !productSlug,
  });

  const baseProduct = selectedProduct || {};
  const product: any = detailData?.product ? { ...baseProduct, ...detailData.product } : baseProduct;

  const catHint = String(
    typeof product?.category === 'string'
      ? product.category
      : product?.category?.slug || product?.category?.name || activeCategory || ''
  ).toLowerCase();

  const prodIdLower = String(product?.id || '').toLowerCase();
  const verticalKey: 'ecommerce' | 'grocery' | 'pharmacy' | 'food' | 'services' =
    catHint.includes('serv') ||
    activeCategory === 'services' ||
    prodIdLower.startsWith('srv-') ||
    prodIdLower.startsWith('emerg_') ||
    prodIdLower.startsWith('plan_')
      ? 'services'
      : catHint.includes('groc')
      ? 'grocery'
      : catHint.includes('pharm') || catHint.includes('med')
      ? 'pharmacy'
      : catHint.includes('food') ||
        catHint.includes('biriyani') ||
        catHint.includes('burger') ||
        catHint.includes('dessert')
      ? 'food'
      : activeCategory === 'grocery' || activeCategory === 'pharmacy' || activeCategory === 'food'
      ? activeCategory
      : 'ecommerce';

  const { data: relatedRetailData } = useGetRetailProductsQuery(
    { limit: 20 },
    { skip: verticalKey !== 'ecommerce' }
  );
  const { data: relatedGroceryData } = useGetGroceryProductsQuery(
    { limit: 20 },
    { skip: verticalKey !== 'grocery' }
  );
  const { data: relatedFoodData } = useGetFoodDishesQuery(
    { limit: 20 },
    { skip: verticalKey !== 'food' }
  );
  const { data: relatedPharmacyData } = useGetPharmacyProductsQuery(
    { limit: 20 },
    { skip: verticalKey !== 'pharmacy' }
  );
  const { data: relatedServicesData } = useGetServicesCatalogQuery(
    undefined,
    { skip: verticalKey !== 'services' }
  );

  // Dynamically extract and resolve product image purely from API data
  const rawProductImage =
    (typeof product?.image === 'string' ? product.image : '') ||
    product?.imageUrl ||
    product?.featuredImage ||
    product?.thumbnail ||
    product?.coverImage ||
    (Array.isArray(product?.images) && (typeof product.images[0] === 'string' ? product.images[0] : product.images[0]?.url)) ||
    '';

  const resolvedProductImageUrl = resolveImageUrl(rawProductImage);

  const productImageSource =
    typeof product?.image === 'number'
      ? product.image
      : resolvedProductImageUrl
      ? { uri: resolvedProductImageUrl }
      : undefined;

  const itemImageForCart =
    typeof product?.image === 'number'
      ? product.image
      : resolvedProductImageUrl || (typeof product?.image === 'string' ? product.image : product?.imageUrl) || '';

  const productTitle = getSafeString(product?.title || product?.name || (selectedProduct as any)?.title || 'Product');
  const productUnitStr = getSafeString(product?.weight) || getSafeString(product?.unit);

  const extractedVariants = extractProductVariants(product);
  const sizes: { id?: string; label?: string; price?: string; oldPrice?: string; size?: string; color?: string }[] =
    extractedVariants.length > 0
      ? extractedVariants.map((v) => ({
          id: v.id,
          label: v.label,
          price: v.price ? `৳${formatAmount(v.price)}` : getSafeString(product.price || product.salesPrice || '৳0'),
          oldPrice: v.oldPrice ? `৳${formatAmount(v.oldPrice)}` : product.oldPrice ? getSafeString(product.oldPrice) : undefined,
          size: v.size,
          color: v.color,
        }))
      : Array.isArray(product.sizes) && product.sizes.length > 0
      ? product.sizes.map((sz: any) => ({
          label: getSafeString(sz.label || sz.name || sz.size || sz.weight),
          price: getSafeString(sz.price || sz.salesPrice),
          oldPrice: sz.oldPrice ? getSafeString(sz.oldPrice) : undefined,
        }))
      : [
          {
            label: productUnitStr || (isBangla ? 'স্ট্যান্ডার্ড' : 'Standard'),
            price: getSafeString(product.price || product.salesPrice || '৳0'),
            oldPrice: product.oldPrice ? getSafeString(product.oldPrice) : undefined,
          },
        ];
  const [selectedSizeIndex, setSelectedSizeIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  // Food Custom Date & Time State
  const [foodSelectedDateIdx, setFoodSelectedDateIdx] = useState(0);
  const [isFoodCustomDate, setIsFoodCustomDate] = useState(false);
  const [foodCustomDateText, setFoodCustomDateText] = useState('');
  const [foodSelectedTimeIdx, setFoodSelectedTimeIdx] = useState(0);
  const [isFoodCustomTime, setIsFoodCustomTime] = useState(false);
  const [foodCustomTimeText, setFoodCustomTimeText] = useState('');

  const foodDateOptions = useMemo(() => {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const fmt = (d: Date) =>
      d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    return [
      { label: isBangla ? 'আজকে' : 'Today', value: fmt(now) },
      { label: isBangla ? 'আগামীকাল' : 'Tomorrow', value: fmt(tomorrow) },
    ];
  }, [isBangla]);

  const foodTimeOptions = useMemo(
    () => [
      { label: isBangla ? 'দ্রুততম (৩০-৪৫ মি.)' : 'ASAP (30-45 min)' },
      { label: isBangla ? 'দুপুর ০১:০০ PM' : '01:00 PM' },
      { label: isBangla ? 'রাত ০৮:০০ PM' : '08:00 PM' },
    ],
    [isBangla]
  );
  const isFavorite = isWishlisted(product.id);
  const [isAdded, setIsAdded] = useState(false);
  const [activeTab, setActiveTab] = useState<'description' | 'specifications' | 'reviews'>('description');

  // Customer Reviews State
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [selectedRating, setSelectedRating] = useState(5);
  const [reviewHeadline, setReviewHeadline] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [helpfulLiked, setHelpfulLiked] = useState<Record<string, boolean>>({});

  const activeSize = sizes[selectedSizeIndex] || sizes[0] || {
    label: '',
    price: getSafeString(product.price || product.salesPrice || '৳0'),
    oldPrice: product.oldPrice ? getSafeString(product.oldPrice) : undefined,
  };

  const decreaseQuantity = () => {
    if (quantity > 1) setQuantity((prev) => prev - 1);
  };

  const increaseQuantity = () => {
    setQuantity((prev) => prev + 1);
  };

  const getCategoryName = (): string => {
    const raw = typeof product.category === 'string'
      ? product.category
      : product.category?.name || product.category?.title || product.category?.slug || '';
    if (!raw) return 'Ecommerce';
    const cat = String(raw).toLowerCase();
    if (cat.includes('grocery')) return 'Grocery';
    if (cat.includes('food')) return 'Food delivery';
    if (cat.includes('pharmacy')) return 'Pharmacy';
    if (cat.includes('service')) return 'Services';
    if (cat.includes('ecommerce') || cat.includes('e-commerce')) return 'Ecommerce';
    return String(raw);
  };

  const categoryName = getCategoryName();
  const productId = product.id || productSlug || 'default-prod';

  const brandName = typeof product.brand === 'string'
    ? product.brand
    : product.brand?.name || product.brand?.title || 'Jadubazar';

  const rawCatStr = typeof product.category === 'string' ? product.category : (product.category?.name || '');
  const restaurantName =
    categoryName === 'Food delivery' || rawCatStr.toLowerCase().includes('food')
      ? (typeof product.restaurantName === 'string' ? product.restaurantName : typeof product.restaurant === 'string' ? product.restaurant : typeof product.brand === 'string' ? product.brand : undefined)
      : undefined;

  const {
    data: reviewsList = [],
    isLoading: isLoadingReviews,
    refetch: refetchReviews,
  } = useGetReviewsQuery({
    productId: String(productId),
    restaurantId: restaurantName ? String(restaurantName) : undefined,
    category: categoryName.toLowerCase(),
  });

  const [submitReviewMutation, { isLoading: isSubmittingReview }] = useSubmitReviewMutation();

  const totalReviewsCount = reviewsList.length;
  const averageRatingNum =
    totalReviewsCount > 0
      ? reviewsList.reduce((acc, r) => acc + (r.rating || 5), 0) / totalReviewsCount
      : (typeof product.rating === 'number' ? product.rating : 0);
  const averageRating =
    totalReviewsCount > 0
      ? averageRatingNum.toFixed(1)
      : (typeof product.rating === 'number' ? Number(product.rating).toFixed(1) : '0.0');

  // Dynamically extract specifications purely from API product data
  const getProductSpecifications = (): { label: string; value: string }[] => {
    const specs: { label: string; value: string }[] = [];

    // 1. Raw specifications from API (can be object, array, or key-value map)
    const rawSpecs =
      product.specifications ||
      product.specs ||
      product.attributes ||
      product.details;

    if (Array.isArray(rawSpecs)) {
      rawSpecs.forEach((item: any) => {
        if (!item) return;
        const label = item.label || item.key || item.name || item.title || item.property || '';
        const value = item.value || item.val || item.description || '';
        if (label && value) {
          specs.push({ label: String(label).trim(), value: String(value).trim() });
        }
      });
    } else if (rawSpecs && typeof rawSpecs === 'object') {
      Object.entries(rawSpecs).forEach(([key, val]) => {
        if (val !== undefined && val !== null && typeof val !== 'object') {
          const formattedLabel = key
            .replace(/_/g, ' ')
            .replace(/([A-Z])/g, ' $1')
            .trim()
            .replace(/^\w/, (c) => c.toUpperCase());
          specs.push({ label: formattedLabel, value: String(val).trim() });
        }
      });
    }

    // 2. Real product attributes from API
    const addIfPresent = (label: string, value: any) => {
      const valStr = getSafeString(value);
      if (valStr) {
        if (!specs.some((s) => s.label.toLowerCase() === label.toLowerCase())) {
          specs.push({ label, value: valStr });
        }
      }
    };

    if (product.brand) addIfPresent(isBangla ? 'ব্র্যান্ড' : 'Brand', product.brand);
    if (product.category) addIfPresent(isBangla ? 'ক্যাটাগরি' : 'Category', product.category);
    if (product.subCategory) addIfPresent(isBangla ? 'সাব-ক্যাটাগরি' : 'Sub-Category', product.subCategory);
    if (product.model) addIfPresent(isBangla ? 'মডেল' : 'Model', product.model);
    if (product.weight || product.unit) addIfPresent(isBangla ? 'ওজন / পরিমাপ' : 'Weight / Unit', product.weight || product.unit);
    if (product.origin || product.countryOfOrigin) addIfPresent(isBangla ? 'মূল দেশ' : 'Origin', product.origin || product.countryOfOrigin);
    if (product.manufacturer) addIfPresent(isBangla ? 'প্রস্তুতকারক' : 'Manufacturer', product.manufacturer);
    if (product.material) addIfPresent(isBangla ? 'উপাদান' : 'Material', product.material);
    if (product.sku || product.productCode || product.code) addIfPresent(isBangla ? 'এসকেইউ (SKU)' : 'SKU', product.sku || product.productCode || product.code);
    if (product.warranty) addIfPresent(isBangla ? 'ওয়ারেন্টি' : 'Warranty', product.warranty);
    if (product.color) addIfPresent(isBangla ? 'রং' : 'Color', product.color);
    if (product.gender) addIfPresent(isBangla ? 'জেন্ডার' : 'Gender', product.gender);
    if (product.shelfLife) addIfPresent(isBangla ? 'মেয়াদ' : 'Shelf Life', product.shelfLife);
    if (product.storage) addIfPresent(isBangla ? 'সংরক্ষণ' : 'Storage', product.storage);
    if (product.restaurantName || product.restaurant) addIfPresent(isBangla ? 'রেস্তোরাঁ' : 'Restaurant', product.restaurantName || product.restaurant);
    if (product.cuisine) addIfPresent(isBangla ? 'কুইজিন' : 'Cuisine', product.cuisine);
    if (product.genericName) addIfPresent(isBangla ? 'জেনেরিক নাম' : 'Generic Name', product.genericName);
    if (product.dosageForm) addIfPresent(isBangla ? 'ডোজ ফরম' : 'Dosage Form', product.dosageForm);
    if (product.strength) addIfPresent(isBangla ? 'শক্তি / মাত্রা' : 'Strength', product.strength);
    if (product.status || product.outOfStock !== undefined) {
      addIfPresent(isBangla ? 'স্টক অবস্থা' : 'Availability', product.status || (product.outOfStock ? 'Out of Stock' : 'In Stock'));
    }

    return specs;
  };

  const productSpecifications = getProductSpecifications();

  const starBreakdowns = [5, 4, 3, 2, 1].map((star) => {
    const count = reviewsList.filter((r) => Math.round(r.rating) === star).length;
    const percentage =
      totalReviewsCount > 0
        ? Math.round((count / totalReviewsCount) * 100)
        : 0;
    return { star, count, percentage };
  });

  const handleReviewSubmit = async () => {
    if (!isLoggedIn) {
      openMenuDrawer();
      return;
    }

    if (!reviewComment.trim()) {
      Alert.alert(
        isBangla ? 'মন্তব্য প্রয়োজন' : 'Comment Required',
        isBangla ? 'দয়া করে আপনার রিভিউ বা মন্তব্য লিখুন।' : 'Please enter your review feedback.'
      );
      return;
    }

    try {
      const res: any = await submitReviewMutation({
        productId: String(productId),
        productTitle: product.title,
        restaurantId: restaurantName ? String(restaurantName) : undefined,
        restaurantName: restaurantName,
        category: categoryName.toLowerCase(),
        rating: selectedRating,
        headline: reviewHeadline.trim() || undefined,
        comment: reviewComment.trim(),
        userName: reviewerName.trim() || user?.name || (isBangla ? 'ভেরিফাইড ক্রেতা' : 'Verified Buyer'),
        userId: user?.id,
      }).unwrap();

      setShowReviewForm(false);
      setReviewHeadline('');
      setReviewComment('');
      setSelectedRating(5);
      setSubmitSuccess(true);
      setTimeout(() => setSubmitSuccess(false), 5000);
      refetchReviews();

      Alert.alert(
        isBangla ? 'ধন্যবাদ!' : 'Thank you!',
        res?.message || (isBangla ? 'আপনার রিভিউ সফলভাবে জমা হয়েছে।' : 'Your review has been submitted successfully.')
      );
    } catch (err: any) {
      console.warn('Failed to submit review:', err);
      Alert.alert(
        isBangla ? 'ত্রুটি' : 'Error',
        err?.data?.message || err?.message || (isBangla ? 'রিভিউ সাবমিট করা যায়নি।' : 'Failed to submit review.')
      );
    }
  };

  const toggleHelpful = (reviewId: string) => {
    setHelpfulLiked((prev) => ({
      ...prev,
      [reviewId]: !prev[reviewId],
    }));
  };

  const getRatingLabel = (stars: number) => {
    switch (stars) {
      case 5:
        return isBangla ? 'অসাধারণ (৫/৫)' : 'Excellent (5/5)';
      case 4:
        return isBangla ? 'খুব ভালো (৪/৫)' : 'Very Good (4/5)';
      case 3:
        return isBangla ? 'ভালো (৩/৫)' : 'Good (3/5)';
      case 2:
        return isBangla ? 'মোটামুটি (২/৫)' : 'Fair (2/5)';
      case 1:
        return isBangla ? 'সন্তোষজনক নয় (১/৫)' : 'Poor (1/5)';
      default:
        return '';
    }
  };

  const parsePrice = (priceVal: any): number => {
    if (typeof priceVal === 'number') return priceVal;
    if (!priceVal) return 100;
    const cleaned = String(priceVal).replace(/[^0-9.]/g, '');
    return parseFloat(cleaned) || 100;
  };

  const isOutOfStock = isProductOutOfStock(product) || isProductOutOfStock(activeSize);

  const handleAddToCart = (e?: any) => {
    if (isOutOfStock) return;
    if (!isLoggedIn) {
      openMenuDrawer();
      return;
    }

    const itemPrice = parsePrice(activeSize.price || product.price);
    const itemOldPrice = activeSize.oldPrice ? parsePrice(activeSize.oldPrice) : undefined;

    const isRxReq = Boolean(
      (product as any).prescriptionRequired ||
      (product as any).requiresPrescription ||
      (product as any).isRx ||
      (product as any).requires_prescription ||
      (product as any)?.specifications?.RequiresPrescription === 'Yes' ||
      (product as any)?.specifications?.requiresPrescription === true ||
      (selectedProduct as any)?.prescriptionRequired ||
      (selectedProduct as any)?.requiresPrescription ||
      (selectedProduct as any)?.isRx
    );

    const foodScheduleSpecs =
      verticalKey === 'food'
        ? {
            scheduledDate:
              isFoodCustomDate && foodCustomDateText.trim()
                ? foodCustomDateText.trim()
                : foodDateOptions[foodSelectedDateIdx]?.value,
            scheduledSlot:
              isFoodCustomTime && foodCustomTimeText.trim()
                ? foodCustomTimeText.trim()
                : foodTimeOptions[foodSelectedTimeIdx]?.label,
          }
        : undefined;

    const itemData = {
      id: `${product.id || 'prod'}-${selectedSizeIndex}`,
      name: `${product.title} ${activeSize.label ? `(${activeSize.label})` : ''}`.trim(),
      price: itemPrice,
      originalPrice: itemOldPrice,
      image: itemImageForCart,
      category: getCategoryName(),
      prescriptionRequired: isRxReq,
      requiresPrescription: isRxReq,
      specifications: foodScheduleSpecs
        ? { ...((product as any).specifications || {}), ...foodScheduleSpecs }
        : (product as any).specifications,
    };

    const pageX = e?.nativeEvent?.pageX || 180;
    const pageY = e?.nativeEvent?.pageY || 320;
    triggerFlyToCart({
      startX: pageX - 18,
      startY: pageY - 18,
      imageUrl: itemImageForCart,
      onComplete: () => {
        const added = cartStore.addItem(itemData);
        if (!added) return;
        if (quantity > 1) {
          const existing = cartStore.getItems().find((i) => i.id === itemData.id);
          if (existing) {
            cartStore.updateQuantity(itemData.id, existing.quantity + (quantity - 1));
          }
        }
      },
    });

    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    if (!isLoggedIn) {
      openMenuDrawer();
      return;
    }

    const itemPrice = parsePrice(activeSize.price || product.price);
    const itemOldPrice = activeSize.oldPrice ? parsePrice(activeSize.oldPrice) : undefined;

    const isRxReq = Boolean(
      (product as any).prescriptionRequired ||
      (product as any).requiresPrescription ||
      (product as any).isRx ||
      (product as any).requires_prescription ||
      (product as any)?.specifications?.RequiresPrescription === 'Yes' ||
      (product as any)?.specifications?.requiresPrescription === true ||
      (selectedProduct as any)?.prescriptionRequired ||
      (selectedProduct as any)?.requiresPrescription ||
      (selectedProduct as any)?.isRx
    );

    const foodScheduleSpecs =
      verticalKey === 'food'
        ? {
            scheduledDate:
              isFoodCustomDate && foodCustomDateText.trim()
                ? foodCustomDateText.trim()
                : foodDateOptions[foodSelectedDateIdx]?.value,
            scheduledSlot:
              isFoodCustomTime && foodCustomTimeText.trim()
                ? foodCustomTimeText.trim()
                : foodTimeOptions[foodSelectedTimeIdx]?.label,
          }
        : undefined;

    const itemData = {
      id: `${product.id || 'prod'}-${selectedSizeIndex}`,
      name: `${product.title} ${activeSize.label ? `(${activeSize.label})` : ''}`.trim(),
      price: itemPrice,
      originalPrice: itemOldPrice,
      image: itemImageForCart,
      category: getCategoryName(),
      prescriptionRequired: isRxReq,
      requiresPrescription: isRxReq,
      specifications: foodScheduleSpecs
        ? { ...((product as any).specifications || {}), ...foodScheduleSpecs }
        : (product as any).specifications,
    };

    const added = cartStore.addItem(itemData);
    if (!added) return;

    if (quantity > 1) {
      const existing = cartStore.getItems().find((i) => i.id === itemData.id);
      if (existing) {
        cartStore.updateQuantity(itemData.id, existing.quantity + (quantity - 1));
      }
    }

    closeProductDetails();
    rootNavigate('CheckoutTab');
  };

  if (!selectedProduct) {
    return null;
  }

  if (isDetailLoading && !(detailData as any)?.product && !(selectedProduct as any)?.title && !(selectedProduct as any)?.name) {
    return <ProductDetailSkeleton />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
      >
        {/* 1. Top Product Section (Product Image & Info) */}
        <View className="mb-6">
          {/* Large Product Image Box (First at the Top) */}
          <View
            className={`w-full h-[360px] rounded-2xl overflow-hidden relative items-center justify-center mb-4 ${
              isDarkMode ? 'bg-slate-950' : 'bg-slate-100'
            }`}
          >
            {/* Red Discount Badge on Top Left */}
            <View className="absolute top-0 left-3 z-10">
              <DiscountRibbonBadge
                discountText={product.discountBadge || '20% OFF'}
                width={46}
                height={54}
              />
            </View>

            {productImageSource ? (
              <Image
                source={productImageSource}
                style={{ width: '100%', height: '100%' }}
                resizeMode="cover"
              />
            ) : (
              <View className="items-center justify-center p-8">
                <Ionicons name="image-outline" size={54} color={isDarkMode ? '#475569' : '#CBD5E1'} />
              </View>
            )}
          </View>

          {/* Category Badge & Brand */}
          <View className="flex-row items-center mb-2">
            <View
              className={`px-2.5 py-1 rounded-md ${
                categoryName.toUpperCase().includes('GROCERY')
                  ? 'bg-emerald-600'
                  : 'bg-teal-600'
              }`}
            >
              <Text className="text-white text-[11px] font-black tracking-wider uppercase">
                {categoryName.toUpperCase()}
              </Text>
            </View>
            <Text className="text-slate-500 font-bold text-xs ml-2.5">
              Brand: <Text className="text-slate-700 font-extrabold">{brandName}</Text>
            </Text>
          </View>

          {/* Product Title */}
          <Text
            className={`text-2xl font-black leading-tight mb-2 ${
              isDarkMode ? 'text-slate-50' : 'text-slate-900'
            }`}
          >
            {productTitle}
          </Text>

          {/* Rating Row */}
          <View className="flex-row items-center mb-3">
            {[1, 2, 3, 4, 5].map((star) => (
              <Ionicons
                key={star}
                name={
                  averageRatingNum >= star
                    ? 'star'
                    : averageRatingNum >= star - 0.5
                    ? 'star-half'
                    : 'star-outline'
                }
                size={16}
                color="#F59E0B"
                style={{ marginRight: 2 }}
              />
            ))}
            <Text className="text-amber-500 font-black text-sm ml-1">
              {isBangla ? toBanglaNumber(averageRating) : averageRating}
            </Text>
            <Text className="text-slate-400 font-semibold text-xs ml-1.5">
              ({isBangla
                ? `${toBanglaNumber(totalReviewsCount)} টি ভেরিফাইড রিভিউ`
                : `${totalReviewsCount} verified review${totalReviewsCount !== 1 ? 's' : ''}`})
            </Text>
          </View>

          {/* Divider */}
          <View className="border-t border-slate-100 my-2" />

          {/* Weight & Status Row */}
          <View className="flex-row items-center gap-3 pt-1">
            {(productUnitStr || (sizes.length > 1 && activeSize.label)) ? (
              <>
                <Text className="text-slate-700 font-bold text-sm">
                  {isBangla ? 'ওজন / সাইজ:' : 'Weight / Size:'}{' '}
                  <Text className="font-black text-slate-900">
                    {productUnitStr || activeSize.label}
                  </Text>
                </Text>
                <Text className="text-slate-300 font-light">|</Text>
              </>
            ) : null}
            <Text className="text-slate-700 font-bold text-sm">
              Status:{' '}
              <Text className={`${isOutOfStock ? 'text-red-500' : 'text-emerald-500'} font-black`}>
                {isOutOfStock
                  ? (isBangla ? 'স্টক শেষ' : 'Out of Stock')
                  : (getSafeString(product.status) || 'In Stock')}
              </Text>
            </Text>
          </View>
        </View>

        {/* 2. Size / Pack Selection & Price Action Section */}
        <View className="mb-6">
          {sizes.length > 1 && (
            <>
              {/* Size / Pack Title */}
              <Text
                className={`text-sm font-extrabold mb-3 ${
                  isDarkMode ? 'text-slate-200' : 'text-slate-800'
                }`}
              >
                {isBangla ? 'সাইজ / প্যাক নির্বাচন করুন:' : 'Select Size / Pack:'}
              </Text>

              {/* Horizontal / Wrap Size Pills */}
              <View className="flex-row flex-wrap gap-2.5 mb-4">
                {sizes.map((sz: any, idx: number) => {
                  const isSelected = idx === selectedSizeIndex;
                  return (
                    <TouchableOpacity
                      key={idx}
                      activeOpacity={0.8}
                      onPress={() => setSelectedSizeIndex(idx)}
                      className={`px-3.5 py-2 rounded-xl border flex-row items-center gap-1.5 ${
                        isSelected
                          ? 'bg-amber-50 border-amber-400'
                          : isDarkMode
                          ? 'bg-slate-800 border-slate-700'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <Text
                        className={`text-xs font-black ${
                          isSelected
                            ? 'text-amber-900'
                            : isDarkMode
                            ? 'text-slate-200'
                            : 'text-slate-800'
                        }`}
                      >
                        {sz.label}
                      </Text>
                      {sz.price ? (
                        <Text
                          className={`text-xs font-bold ${
                            isSelected
                              ? 'text-amber-800'
                              : isDarkMode
                              ? 'text-slate-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {formatTaka(sz.price)}
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {/* Selling Price */}
          <View className="py-2 mb-4">
            <Text className="text-slate-400 text-[10px] font-black tracking-widest uppercase mb-1">
              SELLING PRICE
            </Text>
            <View className="flex-row items-baseline">
              <Text
                className={`text-3xl font-black tracking-tight ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                {formatTaka(activeSize.price)}
              </Text>
              {activeSize.oldPrice && (
                <Text className="text-slate-400 font-semibold text-sm line-through ml-3">
                  {formatTaka(activeSize.oldPrice)}
                </Text>
              )}
            </View>
          </View>

          {/* Quantity Counter & Favorite Row */}
          <View className="flex-row items-center gap-3 mb-4">
            {/* Quantity Selector Box */}
            <View
              className={`flex-row items-center justify-between border rounded-2xl px-4 py-2.5 w-36 h-12 ${
                isDarkMode ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'
              }`}
            >
              <TouchableOpacity activeOpacity={0.7} onPress={decreaseQuantity}>
                <Ionicons
                  name="remove"
                  size={18}
                  color={isDarkMode ? '#94A3B8' : '#334155'}
                />
              </TouchableOpacity>
              <Text
                className={`text-base font-black ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                {quantity}
              </Text>
              <TouchableOpacity activeOpacity={0.7} onPress={increaseQuantity}>
                <Ionicons
                  name="add"
                  size={18}
                  color={isDarkMode ? '#94A3B8' : '#334155'}
                />
              </TouchableOpacity>
            </View>

            {/* Favorite Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() =>
                toggleWishlist({
                  id: product.id,
                  title: product.title,
                  price: activeSize.price || product.price,
                  image: itemImageForCart,
                })
              }
              className={`w-12 h-12 rounded-2xl border justify-center items-center ${
                isDarkMode
                  ? 'border-slate-700 bg-slate-800'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={22}
                color={isFavorite ? '#EF4444' : '#64748B'}
              />
            </TouchableOpacity>
          </View>

          {/* Food Category: Delivery Date & Custom Time Selector */}
          {verticalKey === 'food' && (
            <View
              className={`mb-4 p-3.5 rounded-2xl border ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-orange-50/70 border-orange-200'
              }`}
            >
              <Text
                className={`text-xs font-extrabold uppercase tracking-wider mb-2 ${
                  isDarkMode ? 'text-orange-400' : 'text-orange-700'
                }`}
              >
                {isBangla ? 'ডেলিভারি তারিখ ও সময় নির্বাচন' : 'Select Delivery Date & Time'}
              </Text>

              <View className="flex-row flex-wrap gap-2 mb-2.5">
                {foodDateOptions.map((d, idx) => {
                  const active = !isFoodCustomDate && foodSelectedDateIdx === idx;
                  return (
                    <TouchableOpacity
                      key={d.label}
                      activeOpacity={0.85}
                      onPress={() => {
                        setIsFoodCustomDate(false);
                        setFoodSelectedDateIdx(idx);
                      }}
                      className={`px-3 py-2 rounded-xl border ${
                        active
                          ? 'bg-orange-500 border-orange-500'
                          : isDarkMode
                          ? 'bg-slate-800 border-slate-700'
                          : 'bg-white border-orange-200'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          active ? 'text-white' : isDarkMode ? 'text-slate-200' : 'text-slate-700'
                        }`}
                      >
                        {d.label} ({d.value})
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setIsFoodCustomDate((prev) => !prev)}
                  className={`px-3 py-2 rounded-xl border ${
                    isFoodCustomDate
                      ? 'bg-orange-500 border-orange-500'
                      : isDarkMode
                      ? 'bg-slate-800 border-slate-700'
                      : 'bg-white border-orange-200'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      isFoodCustomDate ? 'text-white' : isDarkMode ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? '+ কাস্টম তারিখ' : '+ Custom Date'}
                  </Text>
                </TouchableOpacity>
              </View>

              {isFoodCustomDate && (
                <TextInput
                  value={foodCustomDateText}
                  onChangeText={setFoodCustomDateText}
                  placeholder={isBangla ? 'যেমন: 25 Dec 2026 বা 2026-12-25' : 'e.g. 25 Dec 2026 or 2026-12-25'}
                  placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold mb-2.5 ${
                    isDarkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-100'
                      : 'bg-white border-orange-300 text-slate-900'
                  }`}
                />
              )}

              <View className="flex-row flex-wrap gap-2">
                {foodTimeOptions.map((tOpt, idx) => {
                  const active = !isFoodCustomTime && foodSelectedTimeIdx === idx;
                  return (
                    <TouchableOpacity
                      key={tOpt.label}
                      activeOpacity={0.85}
                      onPress={() => {
                        setIsFoodCustomTime(false);
                        setFoodSelectedTimeIdx(idx);
                      }}
                      className={`px-3 py-2 rounded-xl border ${
                        active
                          ? 'bg-orange-500 border-orange-500'
                          : isDarkMode
                          ? 'bg-slate-800 border-slate-700'
                          : 'bg-white border-orange-200'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          active ? 'text-white' : isDarkMode ? 'text-slate-200' : 'text-slate-700'
                        }`}
                      >
                        {tOpt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setIsFoodCustomTime((prev) => !prev)}
                  className={`px-3 py-2 rounded-xl border ${
                    isFoodCustomTime
                      ? 'bg-orange-500 border-orange-500'
                      : isDarkMode
                      ? 'bg-slate-800 border-slate-700'
                      : 'bg-white border-orange-200'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      isFoodCustomTime ? 'text-white' : isDarkMode ? 'text-slate-200' : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? '+ কাস্টম সময়' : '+ Custom Time'}
                  </Text>
                </TouchableOpacity>
              </View>

              {isFoodCustomTime && (
                <TextInput
                  value={foodCustomTimeText}
                  onChangeText={setFoodCustomTimeText}
                  placeholder={isBangla ? 'যেমন: 07:30 PM' : 'e.g. 07:30 PM'}
                  placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold mt-2.5 ${
                    isDarkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-100'
                      : 'bg-white border-orange-300 text-slate-900'
                  }`}
                />
              )}
            </View>
          )}

          {/* Action Buttons Row */}
          {isOutOfStock ? (
            <View className="flex-row items-center gap-3">
              <View
                className={`flex-1 h-13 py-3.5 rounded-2xl border items-center justify-center ${
                  isDarkMode
                    ? 'bg-red-950/40 border-red-800/60'
                    : 'bg-red-50 border-red-200'
                }`}
              >
                <Text className="text-red-600 font-black text-xs sm:text-sm tracking-wide uppercase">
                  {isBangla ? 'স্টক শেষ — কার্টে যোগ করা যাবে না' : 'OUT OF STOCK'}
                </Text>
              </View>
            </View>
          ) : (
            <View className="flex-row items-center gap-3">
              {/* Add To Cart */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleAddToCart}
                className={`flex-1 h-13 py-3.5 rounded-2xl border items-center justify-center ${
                  isAdded
                    ? 'bg-emerald-600 border-emerald-600'
                    : isDarkMode
                    ? 'bg-slate-800 border-slate-700'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <Text
                  className={`font-black text-xs sm:text-sm tracking-wide ${
                    isAdded ? 'text-white' : isDarkMode ? 'text-slate-50' : 'text-slate-900'
                  }`}
                >
                  {isAdded
                    ? isBangla
                      ? 'যোগ করা হয়েছে'
                      : 'ADDED TO CART'
                    : isBangla
                    ? 'কার্টে যোগ করুন'
                    : 'ADD TO CART'}
                </Text>
              </TouchableOpacity>

              {/* Buy Now */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleBuyNow}
                className="flex-1 h-13 py-3.5 rounded-2xl bg-blue-600 items-center justify-center"
              >
                <Text className="text-white font-black text-xs sm:text-sm tracking-wide">
                  {isBangla ? 'এখনই কিনুন' : 'BUY NOW'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* 3. Tabbed Details Section (Description, Specifications, Reviews) */}
        <View className="mb-6">
          {/* Tab Header Buttons */}
          <View className="flex-row items-center border-b border-slate-200 dark:border-slate-800 mb-4 gap-6">
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setActiveTab('description')}
              className={`pb-3 ${
                activeTab === 'description'
                  ? 'border-b-2 border-blue-600'
                  : ''
              }`}
            >
              <Text
                className={`font-extrabold text-xs sm:text-sm uppercase tracking-wide ${
                  activeTab === 'description'
                    ? 'text-blue-600'
                    : 'text-slate-400'
                }`}
              >
                {isBangla ? 'বিবরণ' : 'DESCRIPTION'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setActiveTab('specifications')}
              className={`pb-3 ${
                activeTab === 'specifications'
                  ? 'border-b-2 border-blue-600'
                  : ''
              }`}
            >
              <Text
                className={`font-extrabold text-xs sm:text-sm uppercase tracking-wide ${
                  activeTab === 'specifications'
                    ? 'text-blue-600'
                    : 'text-slate-400'
                }`}
              >
                {isBangla ? 'স্পেসিফিকেশন' : 'SPECIFICATIONS'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setActiveTab('reviews')}
              className={`pb-3 ${
                activeTab === 'reviews'
                  ? 'border-b-2 border-blue-600'
                  : ''
              }`}
            >
              <Text
                className={`font-extrabold text-xs sm:text-sm uppercase tracking-wide ${
                  activeTab === 'reviews'
                    ? 'text-blue-600'
                    : 'text-slate-400'
                }`}
              >
                {isBangla ? 'রিভিউ' : 'REVIEWS'} ({isBangla ? toBanglaNumber(totalReviewsCount) : totalReviewsCount})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tab Contents */}
          {activeTab === 'description' && (
            <View className="gap-3">
              <Text
                className={`text-sm leading-6 font-medium ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                {product.description ||
                  (isBangla
                    ? 'এই পণ্যের জন্য কোনো অতিরিক্ত বিবরণ দেওয়া নেই।'
                    : 'No additional description provided for this product.')}
              </Text>

              {/* Dynamic features / highlights from API */}
              {Array.isArray(product.features || product.highlights || product.bullets) &&
                (product.features || product.highlights || product.bullets).map((feat: string, fIdx: number) => (
                  <View key={fIdx} className="flex-row items-center gap-2.5 mt-1">
                    <View className="w-5 h-5 rounded-full bg-blue-50 dark:bg-slate-800 justify-center items-center">
                      <Ionicons name="checkmark-circle-outline" size={16} color="#2563EB" />
                    </View>
                    <Text
                      className={`text-xs font-bold flex-1 ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-800'
                      }`}
                    >
                      {feat}
                    </Text>
                  </View>
                ))}
            </View>
          )}

          {activeTab === 'specifications' && (
            <View className="gap-1 py-1">
              {productSpecifications.length > 0 ? (
                productSpecifications.map((spec, sIdx) => (
                  <View
                    key={sIdx}
                    className="flex-row justify-between py-2 border-b border-slate-100 dark:border-slate-800"
                  >
                    <Text className="text-xs font-semibold text-slate-400 flex-1 pr-2">
                      {spec.label}
                    </Text>
                    <Text className="text-xs font-bold text-slate-800 dark:text-slate-100 flex-1 text-right">
                      {spec.value}
                    </Text>
                  </View>
                ))
              ) : (
                <View className="py-6 items-center justify-center">
                  <Ionicons name="information-circle-outline" size={28} color="#94A3B8" />
                  <Text
                    style={{ color: isDarkMode ? '#94A3B8' : '#64748B' }}
                    className="text-xs font-medium mt-1.5 text-center"
                  >
                    {isBangla
                      ? 'এই পণ্যের জন্য কোনো স্পেসিফিকেশন পাওয়া যায়নি।'
                      : 'No specifications available for this product.'}
                  </Text>
                </View>
              )}
            </View>
          )}

          {activeTab === 'reviews' && (
            <View className="gap-4 py-1">
              {/* Submission Success Toast */}
              {submitSuccess && (
                <View
                  style={{
                    backgroundColor: isDarkMode ? '#064E3B' : '#ECFDF5',
                    borderColor: isDarkMode ? '#059669' : '#A7F3D0',
                  }}
                  className="flex-row items-center gap-2 p-3.5 rounded-2xl border"
                >
                  <Ionicons name="checkmark-circle" size={20} color="#059669" />
                  <Text
                    style={{ color: isDarkMode ? '#6EE7B7' : '#065F46' }}
                    className="text-xs font-bold flex-1"
                  >
                    {isBangla
                      ? 'আপনার রিভিউ সফলভাবে সাবমিট হয়েছে! ধন্যবাদ।'
                      : 'Your review was submitted successfully! Thank you.'}
                  </Text>
                </View>
              )}

              {/* Rating Overview */}
              <View className="py-2 mb-2">
                <View className="flex-row items-center justify-between gap-4">
                  {/* Left: Overall Score */}
                  <View
                    style={{ borderRightColor: isDarkMode ? '#1E293B' : '#E2E8F0' }}
                    className="items-center justify-center pr-3 border-r min-w-[100px]"
                  >
                    <Text
                      style={{ color: isDarkMode ? '#F8FAFC' : '#0F172A' }}
                      className="text-3xl font-black"
                    >
                      {isBangla ? toBanglaNumber(averageRating) : averageRating}
                    </Text>
                    <View className="flex-row my-1 gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Ionicons
                          key={star}
                          name={
                            averageRatingNum >= star
                              ? 'star'
                              : averageRatingNum >= star - 0.5
                              ? 'star-half'
                              : 'star-outline'
                          }
                          size={14}
                          color="#F59E0B"
                        />
                      ))}
                    </View>
                    <Text
                      style={{ color: isDarkMode ? '#94A3B8' : '#64748B' }}
                      className="text-[11px] font-bold text-center"
                    >
                      {isBangla
                        ? `${toBanglaNumber(totalReviewsCount)} টি রিভিউ`
                        : `${totalReviewsCount} review${totalReviewsCount !== 1 ? 's' : ''}`}
                    </Text>
                  </View>

                  {/* Right: Star Distribution Bars */}
                  <View className="flex-1 gap-1">
                    {starBreakdowns.map(({ star, count, percentage }) => (
                      <View key={star} className="flex-row items-center gap-2">
                        <Text
                          style={{ color: isDarkMode ? '#94A3B8' : '#64748B' }}
                          className="text-[10px] font-bold w-4 text-right"
                        >
                          {isBangla ? toBanglaNumber(star) : star}★
                        </Text>
                        <View
                          style={{ backgroundColor: isDarkMode ? '#334155' : '#E2E8F0' }}
                          className="flex-1 h-2 rounded-full overflow-hidden"
                        >
                          <View
                            style={{
                              width: `${percentage}%`,
                              backgroundColor: '#F59E0B',
                            }}
                            className="h-full rounded-full"
                          />
                        </View>
                        <Text
                          style={{ color: isDarkMode ? '#64748B' : '#94A3B8' }}
                          className="text-[10px] font-bold w-8 text-right"
                        >
                          {isBangla ? `${toBanglaNumber(percentage)}%` : `${percentage}%`}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Restaurant / Kitchen Identifier (if Food Category) */}
                {restaurantName && (
                  <View
                    style={{ borderTopColor: isDarkMode ? '#1E293B' : '#E2E8F0' }}
                    className="mt-3 pt-2.5 border-t flex-row items-center gap-1.5"
                  >
                    <Ionicons name="restaurant-outline" size={14} color="#EA580C" />
                    <Text className="text-xs font-bold text-orange-600">
                      {isBangla ? 'রেস্তোরাঁ / কিচেন:' : 'Kitchen / Restaurant:'} {restaurantName}
                    </Text>
                  </View>
                )}
              </View>

              {/* Action Bar: Write a Review Toggle */}
              <View className="flex-row items-center justify-between">
                <Text
                  style={{ color: isDarkMode ? '#CBD5E1' : '#334155' }}
                  className="text-xs font-black uppercase tracking-wider"
                >
                  {isBangla ? 'গ্রাহকদের মতামত' : 'Customer Reviews'} (
                  {isBangla ? toBanglaNumber(totalReviewsCount) : totalReviewsCount})
                </Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    if (!isLoggedIn) {
                      openMenuDrawer();
                      return;
                    }
                    setShowReviewForm((prev) => !prev);
                  }}
                  style={{
                    backgroundColor: showReviewForm
                      ? (isDarkMode ? 'rgba(225, 29, 72, 0.15)' : '#FFF1F2')
                      : '#059669',
                    borderColor: showReviewForm
                      ? (isDarkMode ? '#E11D48' : '#FECDD3')
                      : '#059669',
                  }}
                  className="flex-row items-center gap-1.5 py-2 px-3 rounded-xl border"
                >
                  <Ionicons
                    name={showReviewForm ? 'close' : 'create-outline'}
                    size={14}
                    color={showReviewForm ? '#E11D48' : '#FFFFFF'}
                  />
                  <Text
                    style={{
                      color: showReviewForm ? '#E11D48' : '#FFFFFF',
                    }}
                    className="text-xs font-black"
                  >
                    {showReviewForm
                      ? isBangla ? 'বাতিল' : 'Cancel'
                      : isBangla ? 'রিভিউ দিন' : 'Write Review'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Expandable Review Form */}
              {showReviewForm && (
                <View className="py-3">
                  <Text
                    style={{ color: isDarkMode ? '#F8FAFC' : '#0F172A' }}
                    className="text-sm font-black mb-1"
                  >
                    {isBangla ? 'আপনার রেটিং ও মতামত দিন' : 'Rate & Review This Product'}
                  </Text>
                  <Text
                    style={{ color: isDarkMode ? '#94A3B8' : '#64748B' }}
                    className="text-[11px] font-semibold mb-3"
                  >
                    {isBangla
                      ? 'আপনার সৎ অভিজ্ঞতা অন্যান্য ক্রেতাদের সঠিক পণ্য ও খাবার নির্বাচনে সাহায্য করবে।'
                      : 'Your honest feedback helps other customers make confident choices.'}
                  </Text>

                  {/* Star Rating Selector */}
                  <View className="mb-3.5">
                    <View className="flex-row items-center gap-2 mb-1.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <TouchableOpacity
                          key={s}
                          activeOpacity={0.7}
                          onPress={() => setSelectedRating(s)}
                          className="p-1"
                        >
                          <Ionicons
                            name={s <= selectedRating ? 'star' : 'star-outline'}
                            size={28}
                            color={s <= selectedRating ? '#F59E0B' : '#CBD5E1'}
                          />
                        </TouchableOpacity>
                      ))}
                    </View>
                    <View
                      style={{
                        backgroundColor: isDarkMode ? '#1E1B4B' : '#FFFBEB',
                        borderColor: isDarkMode ? '#312E81' : '#FDE68A',
                      }}
                      className="self-start py-1 px-2.5 rounded-lg border"
                    >
                      <Text
                        style={{ color: isDarkMode ? '#FCD34D' : '#B45309' }}
                        className="text-xs font-bold"
                      >
                        {getRatingLabel(selectedRating)}
                      </Text>
                    </View>
                  </View>

                  {/* Name Input */}
                  <View className="mb-3">
                    <Text
                      style={{ color: isDarkMode ? '#CBD5E1' : '#334155' }}
                      className="text-xs font-bold mb-1.5"
                    >
                      {isBangla ? 'আপনার নাম' : 'Your Name'}
                    </Text>
                    <TextInput
                      value={reviewerName}
                      onChangeText={setReviewerName}
                      placeholder={user?.name || (isBangla ? 'আপনার নাম লিখুন' : 'Enter your name')}
                      placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                      style={{
                        backgroundColor: isDarkMode ? '#020617' : '#F8FAFC',
                        borderColor: isDarkMode ? '#334155' : '#CBD5E1',
                        color: isDarkMode ? '#F8FAFC' : '#0F172A',
                      }}
                      className="h-11 px-3.5 rounded-xl border text-xs font-semibold"
                    />
                  </View>

                  {/* Headline Input */}
                  <View className="mb-3">
                    <Text
                      style={{ color: isDarkMode ? '#CBD5E1' : '#334155' }}
                      className="text-xs font-bold mb-1.5"
                    >
                      {isBangla ? 'রিভিউ শিরোনাম (ঐচ্ছিক)' : 'Headline (Optional)'}
                    </Text>
                    <TextInput
                      value={reviewHeadline}
                      onChangeText={setReviewHeadline}
                      placeholder={isBangla ? 'যেমন: খুব ভালো কোয়ালিটি' : 'e.g. Great quality product'}
                      placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                      style={{
                        backgroundColor: isDarkMode ? '#020617' : '#F8FAFC',
                        borderColor: isDarkMode ? '#334155' : '#CBD5E1',
                        color: isDarkMode ? '#F8FAFC' : '#0F172A',
                      }}
                      className="h-11 px-3.5 rounded-xl border text-xs font-semibold"
                    />
                  </View>

                  {/* Review Textarea */}
                  <View className="mb-4">
                    <Text
                      style={{ color: isDarkMode ? '#CBD5E1' : '#334155' }}
                      className="text-xs font-bold mb-1.5"
                    >
                      {isBangla ? 'আপনার রিভিউ / মন্তব্য *' : 'Your Review / Comments *'}
                    </Text>
                    <TextInput
                      value={reviewComment}
                      onChangeText={setReviewComment}
                      multiline
                      numberOfLines={4}
                      textAlignVertical="top"
                      placeholder={
                        isBangla
                          ? 'পণ্যটির গুণমান, প্যাকেজিং, স্বাদ বা ডেলিভারি অভিজ্ঞতা সম্পর্কে বিস্তারিত লিখুন...'
                          : 'Describe product quality, freshness, taste or delivery experience...'
                      }
                      placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                      style={{
                        backgroundColor: isDarkMode ? '#020617' : '#F8FAFC',
                        borderColor: isDarkMode ? '#334155' : '#CBD5E1',
                        color: isDarkMode ? '#F8FAFC' : '#0F172A',
                      }}
                      className="min-h-[90px] p-3 rounded-xl border text-xs font-semibold"
                    />
                  </View>

                  {/* Submit Button */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleReviewSubmit}
                    disabled={isSubmittingReview}
                    style={{ backgroundColor: isSubmittingReview ? '#34D399' : '#059669' }}
                    className="h-11 rounded-xl items-center justify-center flex-row gap-2"
                  >
                    {isSubmittingReview ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="paper-plane-outline" size={16} color="#FFFFFF" />
                        <Text className="text-xs font-black text-white">
                          {isBangla ? 'রিভিউ সাবমিট করুন' : 'Submit Review'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              {/* Review Cards List */}
              {isLoadingReviews ? (
                <View className="py-6 items-center justify-center">
                  <ActivityIndicator size="small" color="#059669" />
                  <Text
                    style={{ color: isDarkMode ? '#94A3B8' : '#64748B' }}
                    className="text-xs font-semibold mt-2"
                  >
                    {isBangla ? 'রিভিউ লোড হচ্ছে...' : 'Loading reviews...'}
                  </Text>
                </View>
              ) : reviewsList.length === 0 ? (
                <View className="py-8 items-center justify-center text-center">
                  <Ionicons name="chatbubble-ellipses-outline" size={32} color="#94A3B8" />
                  <Text
                    style={{ color: isDarkMode ? '#CBD5E1' : '#334155' }}
                    className="text-xs font-bold mt-2"
                  >
                    {isBangla ? 'এখনো কোনো রিভিউ দেওয়া হয়নি' : 'No reviews submitted yet'}
                  </Text>
                  <Text
                    style={{ color: isDarkMode ? '#64748B' : '#94A3B8' }}
                    className="text-[11px] font-semibold mt-0.5"
                  >
                    {isBangla ? 'প্রথম রিভিউ দিতে ওপরের বাটনে চাপুন।' : 'Be the first to share your experience!'}
                  </Text>
                </View>
              ) : (
                reviewsList.map((review) => {
                  const isHelpful = helpfulLiked[review.id];
                  const initials = (review.userName || 'Customer')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()
                    .slice(0, 2);

                  return (
                    <View
                      key={review.id}
                      style={{
                        borderBottomColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                      }}
                      className="py-3.5 border-b"
                    >
                      {/* Customer Header */}
                      <View className="flex-row items-center justify-between mb-2">
                        <View className="flex-row items-center gap-2.5">
                          {/* Avatar Circle */}
                          <View
                            style={{
                              backgroundColor: isDarkMode ? '#1E293B' : '#ECFDF5',
                              borderColor: isDarkMode ? '#334155' : '#A7F3D0',
                            }}
                            className="w-8 h-8 rounded-full border items-center justify-center"
                          >
                            <Text
                              style={{ color: isDarkMode ? '#6EE7B7' : '#047857' }}
                              className="text-[11px] font-black"
                            >
                              {initials}
                            </Text>
                          </View>
                          <View>
                            <Text
                              style={{ color: isDarkMode ? '#F8FAFC' : '#0F172A' }}
                              className="text-xs font-black"
                            >
                              {review.userName}
                            </Text>
                            <View className="flex-row items-center gap-1">
                              <Ionicons name="checkmark-circle" size={11} color="#059669" />
                              <Text
                                style={{ color: isDarkMode ? '#10B981' : '#059669' }}
                                className="text-[10px] font-bold"
                              >
                                {isBangla ? 'ভেরিফাইড ক্রেতা' : 'Verified Buyer'}
                              </Text>
                            </View>
                          </View>
                        </View>
                        <Text
                          style={{ color: isDarkMode ? '#94A3B8' : '#64748B' }}
                          className="text-[11px] font-semibold"
                        >
                          {formatReviewDate(review.date, isBangla)}
                        </Text>
                      </View>

                      {/* Stars */}
                      <View className="flex-row items-center gap-0.5 mb-2">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Ionicons
                            key={s}
                            name={s <= review.rating ? 'star' : 'star-outline'}
                            size={13}
                            color={s <= review.rating ? '#F59E0B' : '#CBD5E1'}
                          />
                        ))}
                      </View>

                      {/* Review Headline */}
                      {review.headline ? (
                        <Text
                          style={{ color: isDarkMode ? '#F8FAFC' : '#0F172A' }}
                          className="text-xs font-black mb-1"
                        >
                          {review.headline}
                        </Text>
                      ) : null}

                      {/* Review Comment */}
                      <Text
                        style={{ color: isDarkMode ? '#CBD5E1' : '#334155' }}
                        className="text-xs font-medium leading-relaxed mb-3"
                      >
                        {review.comment}
                      </Text>

                      {/* Attached Images */}
                      {Array.isArray(review.images) && review.images.length > 0 && (
                        <View className="flex-row flex-wrap gap-2 mb-3">
                          {review.images.map((imgUri, idx) => (
                            <Image
                              key={idx}
                              source={{ uri: resolveImageUrl(imgUri) }}
                              style={{ width: 56, height: 56, borderRadius: 10 }}
                              resizeMode="cover"
                            />
                          ))}
                        </View>
                      )}

                      {/* Helpful Button */}
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => toggleHelpful(review.id)}
                        style={{
                          backgroundColor: isHelpful
                            ? (isDarkMode ? 'rgba(5, 150, 105, 0.2)' : '#ECFDF5')
                            : (isDarkMode ? '#1E293B' : '#F8FAFC'),
                          borderColor: isHelpful
                            ? (isDarkMode ? '#059669' : '#A7F3D0')
                            : (isDarkMode ? '#334155' : '#E2E8F0'),
                        }}
                        className="self-start flex-row items-center gap-1.5 py-1 px-2.5 rounded-lg border"
                      >
                        <Ionicons
                          name={isHelpful ? 'thumbs-up' : 'thumbs-up-outline'}
                          size={13}
                          color={isHelpful ? '#059669' : (isDarkMode ? '#94A3B8' : '#64748B')}
                        />
                        <Text
                          style={{
                            color: isHelpful
                              ? (isDarkMode ? '#34D399' : '#047857')
                              : (isDarkMode ? '#CBD5E1' : '#475569'),
                          }}
                          className="text-[11px] font-bold"
                        >
                          {isBangla ? 'উপকারী' : 'Helpful'}{' '}
                          ({isBangla
                            ? toBanglaNumber((review.helpfulCount || 0) + (isHelpful ? 1 : 0))
                            : (review.helpfulCount || 0) + (isHelpful ? 1 : 0)})
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })
              )}
            </View>
          )}
        </View>

        {/* 5. 4 Trust / Service Feature Badges (2 items per line 2x2 Grid) */}
        <View className="flex-row flex-wrap justify-between gap-y-4 mb-4 pt-2">
          {/* Badge 1: Express Fast Delivery */}
          <View
            style={{ width: '48.5%' }}
            className="p-1 justify-between"
          >
            <View className="w-10 h-10 rounded-xl bg-emerald-100/70 justify-center items-center mb-2">
              <Ionicons name="bus-outline" size={20} color="#059669" />
            </View>
            <View>
              <Text
                className={`text-xs font-black mb-0.5 ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                Express Fast Delivery
              </Text>
              <Text className="text-[11px] font-semibold text-slate-500 leading-4">
                Swift delivery directly to your doorstep
              </Text>
            </View>
          </View>

          {/* Badge 2: 100% Genuine & Fresh */}
          <View
            style={{ width: '48.5%' }}
            className="p-1 justify-between"
          >
            <View className="w-10 h-10 rounded-xl bg-teal-100/70 justify-center items-center mb-2">
              <Ionicons name="shield-checkmark-outline" size={20} color="#0D9488" />
            </View>
            <View>
              <Text
                className={`text-xs font-black mb-0.5 ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                100% Genuine & Fresh
              </Text>
              <Text className="text-[11px] font-semibold text-slate-500 leading-4">
                Directly sourced from verified merchants
              </Text>
            </View>
          </View>

          {/* Badge 3: Secure & Easy Payment */}
          <View
            style={{ width: '48.5%' }}
            className="p-1 justify-between"
          >
            <View className="w-10 h-10 rounded-xl bg-blue-100/70 justify-center items-center mb-2">
              <Ionicons name="card-outline" size={20} color="#2563EB" />
            </View>
            <View>
              <Text className="text-xs font-black text-blue-600 mb-0.5">
                Secure & Easy Payment
              </Text>
              <Text className="text-[11px] font-semibold text-slate-500 leading-4">
                bKash, Nagad, Cards & Cash on Delivery
              </Text>
            </View>
          </View>

          {/* Badge 4: 24/7 Dedicated Support */}
          <View
            style={{ width: '48.5%' }}
            className="p-1 justify-between"
          >
            <View className="w-10 h-10 rounded-xl bg-purple-100/70 justify-center items-center mb-2">
              <Ionicons name="headset-outline" size={20} color="#7C3AED" />
            </View>
            <View>
              <Text
                className={`text-xs font-black mb-0.5 ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                24/7 Dedicated Support
              </Text>
              <Text className="text-[11px] font-semibold text-slate-500 leading-4">
                Instant support assistance anytime
              </Text>
            </View>
          </View>
        </View>

        {/* Related Products Horizontal Carousel with See All */}
        {(() => {
          const apiRelated =
            (detailData as any)?.relatedProducts || (product as any)?.relatedProducts;

          let sourceList: any[] = [];
          if (Array.isArray(apiRelated) && apiRelated.length > 0) {
            sourceList = apiRelated;
          } else if (verticalKey === 'services') {
            const rawSrv: any = relatedServicesData;
            const list =
              rawSrv?.services || rawSrv?.products || rawSrv?.data?.services || rawSrv?.data || rawSrv;
            sourceList = Array.isArray(list) ? list : [];
          } else if (verticalKey === 'grocery') {
            const rawGroc: any = relatedGroceryData;
            const list = rawGroc?.products || rawGroc?.data?.products || rawGroc?.data || rawGroc;
            sourceList = Array.isArray(list) ? list : [];
          } else if (verticalKey === 'pharmacy') {
            const rawPharm: any = relatedPharmacyData;
            const list =
              rawPharm?.products || rawPharm?.data?.products || rawPharm?.data || rawPharm;
            sourceList = Array.isArray(list) ? list : [];
          } else if (verticalKey === 'food') {
            const rawFood: any = relatedFoodData;
            const list =
              rawFood?.dishes || rawFood?.products || rawFood?.data?.dishes || rawFood?.data || rawFood;
            sourceList = Array.isArray(list) ? list : [];
          } else {
            sourceList = Array.isArray(relatedRetailData?.products)
              ? relatedRetailData.products
              : [];
          }

          const currentId = String(product?.id || '');
          const relatedItems = sourceList
            .filter((item: any) => String(item?.id || '') !== currentId)
            .slice(0, 10);

          if (relatedItems.length === 0) return null;

          return (
            <View className="mt-6 -mx-4">
              <ProductDealCarousel
                title="Related Products"
                titleBn="সম্পর্কিত পণ্য"
                items={relatedItems}
                targetVertical={verticalKey}
                seeAllSubCategory={categoryName !== 'Products' ? categoryName : undefined}
              />
            </View>
          );
        })()}
      </ScrollView>
    </View>
  );
};
