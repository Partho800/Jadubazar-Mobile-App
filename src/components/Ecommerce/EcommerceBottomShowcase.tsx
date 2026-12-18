import React, { useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle, Ellipse, G, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory } from '../../context/CategoryContext';
import { rootNavigate } from '../../navigation/navigationRef';
import { resolveImageUrl } from '../../api/config';
import { useGetRetailBrandsQuery } from '../../api/rtk/retailApi';
import { ecommerceData } from '../../data/productsData';
import { AppText as Text } from '../common/AppText';

interface EcommerceBottomShowcaseProps {
  homeData?: any;
  targetVertical?: 'ecommerce' | 'grocery' | 'pharmacy';
  onShopNowPress?: () => void;
  bottomPromoData?: any;
  partnerBrandsData?: any;
  trustBadgesData?: any;
}

interface BrandDisplayItem {
  id: string;
  name: string;
  key: string;
  accentColor: string;
}

const DEFAULT_ESSENTIALS_IMAGE =
  'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=700&q=80';

const BRAND_ACCENT_COLORS = [
  '#111827',
  '#008751',
  '#1F36C7',
  '#006B68',
  '#1428A0',
  '#DC2626',
];

const CURATED_COMPANY_BRANDS: BrandDisplayItem[] = [
  { id: 'comp-apple', name: 'Apple', key: 'apple', accentColor: '#111827' },
  { id: 'comp-nike', name: 'Nike', key: 'nike', accentColor: '#111827' },
  { id: 'comp-samsung', name: 'Samsung', key: 'samsung', accentColor: '#1428A0' },
  { id: 'comp-aci', name: 'ACI', key: 'aci', accentColor: '#008751' },
  { id: 'comp-unilever', name: 'Unilever', key: 'unilever', accentColor: '#1F36C7' },
  { id: 'comp-himalaya', name: 'Himalaya', key: 'himalaya', accentColor: '#006B68' },
  { id: 'comp-adidas', name: 'Adidas', key: 'adidas', accentColor: '#111827' },
  { id: 'comp-sony', name: 'Sony', key: 'sony', accentColor: '#111827' },
];

const GROCERY_COMPANY_BRANDS: BrandDisplayItem[] = [
  { id: 'groc-aci', name: 'ACI', key: 'aci', accentColor: '#008751' },
  { id: 'groc-unilever', name: 'Unilever', key: 'unilever', accentColor: '#1F36C7' },
  { id: 'groc-himalaya', name: 'Himalaya', key: 'himalaya', accentColor: '#006B68' },
  { id: 'groc-pran', name: 'PRAN', key: 'pran', accentColor: '#DC2626' },
  { id: 'groc-radhuni', name: 'Radhuni', key: 'radhuni', accentColor: '#B91C1C' },
  { id: 'groc-dano', name: 'Dano', key: 'dano', accentColor: '#0369A1' },
];

const GROCERY_DEFAULT_MEAT_IMAGE =
  'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=600&q=80';
const GROCERY_DEFAULT_FISH_IMAGE =
  'https://images.unsplash.com/photo-1510130387422-82bed34b37e9?auto=format&fit=crop&w=600&q=80';
const GROCERY_DEFAULT_ESSENTIALS_IMAGE =
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80';

const PHARMACY_COMPANY_BRANDS: BrandDisplayItem[] = [
  { id: 'phar-square', name: 'Square', key: 'square', accentColor: '#0F766E' },
  { id: 'phar-beximco', name: 'Beximco', key: 'beximco', accentColor: '#1D4ED8' },
  { id: 'phar-incepta', name: 'Incepta', key: 'incepta', accentColor: '#059669' },
  { id: 'phar-renata', name: 'Renata', key: 'renata', accentColor: '#7C3AED' },
  { id: 'phar-aci', name: 'ACI', key: 'aci', accentColor: '#008751' },
  { id: 'phar-himalaya', name: 'Himalaya', key: 'himalaya', accentColor: '#006B68' },
];

const PHARMACY_DEFAULT_BABY_IMAGE =
  'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=600&q=80';
