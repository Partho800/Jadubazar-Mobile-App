import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { rootNavigate } from '../../navigation/navigationRef';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useProduct } from '../../context/ProductContext';
import { useCategory } from '../../context/CategoryContext';
import { useScrollNotifier } from '../../context/ScrollContext';
import { useFlyToCart } from '../../context/FlyToCartContext';
import { cartStore } from '../../store/cartStore';
import { useWishlist } from '../../hooks/useWishlist';
import { AppText as Text } from '../common/AppText';
import { useCartQuantities } from '../../hooks/useCartQuantities';
import { isProductOutOfStock } from '../../utils/stock';
import { CardCartStepper } from '../common/CardCartStepper';
import { extractProductVariants } from '../../utils/productVariants';
import { openVariantPicker } from '../common/VariantPickerModal';
import { PharmacyProduct } from '../../api/services/pharmacy.service';
import { formatAmount } from '../../utils/formatPrice';

export interface PharmacyProductItem {
  id: string;
  brand: string;
  titleKey?: string;
  defaultTitle: string;
  nameBn?: string;
  price: number;
  oldPrice?: number;
  rating: number;
  reviewsCount: number;
  imageUrl?: string;
  specBadge: string;
  discountBadge?: string;
  categoryName: string;
  prescriptionRequired?: boolean;
  requiresPrescription?: boolean;
  specifications?: any;
}

export interface PharmacySectionData {
  id: string;
  titleKey?: string;
  defaultTitle: string;
  titleBn?: string;
  subKey?: string;
  defaultSub: string;
  subBn?: string;
  iconName: keyof typeof Ionicons.glyphMap;
  itemsCount: string;
  products: PharmacyProductItem[];
}

interface PharmacyProductSectionProps {
  section: PharmacySectionData;
}

