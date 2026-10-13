import React from 'react';
import { View, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { resolveImageUrl } from '../../api/config';

const bestDealsBanner = require('../../assets/images/best-deals-banner.webp');

interface GroceryBestDealsBannerProps {
  onPress?: () => void;
  banner?: any;
}

export const GroceryBestDealsBanner: React.FC<GroceryBestDealsBannerProps> = ({
  onPress,
  banner,
}) => {
  const resolvedUri = banner?.image ? resolveImageUrl(banner.image) : null;
  const imageSource = resolvedUri ? { uri: resolvedUri } : bestDealsBanner;

  return (
    <View className="mx-2 sm:mx-4 my-5">
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        style={styles.bannerContainer}
        className="w-full overflow-hidden shadow-xs"
      >
        <Image
          source={imageSource}
          style={styles.bannerImage}
          resizeMode="cover"
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    borderRadius: 15,
    overflow: 'hidden',
    width: '100%',
  },
  bannerImage: {
    width: '100%',
    height: 165,
    borderRadius: 15,
  },
});

export default GroceryBestDealsBanner;