const PHARMACY_DEFAULT_DEVICE_IMAGE =
  'https://images.unsplash.com/photo-1583947215259-38e31be8751f?auto=format&fit=crop&w=600&q=80';
const PHARMACY_DEFAULT_ESSENTIALS_IMAGE =
  'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=700&q=80';

const CompanyLogoMark: React.FC<{
  brandKey: string;
  name: string;
  accentColor: string;
  isDarkMode: boolean;
}> = ({ brandKey, name, accentColor, isDarkMode }) => {
  const k = brandKey.toLowerCase();
  const monoColor = isDarkMode ? '#F8FAFC' : '#111827';

  if (k.includes('apple')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={26} height={30} viewBox="0 0 24 28" fill="none">
          <Path
            d="M19.6 14.8c0-3.1 2.5-4.6 2.6-4.7-1.4-2.1-3.6-2.4-4.4-2.4-1.9-.2-3.7 1.1-4.6 1.1-.9 0-2.4-1.1-4-1.1-2 0-3.9 1.2-5 3-2.1 3.7-.5 9.1 1.5 12.1 1 1.5 2.2 3.1 3.8 3 1.5-.1 2.1-1 3.9-1 1.8 0 2.3 1 4 1 1.6 0 2.7-1.5 3.7-2.9 1.2-1.7 1.6-3.3 1.7-3.4-.1 0-3.2-1.3-3.2-4.7zM16.5 5.4c.8-1 1.4-2.4 1.2-3.9-1.2.1-2.7.8-3.5 1.8-.8.9-1.5 2.3-1.3 3.7 1.4.1 2.8-.7 3.6-1.6z"
            fill={monoColor}
          />
        </Svg>
        <Text style={[styles.logoCaption, { color: monoColor }]}>Apple</Text>
      </View>
    );
  }

  if (k.includes('nike')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={48} height={22} viewBox="0 0 64 24" fill="none">
          <Path
            d="M17.6 21.8c-4.7 1.4-9.6.8-12.5-1.8C2.1 17.3 1.7 12.8 4.4 7.7 5.8 5.1 8 2.4 10.6.4c-.7 2.2-1 5.1.1 7.3 1.5 3 5.2 4.3 9.7 3.2L62.5 1 17.6 21.8z"
            fill={monoColor}
          />
        </Svg>
        <Text style={[styles.logoCaptionBold, { color: monoColor }]}>NIKE</Text>
      </View>
    );
  }

  if (k.includes('samsung')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={70} height={32} viewBox="0 0 110 42" fill="none">
          <G transform="rotate(-7 55 21)">
            <Ellipse cx="55" cy="21" rx="51" ry="17" fill="#1428A0" />
            <SvgText
              x="55"
              y="26"
              fill="#FFFFFF"
              fontSize="14.5"
              fontWeight="900"
              letterSpacing="1"
              textAnchor="middle"
            >
              SAMSUNG
            </SvgText>
          </G>
        </Svg>
      </View>
    );
  }

  if (k.includes('aci')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={48} height={48} viewBox="0 0 64 64" fill="none">
          <Circle cx="32" cy="32" r="29" fill="#008751" />
          <SvgText
            x="32"
            y="34"
            fill="#FFFFFF"
            fontSize="20"
            fontWeight="900"
            letterSpacing="0.5"
            textAnchor="middle"
          >
            ACI
          </SvgText>
          <Path
            d="M12 41c6-4 14-4 20 0s14 4 20 0"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <Path
            d="M16 47c5-3.2 11-3.2 16 0s11 3.2 16 0"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </Svg>
      </View>
    );
  }

  if (k.includes('unilever')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={34} height={34} viewBox="0 0 40 40" fill="none">
          <Path
            d="M8 6h6v18c0 3.3 2.7 6 6 6s6-2.7 6-6V6h6v18c0 6.6-5.4 12-12 12S8 30.6 8 24V6z"
            fill={isDarkMode ? '#60A5FA' : '#1F36C7'}
          />
          <Circle cx="11" cy="11" r="1.8" fill="#FFFFFF" />
          <Circle cx="29" cy="11" r="1.8" fill="#FFFFFF" />
          <Circle cx="11" cy="18" r="1.5" fill="#FFFFFF" />
          <Circle cx="29" cy="18" r="1.5" fill="#FFFFFF" />
          <Circle cx="20" cy="33" r="1.7" fill="#FFFFFF" />
        </Svg>
        <Text
          style={{
            color: isDarkMode ? '#60A5FA' : '#1F36C7',
            fontSize: 10.5,
            fontWeight: '800',
            marginTop: 1,
          }}
        >
          Unilever
        </Text>
      </View>
    );
  }

  if (k.includes('himalaya')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={68} height={28} viewBox="0 0 90 36" fill="none">
          <Path
            d="M8 14c7-5 15-4 22 0-7 2-15 3-22 0z"
            fill="#F97316"
          />
          <SvgText
            x="45"
            y="24"
            fill={isDarkMode ? '#2DD4BF' : '#006B68'}
            fontSize="16"
            fontWeight="900"
            textAnchor="middle"
          >
            Himalaya
          </SvgText>
          <SvgText
            x="45"
            y="34"
            fill={isDarkMode ? '#94A3B8' : '#0F766E'}
            fontSize="7"
            fontWeight="700"
            letterSpacing="1.6"
            textAnchor="middle"
          >
            SINCE 1930
          </SvgText>
        </Svg>
      </View>
    );
  }

  if (k.includes('adidas')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={40} height={24} viewBox="0 0 48 28" fill="none">
          <Path d="M4 25L12 15l5 10H4z" fill={monoColor} />
          <Path d="M17 25L27 9l5 16H17z" fill={monoColor} />
          <Path d="M32 25L43 3l4 22H32z" fill={monoColor} />
        </Svg>
        <Text style={[styles.logoCaptionBold, { color: monoColor, textTransform: 'lowercase' }]}>
          adidas
        </Text>
      </View>
    );
  }

  if (k.includes('sony')) {
    return (
      <View style={styles.logoInner}>
        <Text
          style={{
            color: monoColor,
            fontSize: 16,
            fontWeight: '900',
            letterSpacing: 2,
          }}
        >
          SONY
        </Text>
      </View>
    );
  }

  if (k.includes('pran')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={66} height={32} viewBox="0 0 90 42" fill="none">
          <Ellipse cx="45" cy="21" rx="41" ry="17" fill="#DC2626" />
          <SvgText
            x="45"
            y="27"
            fill="#FFFFFF"
            fontSize="18"
            fontWeight="900"
            letterSpacing="1.2"
            textAnchor="middle"
          >
            PRAN
          </SvgText>
        </Svg>
      </View>
    );
  }

  if (k.includes('radhuni')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={68} height={34} viewBox="0 0 94 44" fill="none">
          <Path d="M4 22c14-14 72-14 86 0-14 14-72 14-86 0z" fill="#B91C1C" />
          <SvgText
            x="47"
            y="26"
            fill="#FACC15"
            fontSize="14.5"
            fontWeight="900"
            textAnchor="middle"
          >
            Radhuni
          </SvgText>
        </Svg>
      </View>
    );
  }

  if (k.includes('dano')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={64} height={32} viewBox="0 0 88 42" fill="none">
          <Ellipse cx="44" cy="21" rx="38" ry="17" fill="#0369A1" />
          <SvgText
            x="44"
            y="27"
            fill="#FFFFFF"
            fontSize="17"
            fontWeight="900"
            letterSpacing="0.8"
            textAnchor="middle"
          >
            DANO
          </SvgText>
        </Svg>
      </View>
    );
  }

  if (k.includes('square')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={30} height={30} viewBox="0 0 36 36" fill="none">
          <Path d="M4 4h28v28H4z" stroke="#0F766E" strokeWidth="4" fill="#0F766E15" />
          <Path d="M15 11h6v5h5v6h-5v5h-6v-5h-5v-6h5v-5z" fill="#0F766E" />
        </Svg>
        <Text style={[styles.logoCaptionBold, { color: isDarkMode ? '#2DD4BF' : '#0F766E' }]}>
          SQUARE
        </Text>
      </View>
    );
  }

  if (k.includes('beximco')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={68} height={30} viewBox="0 0 92 38" fill="none">
          <Ellipse cx="46" cy="19" rx="42" ry="15" fill="#1D4ED8" />
          <SvgText
            x="46"
            y="24"
            fill="#FFFFFF"
            fontSize="13.5"
            fontWeight="900"
            letterSpacing="0.8"
            textAnchor="middle"
          >
            BEXIMCO
          </SvgText>
        </Svg>
      </View>
    );
  }

  if (k.includes('incepta')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={30} height={28} viewBox="0 0 36 32" fill="none">
          <Circle cx="18" cy="16" r="14" fill="#059669" />
          <Path d="M18 8v16M10 16h16" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        </Svg>
        <Text style={[styles.logoCaptionBold, { color: isDarkMode ? '#34D399' : '#059669' }]}>
          INCEPTA
        </Text>
      </View>
    );
  }

  if (k.includes('renata')) {
    return (
      <View style={styles.logoInner}>
        <Svg width={66} height={30} viewBox="0 0 88 38" fill="none">
          <Ellipse cx="44" cy="19" rx="40" ry="15" fill="#7C3AED" />
          <SvgText
            x="44"
            y="24"
            fill="#FFFFFF"
            fontSize="14.5"
            fontWeight="900"
            letterSpacing="1"
            textAnchor="middle"
          >
            RENATA
          </SvgText>
        </Svg>
      </View>
    );
  }

  // Fallback crisp Company Crest + Name for any custom API brand
  const initials = name
    .split(/\s+/)
    .map((w) => w[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={styles.logoInner}>
      <View
        style={[
          styles.fallbackCrest,
          { backgroundColor: `${accentColor}18`, borderColor: accentColor },
        ]}
      >
        <Text style={[styles.fallbackCrestText, { color: accentColor }]}>
          {initials || 'JB'}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        style={[styles.logoCaptionBold, { color: monoColor }]}
      >
        {name}
      </Text>
    </View>
  );
};

