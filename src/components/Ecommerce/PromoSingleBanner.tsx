import React from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import { resolveImageUrl } from '../../api/config';
import { rootNavigate } from '../../navigation/navigationRef';

interface PromoSingleBannerProps {
  banner?: any;
  imageUri?: string;
  localAsset?: any;
  aspectRatio?: number;
  height?: number;
  onPress?: () => void;
}

const DEFAULT_BANNER_ASSET = require('../../../assets/banners/promo_banner.png');

export const PromoSingleBanner: React.FC<PromoSingleBannerProps> = ({
  banner,
  imageUri,
  localAsset,
  aspectRatio,
  height = 145,
  onPress,
}) => {
  const { width } = useWindowDimensions();

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }
    try {
      rootNavigate('OffersTab');
    } catch (e) {}
  };

  const rawImage =
    imageUri ||
    (typeof banner === 'string' ? banner : null) ||
    banner?.imageUrl ||
    banner?.image ||
    banner?.bgImage ||
    banner?.bannerUrl ||
    banner?.url ||
    banner?.photo ||
    banner?.thumbnail;

  const resolved = rawImage ? resolveImageUrl(rawImage) : null;
  // If API provides a banner image, show the API banner. Otherwise fallback to localAsset or default.
  const imageSource = resolved ? { uri: resolved } : (localAsset || DEFAULT_BANNER_ASSET);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={handlePress}
        style={styles.touchable}
      >
        <Image
          source={imageSource}
          style={[
            styles.bannerImage,
            aspectRatio && !height ? { aspectRatio } : { height: height || 145 },
          ]}
          resizeMode="cover"
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: 16,
    marginTop: 4,
    marginBottom: 20,
  },
  touchable: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  bannerImage: {
    width: '100%',
    height: 145,
    borderRadius: 14,
  },
});
