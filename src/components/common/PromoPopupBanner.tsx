import React, { useEffect, useState } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Image,
  Linking,
  useWindowDimensions,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../../api/client';
import { API_BASE_URL, resolveImageUrl } from '../../api/config';
import { API_ENDPOINTS } from '../../api/endpoints';
import { useCategory } from '../../context/CategoryContext';
import { rootNavigate } from '../../navigation/navigationRef';

export interface PopupBannerData {
  image: string;
  offerLink?: string;
}

interface PopupApiResponse {
  success?: boolean;
  active?: boolean;
  popup?: {
    image?: string;
    offerLink?: string;
  } | null;
}

export const PromoPopupBanner: React.FC = () => {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { setActiveCategory } = useCategory();

  const [visible, setVisible] = useState<boolean>(false);
  const [bannerData, setBannerData] = useState<PopupBannerData | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchPopupBanner = async () => {
      try {
        if (!API_BASE_URL) return;

        const json = await apiRequest<PopupApiResponse>(API_ENDPOINTS.POPUP_BANNER, {
          method: 'GET',
        });

        if (
          json?.success === true &&
          json?.active === true &&
          typeof json?.popup?.image === 'string' &&
          json.popup.image.trim().length > 0
        ) {
          const img = resolveImageUrl(json.popup.image) || json.popup.image.trim();
          if (isMounted && img) {
            setBannerData({
              image: img,
              offerLink: json.popup.offerLink,
            });
            setVisible(true);
          }
        }
      } catch {
        // Skip popup silently if endpoint fails or is disabled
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
    const link = bannerData?.offerLink?.trim();

    if (!link) {
      rootNavigate('OffersTab');
      return;
    }

    if (link.startsWith('http://') || link.startsWith('https://')) {
      Linking.openURL(link).catch(() => {});
      return;
    }

    const lower = link.toLowerCase();
    if (lower.includes('grocery')) {
      setActiveCategory('grocery');
      rootNavigate('HomeTab');
      return;
    }
    if (lower.includes('food')) {
      setActiveCategory('food');
      rootNavigate('HomeTab');
      return;
    }
    if (lower.includes('pharmacy')) {
      setActiveCategory('pharmacy');
      rootNavigate('HomeTab');
      return;
    }
    if (lower.includes('services')) {
      setActiveCategory('services');
      rootNavigate('HomeTab');
      return;
    }
    if (lower.includes('e-commerce') || lower.includes('mode=ecommerce')) {
      setActiveCategory('ecommerce');
      rootNavigate('HomeTab');
      return;
    }

    rootNavigate('OffersTab');
  };

  if (!visible || !bannerData?.image) return null;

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
                <Image
                  source={{ uri: bannerData.image }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