const SingleSectionCarousel: React.FC<PharmacyProductSectionProps> = ({ section }) => {
  const { setActiveCategory, setActiveSubCategory } = useCategory();
  const { getQty, decrement } = useCartQuantities();
  const { isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();
  const { openProductDetails } = useProduct();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { triggerFlyToCart } = useFlyToCart();
  const { registerListener } = useScrollNotifier();

  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [visibleCount, setVisibleCount] = useState<number>(4);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const sectionLayoutRef = useRef<{ y: number; height: number }>({ y: 0, height: 0 });

  const productList = Array.isArray(section.products) ? section.products : [];

  useEffect(() => {
    const unregister = registerListener((scrollY, viewportHeight) => {
      if (visibleCount >= productList.length || isLoadingMore) return;
      const { y, height } = sectionLayoutRef.current;
      if (y === 0) return;

      if (scrollY + viewportHeight >= y + height - 200) {
        setIsLoadingMore(true);
        setTimeout(() => {
          setVisibleCount((prev) => Math.min(prev + 4, productList.length));
          setIsLoadingMore(false);
        }, 250);
      }
    });

    return unregister;
  }, [productList.length, visibleCount, isLoadingMore, registerListener]);

  const handleViewAll = (secId: string) => {
    setActiveCategory('pharmacy');
    let subCat: string | null = null;
    if (secId === 'sec_medicines') subCat = 'Prescription Medicine';
    else if (secId === 'sec_babycare') subCat = 'Baby & Mother Care';
    else if (secId === 'sec_devices') subCat = 'Healthcare Devices';
    else if (secId === 'sec_supplements') subCat = 'Vitamins & Supplements';
    setActiveSubCategory(subCat);
    try {
      rootNavigate('CategoriesTab');
    } catch (e) {}
  };

  const handleAddToCart = (prod: PharmacyProductItem) => {
    const isRxReq = Boolean(
      prod.prescriptionRequired ||
      prod.requiresPrescription ||
      prod.specBadge?.toLowerCase().includes('prescription') ||
      prod.specBadge?.toLowerCase().includes('rx')
    );

    const added = cartStore.addItem({
      id: prod.id,
      name: prod.defaultTitle,
      price: prod.price,
      originalPrice: prod.oldPrice,
      image: prod.imageUrl || '',
      category: 'pharmacy',
      prescriptionRequired: isRxReq,
      requiresPrescription: isRxReq,
      specifications: prod.specifications,
    });

    if (!added) return;

    setAddedIds((prev) => ({ ...prev, [prod.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [prod.id]: false }));
    }, 1200);
  };

  const handleToggleWishlist = (prod: PharmacyProductItem) => {
    toggleWishlist({
      id: prod.id,
      title: prod.defaultTitle,
      price: prod.price,
      image: prod.imageUrl || '',
    });
  };

  const sectionTitle = isBangla
    ? section.titleBn || (section.titleKey && t(section.titleKey) !== section.titleKey ? t(section.titleKey) : section.defaultTitle)
    : (section.titleKey && t(section.titleKey) !== section.titleKey ? t(section.titleKey) : section.defaultTitle);

  const sectionSub = isBangla
    ? section.subBn || (section.subKey && t(section.subKey) !== section.subKey ? t(section.subKey) : section.defaultSub)
    : (section.subKey && t(section.subKey) !== section.subKey ? t(section.subKey) : section.defaultSub);

  if (productList.length === 0) {
    return null;
  }

  const displayedItems = productList.slice(0, visibleCount);

  return (
    <View
      onLayout={(e) => {
        sectionLayoutRef.current = {
          y: e.nativeEvent.layout.y,
          height: e.nativeEvent.layout.height,
        };
      }}
      className="mb-10 w-full max-w-[1100px] self-center"
    >
      {/* 1. Header Area */}
      <View className="px-4 mb-4">
        {/* Title & Badge Row */}
        <View className="flex-row items-center flex-wrap gap-2 mb-1">
          {/* Icon Pill */}
          <View
            className={`w-8 h-8 rounded-full items-center justify-center border ${
              isDarkMode
                ? 'bg-teal-950 border-teal-800'
                : 'bg-teal-50 border-teal-100'
            }`}
          >
            <Ionicons
              name={section.iconName}
              size={18}
              color={isDarkMode ? '#2DD4BF' : '#0D9488'}
            />
          </View>

          {/* Section Title */}
          <Text
            className={`text-lg sm:text-2xl font-black tracking-tight ${
              isDarkMode ? 'text-slate-50' : 'text-[#0F172A]'
            }`}
          >
            {sectionTitle}
          </Text>
        </View>

        {/* Subtitle Description */}
        <Text
          className={`text-xs sm:text-sm font-medium leading-relaxed ${
            isDarkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {sectionSub}
        </Text>

        {/* View All Button */}
        <View className="flex-row items-center justify-end mt-2 sm:-mt-6">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => handleViewAll(section.id)}
            className={`flex-row items-center px-3 py-1.5 rounded-full border shadow-xs gap-1 ${
              isDarkMode
                ? 'bg-teal-950 border-teal-800'
                : 'bg-teal-50 border-teal-200/80'
            }`}
          >
            <Text
              className={`text-xs sm:text-sm font-extrabold ${
                isDarkMode ? 'text-teal-300' : 'text-[#0D9488]'
              }`}
            >
              {t('viewAll')}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={14}
              color={isDarkMode ? '#5EEAD4' : '#0D9488'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. 2-Column Vertical Grid of Cards (necha nech) */}
      <View className="px-4 flex-row flex-wrap justify-between gap-y-3.5">
        {displayedItems.map((prod) => {
          const isAdded = addedIds[prod.id];
          const isLiked = isWishlisted(prod.id);
          const title = isBangla ? prod.nameBn || prod.defaultTitle : prod.defaultTitle;

          return (
            <TouchableOpacity
              key={prod.id}
              activeOpacity={0.92}
              onPress={() =>
                openProductDetails({
                  id: prod.id,
                  title: title,
                  price: `৳${formatAmount(prod.price)}`,
                  oldPrice: prod.oldPrice ? `৳${formatAmount(prod.oldPrice)}` : undefined,
                  imageUrl: prod.imageUrl || '',
                  category: prod.categoryName,
                  rating: prod.rating,
                  reviewsCount: prod.reviewsCount,
                  discountBadge: prod.discountBadge,
                })
              }
              style={{ width: '48.5%', borderRadius: 16 }}
              className={`border overflow-hidden shadow-xs justify-between relative ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200/90'
              }`}
            >
              {/* Product Top Image Area */}
              <View className="w-full h-[155px] sm:h-[175px] bg-slate-50 dark:bg-slate-950 relative justify-center items-center overflow-hidden">
                {prod.imageUrl ? (
                  <Image
                    source={{ uri: prod.imageUrl }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="w-full h-full items-center justify-center bg-teal-500/10">
                    <Ionicons name="medkit-outline" size={38} color="#0D9488" />
                  </View>
                )}

                {/* Top-Left Discount Ribbon Badge */}
                {prod.discountBadge ? (
                  <View className="absolute top-0 left-2.5 z-10 bg-red-600 px-2 py-0.5 rounded-b-md shadow-xs">
                    <Text className="text-white text-[10px] font-black uppercase tracking-wide">
                      {prod.discountBadge}
                    </Text>
                  </View>
                ) : null}

                {/* Top-Right Wishlist Heart Button */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => handleToggleWishlist(prod)}
                  className={`absolute top-2.5 right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full items-center justify-center z-10 shadow-xs border ${
                    isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'
                  }`}
                >
                  <Ionicons
                    name={isLiked ? 'heart' : 'heart-outline'}
                    size={16}
                    color={isLiked ? '#EF4444' : isDarkMode ? '#F8FAFC' : '#334155'}
                  />
                </TouchableOpacity>

                {/* Bottom Spec Badge (e.g. 20 TABLETS) */}
                {prod.specBadge ? (
                  <View className="absolute bottom-2 right-2 bg-slate-900/85 dark:bg-slate-800/90 px-2.5 py-0.5 rounded-full flex-row items-center gap-0.5 shadow-xs">
                    <Text className="text-white text-[9px] font-black tracking-wider uppercase">
                      {prod.specBadge}
                    </Text>
                    <Ionicons name="chevron-down" size={9} color="#FFFFFF" />
                  </View>
                ) : null}
              </View>

              {/* Product Info Area */}
              <View className="p-3 pt-2.5 pb-3 justify-between flex-1">
                <View>
                  {/* Brand Name */}
                  <Text className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-0.5">
                    {prod.brand}
                  </Text>

                  {/* Product Title */}
                  <Text
                    numberOfLines={2}
                    className={`text-xs sm:text-sm font-extrabold leading-4 mb-1.5 ${
                      isDarkMode ? 'text-slate-100' : 'text-[#0F172A]'
                    }`}
                  >
                    {title}
                  </Text>

                  {/* Rating Row */}
                  <View className="flex-row items-center gap-1 mb-2">
                    <Ionicons name="star" size={12} color="#EAB308" />
                    <Text
                      className={`text-xs font-black ${
                        isDarkMode ? 'text-slate-100' : 'text-slate-900'
                      }`}
                    >
                      {prod.rating}
                    </Text>
                    <Text className="text-[11px] font-medium text-slate-400">
                      ({prod.reviewsCount})
                    </Text>
                  </View>
                </View>

                {/* Price & Add to Cart Button Row with Fly Animation */}
                <View className="flex-row items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                  <View className="justify-center">
                    {prod.oldPrice ? (
                      <Text className="text-[10px] sm:text-xs text-slate-400 line-through">
                        ৳{formatAmount(prod.oldPrice)}
                      </Text>
                    ) : null}
                    <Text
                      className={`text-sm sm:text-base font-black ${
                        isDarkMode ? 'text-slate-50' : 'text-[#0F172A]'
                      }`}
                    >
                      ৳{formatAmount(prod.price)}
                    </Text>
                  </View>

                  {/* Add to Cart / Quantity Stepper (- qty +) */}
                  <CardCartStepper
                    quantity={getQty(prod.id)}
                    accentColor="#009689"
                    outOfStock={isProductOutOfStock(prod)}
                    isBangla={isBangla}
                    onAdd={(e) => {
                      const variants = extractProductVariants(prod);
                      if (variants.length > 1 && getQty(prod.id) === 0) {
                        openVariantPicker({
                          product: prod,
                          title,
                          basePrice: prod.price,
                          imageUrl: prod.imageUrl,
                          accentColor: '#009689',
                          variants,
                          onConfirm: (selected) => {
                            cartStore.addItem({
                              id: prod.id,
                              name: `${title} (${selected.label})`,
                              price: selected.price ?? prod.price,
                              image: prod.imageUrl || '',
                              category: 'pharmacy',
                              prescriptionRequired: Boolean(prod.prescriptionRequired),
                              selectedSize: selected.size,
                            });
                          },
                        });
                        return;
                      }
                      const pageX = e?.nativeEvent?.pageX || 100;
                      const pageY = e?.nativeEvent?.pageY || 200;
                      triggerFlyToCart({
                        startX: pageX - 18,
                        startY: pageY - 18,
                        imageUrl: prod.imageUrl,
                        onComplete: () => {
                          handleAddToCart(prod);
                        },
                      });
                    }}
                    onDecrement={() => decrement(prod.id)}
                  />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Loading Spinner for Infinite Scroll */}
      {isLoadingMore && (
        <View className="py-4 items-center justify-center w-full">
          <ActivityIndicator size="small" color="#0D9488" />
        </View>
      )}
    </View>
  );
};

interface PharmacyProductSectionsProps {
  products?: PharmacyProduct[];
  everydayMedicines?: PharmacyProduct[];
  motherBaby?: PharmacyProduct[];
  medicalDevices?: PharmacyProduct[];
  healthNutrition?: PharmacyProduct[];
}

export const PharmacyProductSections: React.FC<PharmacyProductSectionsProps> = ({
  products,
  everydayMedicines,
  motherBaby,
  medicalDevices,
  healthNutrition,
}) => {
  const mapLiveProduct = (p: PharmacyProduct): PharmacyProductItem => ({
    id: String(p.id),
    brand: typeof p.brand === 'object' && p.brand
      ? String((p.brand as any).name || (p.brand as any).title || 'PHARMA')
      : String(p.brand || 'PHARMA'),
    defaultTitle: p.defaultTitle || p.name || 'Medicine',
    nameBn: p.nameBn || p.titleBn,
    price: p.price || 0,
    oldPrice: p.oldPrice,
    rating: typeof p.rating === 'number' ? p.rating : 4.8,
    reviewsCount: p.reviewsCount || 0,
    imageUrl: p.imageUrl || undefined,
    specBadge: p.specBadge || 'PACK',
    discountBadge: p.discountBadge,
    categoryName: typeof p.categoryName === 'object' && p.categoryName
      ? String((p.categoryName as any).name || 'Pharmacy')
      : String(p.categoryName || 'Pharmacy'),
    prescriptionRequired: Boolean(
      p.prescriptionRequired ||
      p.requiresPrescription ||
      (p as any).isRx ||
      (p as any).specifications?.RequiresPrescription === 'Yes' ||
      (p as any).specifications?.requiresPrescription === true
    ),
    requiresPrescription: Boolean(
      p.prescriptionRequired ||
      p.requiresPrescription ||
      (p as any).isRx ||
      (p as any).specifications?.RequiresPrescription === 'Yes' ||
      (p as any).specifications?.requiresPrescription === true
    ),
    specifications: (p as any).specifications,
  });

  const rawSections: PharmacySectionData[] = [];

  // 1. Everyday Medicines (From API)
  if (Array.isArray(everydayMedicines) && everydayMedicines.length > 0) {
    rawSections.push({
      id: 'sec_medicines',
      titleKey: 'everydayMedicines',
      defaultTitle: 'Everyday Medicines & Pain Relief',
      titleBn: 'নিয়মিত প্রয়োজনীয় ওষুধ ও ব্যথানাশক',
      subKey: 'everydayMedicinesSub',
      defaultSub: 'Authentic prescription drugs & pain relievers',
      subBn: 'পরীক্ষিত প্রেসক্রিপশন ওষুধ ও ব্যথানাশক',
      iconName: 'medkit-outline',
      itemsCount: `${everydayMedicines.length} ITEMS`,
      products: everydayMedicines.map(mapLiveProduct),
    });
  }

  // 2. Baby & Mother Care (From API)
  if (Array.isArray(motherBaby) && motherBaby.length > 0) {
    rawSections.push({
      id: 'sec_babycare',
      titleKey: 'babyMotherCare',
      defaultTitle: 'Baby & Mother Care',
      titleBn: 'মা ও শিশুর যত্ন',
      subKey: 'babyMotherCareSub',
      defaultSub: 'Nutritious baby food, diapers & baby care products',
      subBn: 'শিশুখাদ্য, ডায়াপার ও লোশন',
      iconName: 'happy-outline',
      itemsCount: `${motherBaby.length} ITEMS`,
      products: motherBaby.map(mapLiveProduct),
    });
  }

  // 3. Healthcare Devices (From API)
  if (Array.isArray(medicalDevices) && medicalDevices.length > 0) {
    rawSections.push({
      id: 'sec_devices',
      titleKey: 'medicalDevices',
      defaultTitle: 'Healthcare Devices',
      titleBn: 'চিকিৎসা সরঞ্জাম ও মনিটর',
      subKey: 'medicalDevicesSub',
      defaultSub: 'Digital monitors, thermometers & medical equipment',
      subBn: 'বিপি মনিটর, থার্মোমিটার ও নেবুলাইজার',
      iconName: 'pulse-outline',
      itemsCount: `${medicalDevices.length} ITEMS`,
      products: medicalDevices.map(mapLiveProduct),
    });
  }

  // 4. Vitamins & Supplements (From API)
  if (Array.isArray(healthNutrition) && healthNutrition.length > 0) {
    rawSections.push({
      id: 'sec_supplements',
      titleKey: 'vitaminsSupplements',
      defaultTitle: 'Vitamins & Supplements',
      titleBn: 'ভিটামিন ও পুষ্টি উপাদান',
      subKey: 'vitaminsSupplementsSub',
      defaultSub: 'Immunity boosters, multi-vitamins & health supplements',
      subBn: 'রোগ প্রতিরোধ ক্ষমতা ও মাল্টিভিটামিন',
      iconName: 'nutrition-outline',
      itemsCount: `${healthNutrition.length} ITEMS`,
      products: healthNutrition.map(mapLiveProduct),
    });
  }

  // 5. Fallback: If vertical sections are empty but general products exist from API
  if (rawSections.length === 0 && Array.isArray(products) && products.length > 0) {
    rawSections.push({
      id: 'sec_all_medicines',
      defaultTitle: 'Pharmacy & Healthcare Products',
      titleBn: 'ফার্মেসি ও স্বাস্থ্য সামগ্রী',
      defaultSub: 'Order verified medicines and healthcare equipment',
      subBn: 'বিশ্বস্ত ওষুধ ও মেডিকেল সামগ্রী',
      iconName: 'medkit-outline',
      itemsCount: `${products.length} ITEMS`,
      products: products.map(mapLiveProduct),
    });
  }

  if (rawSections.length === 0) {
    return null;
  }

  return (
    <View className="w-full mt-4">
      {rawSections.map((sec) => (
        <SingleSectionCarousel key={sec.id} section={sec} />
      ))}
    </View>
  );
};
