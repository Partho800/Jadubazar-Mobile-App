import React, { useEffect, useState } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AppText as Text } from './AppText';
import { API_BASE_URL, API_SECRET_KEY, resolveImageUrl } from '../../api/config';
import { API_ENDPOINTS } from '../../api/endpoints';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory } from '../../context/CategoryContext';
import { rootNavigate } from '../../navigation/navigationRef';

export interface PopupBannerData {
  id?: string;
  title?: string;
  titleBn?: string;
  subtitle?: string;
  imageUrl?: string;
  targetCategory?: 'ecommerce' | 'grocery' | 'food' | 'pharmacy' | 'services' | string;
  link?: string;
  isActive?: boolean;
}

export const PromoPopupBanner: React.FC = () => {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { isBangla } = useLanguage();
  const { setActiveCategory } = useCategory();

  const [visible, setVisible] = useState<boolean>(false);
  const [bannerData, setBannerData] = useState<PopupBannerData | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchPopupBanner = async () => {
      try {
        if (!API_BASE_URL) {
          // No API base URL configured; show fallback design popup
          if (isMounted) setVisible(true);
          return;
        }

        const headers: Record<string, string> = {
          Accept: 'application/json',
        };
        if (API_SECRET_KEY) {
          headers['x-api-key'] = API_SECRET_KEY;
        }

        const res = await fetch(`${API_BASE_URL}${API_ENDPOINTS.POPUP_BANNER}`, {
          method: 'GET',
          headers,
        });

        if (res.ok) {
          const json = await res.json();
          const raw = json?.data?.popup || json?.popup || json?.data || json;

          if (raw && typeof raw === 'object') {
            if (raw.isActive === false || raw.enabled === false) {
              return;
            }
            const img = resolveImageUrl(
              raw.imageUrl || raw.image || raw.bannerImage || raw.poster
            );
            if (isMounted) {
              setBannerData({
                id: String(raw.id || 'api-popup'),
                title: raw.title,
                titleBn: raw.titleBn,
                subtitle: raw.subtitle,
                imageUrl: img || undefined,
                targetCategory: raw.targetCategory || raw.category,
                link: raw.link || raw.ctaLink,
                isActive: true,
              });
              setVisible(true);
              return;
            }
          }
        }
      } catch (err) {
        // Fallback silently to default promotional popup when endpoint is unavailable
      }

      if (isMounted) {
        setVisible(true);
      }
    };

    const timer = setTimeout(() => {
      fetchPopupBanner();
    }, 450);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, []);

  const handleClose = () => {
    setVisible(false);
  };

  const handleBannerPress = () => {
    setVisible(false);
    const cat = bannerData?.targetCategory;
    if (
      cat === 'ecommerce' ||
      cat === 'grocery' ||
      cat === 'food' ||
      cat === 'pharmacy' ||
      cat === 'services'
    ) {
      setActiveCategory(cat);
      rootNavigate('HomeTab');
      return;
    }

    if (bannerData?.link?.toLowerCase().includes('offer')) {
      rootNavigate('OffersTab');
    }
  };

  if (!visible) return null;

  const cardWidth = Math.min(screenWidth * 0.84, 360);
  const cardHeight = Math.min(screenHeight * 0.65, 520);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.68)',
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 20,
          }}
        >
          <TouchableWithoutFeedback>
            <View style={{ width: cardWidth, position: 'relative' }}>
              {/* Circular Close (X) Button at Top-Right */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleClose}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={{
                  position: 'absolute',
                  top: -16,
                  right: -12,
                  zIndex: 20,
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: '#1E293B',
                  borderWidth: 2,
                  borderColor: '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.35,
                  shadowRadius: 6,
                  elevation: 10,
                }}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>

              {/* Poster Banner Card */}
              <TouchableOpacity
                activeOpacity={0.95}
                onPress={handleBannerPress}
                style={{
                  width: cardWidth,
                  height: cardHeight,
                  borderRadius: 22,
                  overflow: 'hidden',
                  backgroundColor: '#0EA5E9',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 12 },
                  shadowOpacity: 0.4,
                  shadowRadius: 18,
                  elevation: 14,
                }}
              >
                {bannerData?.imageUrl ? (
                  <Image
                    source={{ uri: bannerData.imageUrl }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                  />
                ) : (
                  <LinearGradient
                    colors={['#38BDF8', '#0284C7', '#0369A1']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      flex: 1,
                      padding: 20,
                      justifyContent: 'space-between',
                    }}
                  >
                    {/* Top Campaign Header */}
                    <View className="items-center mt-3">
                      <View className="bg-amber-400 px-3.5 py-1 rounded-full mb-3 shadow-sm">
                        <Text className="text-slate-900 text-[11px] font-black tracking-wider uppercase">
                          {isBangla ? 'স্পেশাল ক্যাম্পেইন' : 'SPECIAL CAMPAIGN'}
                        </Text>
                      </View>
                      <Text
                        className="text-white text-2xl sm:text-3xl font-black text-center leading-8"
                        style={{
                          textShadowColor: 'rgba(0,0,0,0.25)',
                          textShadowOffset: { width: 0, height: 2 },
                          textShadowRadius: 6,
                        }}
                      >
                        {isBangla
                          ? bannerData?.titleBn || 'সুপার সেভার\nমাসিক বাজার'
                          : bannerData?.title || 'Super Saver\nMonthly Deals'}
                      </Text>
                      <Text className="text-sky-100 text-xs sm:text-sm font-bold text-center mt-2">
                        {bannerData?.subtitle ||
                          (isBangla
                            ? 'প্রতিদিনের প্রয়োজনীয় পণ্যে বিশাল ছাড়!'
                            : 'Mega discounts on your daily essentials!')}
                      </Text>
                    </View>

                    {/* Center Visual Icon Showcase */}
                    <View className="items-center justify-center my-2">
                      <View
                        style={{
                          width: 128,
                          height: 128,
                          borderRadius: 64,
                          backgroundColor: 'rgba(255,255,255,0.18)',
                          borderWidth: 2,
                          borderColor: 'rgba(255,255,255,0.35)',
                        }}
                        className="items-center justify-center"
                      >
                        <Ionicons name="cart" size={64} color="#FFFFFF" />
                      </View>
                    </View>

                    {/* Bottom Promo Coupons Strip (matching reference layout) */}
                    <View className="flex-row gap-2.5">
                      <View
                        style={{
                          flex: 1,
                          backgroundColor: '#16A34A',
                          borderRadius: 14,
                          padding: 10,
                          borderWidth: 1.5,
                          borderColor: '#86EFAC',
                        }}
                      >
                        <Text className="text-white text-xl font-black">8%</Text>
                        <Text className="text-green-100 text-[10px] font-bold">
                          {isBangla ? 'কোড: JADU8' : 'CODE: JADU8'}
                        </Text>
                        <View className="bg-amber-400 px-1.5 py-0.5 rounded mt-1.5">
                          <Text className="text-slate-900 text-[9px] font-black text-center">
                            Max ৳200
                          </Text>
                        </View>
                      </View>

                      <View
                        style={{
                          flex: 1,
                          backgroundColor: '#16A34A',
                          borderRadius: 14,
                          padding: 10,
                          borderWidth: 1.5,
                          borderColor: '#86EFAC',
                        }}
                      >
                        <Text className="text-white text-xl font-black">20%</Text>
                        <Text className="text-green-100 text-[10px] font-bold">
                          {isBangla ? 'কোড: JADUFIRST' : 'CODE: JADUFIRST'}
                        </Text>
                        <View className="bg-amber-400 px-1.5 py-0.5 rounded mt-1.5">
                          <Text className="text-slate-900 text-[9px] font-black text-center">
                            Max ৳250
                          </Text>
                        </View>
                      </View>
                    </View>
                  </LinearGradient>
                )}
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