const TRUST_BADGES = [
  {
    id: 'delivery',
    titleEn: '60 mins delivery',
    titleBn: '৬০ মিনিটে ডেলিভারি',
    iconName: 'cube-outline' as keyof typeof Ionicons.glyphMap,
  },
  {
    id: 'authorized',
    titleEn: 'Authorized Products',
    titleBn: 'শতভাগ আসল পণ্য',
    iconName: 'shield-checkmark-outline' as keyof typeof Ionicons.glyphMap,
  },
  {
    id: 'support',
    titleEn: 'Customer Service\nSupport',
    titleBn: 'কাস্টমার সার্ভিস\nসাপোর্ট',
    iconName: 'headset-outline' as keyof typeof Ionicons.glyphMap,
  },
  {
    id: 'payments',
    titleEn: 'Flexible Payments',
    titleBn: 'সহজ পেমেন্ট সুবিধা',
    iconName: 'wallet-outline' as keyof typeof Ionicons.glyphMap,
  },
];

export const EcommerceBottomShowcase: React.FC<EcommerceBottomShowcaseProps> = ({
  homeData,
  targetVertical = 'ecommerce',
  onShopNowPress,
  bottomPromoData,
  partnerBrandsData,
  trustBadgesData,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { activeCategoryColor, setActiveCategory, setActiveSubCategory } = useCategory();
  const baseColor =
    targetVertical === 'grocery'
      ? '#059669'
      : targetVertical === 'pharmacy'
      ? '#009689'
      : activeCategoryColor || '#2563EB';

  const isEcommerce = targetVertical === 'ecommerce';
  const { data: brandsResponse } = useGetRetailBrandsQuery(undefined, { skip: !isEcommerce });

  const navigateToCategory = (subCategory?: string) => {
    setActiveCategory(targetVertical);
    if (subCategory) {
      setActiveSubCategory(subCategory);
    }
    try {
      rootNavigate('CategoriesTab');
    } catch (e) {
      onShopNowPress?.();
    }
  };

  const handleBrandPress = (brandName: string) => {
    try {
      rootNavigate('SearchTab', { initialQuery: brandName, query: brandName });
    } catch (e) {
      navigateToCategory();
    }
  };

  // Resolve company logo cards cleanly from curated vector logos + matching live API brand names
  const displayBrands = useMemo<BrandDisplayItem[]>(() => {
    const basePool =
      targetVertical === 'grocery'
        ? GROCERY_COMPANY_BRANDS
        : targetVertical === 'pharmacy'
        ? PHARMACY_COMPANY_BRANDS
        : CURATED_COMPANY_BRANDS;
    const rawApiBrands =
      Array.isArray(partnerBrandsData?.items) && partnerBrandsData.items.length > 0
        ? partnerBrandsData.items
        : isEcommerce && brandsResponse?.brands && brandsResponse.brands.length > 0
        ? brandsResponse.brands
        : Array.isArray(homeData?.brands) && homeData.brands.length > 0
        ? homeData.brands
        : [];

    const matched: BrandDisplayItem[] = [];
    const seenKeys = new Set<string>();

    rawApiBrands.forEach((b: any, idx: number) => {
      const name = String(
        typeof b === 'string' ? b : b?.name || b?.title || ''
      ).trim();
      const lower = name.toLowerCase();
      if (!lower) return;

      const known = basePool.find((c) => lower.includes(c.key));
      if (known && !seenKeys.has(known.key)) {
        seenKeys.add(known.key);
        matched.push({
          ...known,
          id: String(b?.id || b?._id || `api-brand-${idx}`),
        });
      }
    });

    basePool.forEach((c) => {
      if (!seenKeys.has(c.key)) {
        seenKeys.add(c.key);
        matched.push(c);
      }
    });

    return matched;
  }, [partnerBrandsData, brandsResponse, homeData, targetVertical, isEcommerce]);

  // Vertical-specific showcase copy & images via clean lookup
  const verticalConfig = useMemo(() => {
    if (targetVertical === 'grocery') {
      return {
        essentialsImage:
          resolveImageUrl(
            bottomPromoData?.stockUp?.image ||
              homeData?.showcaseBanners?.essentialsBanner?.image ||
              homeData?.essentialsBanner?.image ||
              homeData?.staples?.[0]?.image
          ) || GROCERY_DEFAULT_ESSENTIALS_IMAGE,
        leftImage:
          resolveImageUrl(
            bottomPromoData?.leftCard?.image ||
              homeData?.showcaseBanners?.meatBanner?.image ||
              homeData?.meatFish?.[0]?.image
          ) || GROCERY_DEFAULT_MEAT_IMAGE,
        rightImage:
          resolveImageUrl(
            bottomPromoData?.rightCard?.image ||
              homeData?.showcaseBanners?.fishBanner?.image ||
              homeData?.meatFish?.[1]?.image
          ) || GROCERY_DEFAULT_FISH_IMAGE,
        leftSubCat: 'Fish & Meat',
        rightSubCat: 'Fish & Meat',
        leftTitle: isBangla
          ? bottomPromoData?.leftCard?.titleBn || 'তাজা\nমাংস'
          : bottomPromoData?.leftCard?.title || 'Fresh\nMeat',
        rightTop: isBangla
          ? bottomPromoData?.rightCard?.titleBn || 'তাজা'
          : bottomPromoData?.rightCard?.title?.split(' ')[0] || 'Fresh',
        rightBottom: isBangla
          ? ''
          : bottomPromoData?.rightCard?.title?.split(' ').slice(1).join(' ') || 'Fish',
      };
    }

    if (targetVertical === 'pharmacy') {
      return {
        essentialsImage:
          resolveImageUrl(
            bottomPromoData?.stockUp?.image ||
              homeData?.prescriptionBanner?.image ||
              homeData?.everydayMedicines?.[0]?.imageUrl ||
              homeData?.products?.[0]?.imageUrl
          ) || PHARMACY_DEFAULT_ESSENTIALS_IMAGE,
        leftImage:
          resolveImageUrl(
            bottomPromoData?.leftCard?.image ||
              homeData?.motherBaby?.[0]?.imageUrl ||
              homeData?.motherBaby?.[0]?.image
          ) || PHARMACY_DEFAULT_BABY_IMAGE,
        rightImage:
          resolveImageUrl(
            bottomPromoData?.rightCard?.image ||
              homeData?.medicalDevices?.[0]?.imageUrl ||
              homeData?.medicalDevices?.[0]?.image
          ) || PHARMACY_DEFAULT_DEVICE_IMAGE,
        leftSubCat: 'Mother & Baby',
        rightSubCat: 'Medical Devices',
        leftTitle: isBangla
          ? bottomPromoData?.leftCard?.titleBn || 'মা ও\nশিশু'
          : bottomPromoData?.leftCard?.title || 'Mother\n& Baby',
        rightTop: isBangla
          ? bottomPromoData?.rightCard?.titleBn || 'হেলথ'
          : bottomPromoData?.rightCard?.title?.split(' ')[0] || 'Medical',
        rightBottom: isBangla
          ? ''
          : bottomPromoData?.rightCard?.title?.split(' ').slice(1).join(' ') || 'Devices',
      };
    }

    return {
      essentialsImage:
        resolveImageUrl(
          bottomPromoData?.stockUp?.image ||
            homeData?.essentialsBanner?.image ||
            homeData?.banners?.[2]?.image ||
            homeData?.homeDecoration?.[0]?.imageUrl ||
            homeData?.homeDecoration?.[0]?.image
        ) || DEFAULT_ESSENTIALS_IMAGE,
      leftImage:
        resolveImageUrl(
          bottomPromoData?.leftCard?.image ||
            homeData?.fashion?.[0]?.imageUrl ||
            homeData?.fashion?.[0]?.image ||
            ecommerceData?.trendyFashion?.[0]?.imageUrl
        ) || ecommerceData?.trendyFashion?.[0]?.imageUrl,
      rightImage:
        resolveImageUrl(
          bottomPromoData?.rightCard?.image ||
            homeData?.gadgets?.[0]?.imageUrl ||
            homeData?.gadgets?.[0]?.image ||
            ecommerceData?.smartElectronics?.[0]?.imageUrl
        ) || ecommerceData?.smartElectronics?.[0]?.imageUrl,
      leftSubCat: 'Fashion',
      rightSubCat: 'Gadgets',
      leftTitle: isBangla
        ? bottomPromoData?.leftCard?.titleBn || 'ট্রেন্ডি\nফ্যাশন'
        : bottomPromoData?.leftCard?.title || 'Trendy\nFashion',
      rightTop: isBangla
        ? bottomPromoData?.rightCard?.titleBn || 'স্মার্ট'
        : bottomPromoData?.rightCard?.title?.split(' ')[0] || 'Smart',
      rightBottom: isBangla
        ? ''
        : bottomPromoData?.rightCard?.title?.split(' ').slice(1).join(' ') || 'Gadgets',
    };
  }, [targetVertical, homeData, isBangla, bottomPromoData]);

  const essentialsImage = verticalConfig.essentialsImage;
  const leftPromoImage = verticalConfig.leftImage;
  const rightPromoImage = verticalConfig.rightImage;
  const leftPromoSubCat = verticalConfig.leftSubCat;
  const rightPromoSubCat = verticalConfig.rightSubCat;
  const leftPromoTitle = verticalConfig.leftTitle;
  const rightPromoTopTitle = verticalConfig.rightTop;
  const rightPromoBottomTitle = verticalConfig.rightBottom;

  const resolvedTrustBadges = useMemo(() => {
    const iconMap: Record<string, keyof typeof Ionicons.glyphMap> = {
      Clock: 'time-outline',
      ShieldCheck: 'shield-checkmark-outline',
      Headphones: 'headset-outline',
      CreditCard: 'wallet-outline',
    };
    if (Array.isArray(trustBadgesData?.items) && trustBadgesData.items.length > 0) {
      return trustBadgesData.items.map((item: any, idx: number) => ({
        id: String(item.id || `trust-${idx}`),
        titleEn: item.title || 'Verified Service',
        titleBn: item.titleBn || item.title || 'নির্ভরযোগ্য সেবা',
        iconName: iconMap[item.icon] || 'shield-checkmark-outline',
      }));
    }
    return TRUST_BADGES;
  }, [trustBadgesData]);

  const showStockUp = bottomPromoData?.stockUp?.enabled !== false;
  const showSplitCards =
    bottomPromoData?.leftCard?.enabled !== false ||
    bottomPromoData?.rightCard?.enabled !== false;
  const showPartnerBrands = partnerBrandsData?.enabled !== false;
  const showTrustBadges = trustBadgesData?.enabled !== false;

  return (
    <View style={styles.wrapper}>
      {/* 1. Full-Width Green Essentials Banner ("STOCK UP ON ESSENTIALS") */}
      {showStockUp && (
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => navigateToCategory()}
        style={styles.essentialsCard}
      >
        <Image
          source={{ uri: essentialsImage }}
          style={styles.essentialsRightImg}
          resizeMode="cover"
        />

        <LinearGradient
          colors={['#19773A', '#19773AF0', '#19773A55', 'transparent']}
          locations={[0, 0.44, 0.68, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Subtle Curved Decorative Rings matching screenshot */}
        <View style={styles.decoCircleOuter} pointerEvents="none" />
        <View style={styles.decoCircleInner} pointerEvents="none" />

        <View style={styles.essentialsContent}>
          <Text style={styles.essentialsTitle}>
            {isBangla
              ? bottomPromoData?.stockUp?.titleBn || 'নিত্যপ্রয়োজনীয়\nপণ্য কিনুন'
              : bottomPromoData?.stockUp?.title || 'STOCK UP ON\nESSENTIALS'}
          </Text>

          <View style={[styles.redShopBtn, { backgroundColor: baseColor }]}>
            <Text style={styles.shopBtnText}>
              {isBangla
                ? bottomPromoData?.stockUp?.buttonLabelBn || 'এখনই কিনুন'
                : bottomPromoData?.stockUp?.buttonLabel || 'SHOP NOW'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
      )}

      {/* 2. Side-by-Side 2 Category Promo Cards */}
      {showSplitCards && (
      <View style={styles.twoColRow}>
        {/* Left Warm Yellow Promo Card */}
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => navigateToCategory(leftPromoSubCat)}
          style={styles.halfCard}
        >
          <LinearGradient
            colors={['#FBBF24', '#F59E0B']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {leftPromoImage ? (
            <Image
              source={{ uri: leftPromoImage }}
              style={styles.halfCardRightImg}
              resizeMode="cover"
            />
          ) : null}
          <LinearGradient
            colors={['#F59E0B', '#F59E0BE8', '#F59E0B20']}
            locations={[0, 0.46, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.halfCardLeftContent}>
            <Text style={styles.yellowCardTitle}>
              {leftPromoTitle}
            </Text>
            <View style={[styles.smallShopBtn, { backgroundColor: baseColor }]}>
              <Text style={styles.smallShopBtnText}>
                {isBangla ? 'কিনুন' : 'SHOP NOW'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Right Fresh Mint-Green Promo Card */}
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => navigateToCategory(rightPromoSubCat)}
          style={styles.halfCard}
        >
          <LinearGradient
            colors={['#86EFAC', '#4ADE80']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {rightPromoImage ? (
            <Image
              source={{ uri: rightPromoImage }}
              style={styles.halfCardLeftImg}
              resizeMode="cover"
            />
          ) : null}
          <LinearGradient
            colors={['#4ADE8020', '#4ADE80E8', '#34D399']}
            locations={[0, 0.54, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.halfCardRightContent}>
            <Text style={styles.greenCardTitleTop}>
              {rightPromoTopTitle}
            </Text>
            <Text style={styles.greenCardTitleBottom}>
              {rightPromoBottomTitle}
            </Text>
            <View style={[styles.smallShopBtn, { backgroundColor: baseColor, marginTop: 6 }]}>
              <Text style={styles.smallShopBtnText}>
                {isBangla ? 'কিনুন' : 'SHOP NOW'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>
      )}

      {/* 3. Horizontal Brand Logos Strip (Real API Brands) */}
      {showPartnerBrands && (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.brandsScroll}
      >
        {displayBrands.map((brand) => (
          <TouchableOpacity
            key={brand.id}
            activeOpacity={0.85}
            onPress={() => handleBrandPress(brand.name)}
            style={[
              styles.brandCard,
              {
                backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                borderColor: isDarkMode ? '#334155' : '#F1F5F9',
              },
            ]}
          >
            <CompanyLogoMark
              brandKey={brand.key}
              name={brand.name}
              accentColor={brand.accentColor}
              isDarkMode={isDarkMode}
            />
          </TouchableOpacity>
        ))}
      </ScrollView>
      )}

      {/* 4. 2x2 Trust & Delivery Feature Badges */}
      {showTrustBadges && (
      <View style={styles.trustGrid}>
        {resolvedTrustBadges.map((item: any) => (
          <View
            key={item.id}
            style={[
              styles.trustCard,
              {
                backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                borderColor: isDarkMode ? '#334155' : '#F1F5F9',
              },
            ]}
          >
            <View
              style={[
                styles.trustIconCircle,
                {
                  borderColor: `${baseColor}55`,
                  backgroundColor: `${baseColor}14`,
                },
              ]}
            >
              <Ionicons
                name={item.iconName}
                size={18}
                color={baseColor}
              />
            </View>
            <Text
              numberOfLines={2}
              style={[
                styles.trustText,
                { color: isDarkMode ? '#E2E8F0' : '#1F2937' },
              ]}
            >
              {isBangla ? item.titleBn : item.titleEn}
            </Text>
          </View>
        ))}
      </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    paddingTop: 4,
    paddingBottom: 28,
  },
  essentialsCard: {
    marginHorizontal: 16,
    height: 156,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#19773A',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  essentialsRightImg: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '62%',
    height: '100%',
  },
  decoCircleOuter: {
    position: 'absolute',
    left: -50,
    bottom: -60,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  decoCircleInner: {
    position: 'absolute',
    left: -15,
    top: -45,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  essentialsContent: {
    paddingHorizontal: 18,
    zIndex: 10,
    alignItems: 'flex-start',
  },
  essentialsTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    lineHeight: 24,
    letterSpacing: 0.2,
    marginBottom: 12,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  redShopBtn: {
    backgroundColor: '#EF1822',
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 2,
    elevation: 2,
  },
  shopBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  twoColRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 18,
  },
  halfCard: {
    flex: 1,
    height: 118,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  halfCardRightImg: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '62%',
    height: '100%',
  },
  halfCardLeftImg: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '60%',
    height: '100%',
  },
  halfCardLeftContent: {
    paddingLeft: 12,
    paddingRight: 6,
    zIndex: 10,
    alignItems: 'flex-start',
  },
  halfCardRightContent: {
    paddingRight: 12,
    paddingLeft: 6,
    zIndex: 10,
    alignItems: 'flex-end',
  },
  yellowCardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    fontStyle: 'italic',
    lineHeight: 20,
    marginBottom: 8,
    textShadowColor: '#B91C1C',
    textShadowOffset: { width: 1, height: 1.5 },
    textShadowRadius: 2,
  },
  greenCardTitleTop: {
    color: '#FACC15',
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 20,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  greenCardTitleBottom: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 20,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  smallShopBtn: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
  },
  smallShopBtnText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  brandsScroll: {
    paddingHorizontal: 16,
    gap: 10,
    paddingBottom: 6,
    marginBottom: 14,
  },
  brandCard: {
    width: 86,
    height: 74,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1.5,
  },
  logoInner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoCaption: {
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 2,
    letterSpacing: 0.2,
  },
  logoCaptionBold: {
    fontSize: 10.5,
    fontWeight: '900',
    marginTop: 2,
    letterSpacing: 0.8,
  },
  fallbackCrest: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackCrestText: {
    fontSize: 11,
    fontWeight: '900',
  },
  trustGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    rowGap: 10,
  },
  trustCard: {
    width: '48.5%',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 58,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1.5,
  },
  trustIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  trustText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
});
