import React from 'react';
import { View, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { PrescriptionBannerData } from '../../api/services/pharmacy.service';

interface PharmacyPrescriptionBannerProps {
  presBanner?: PrescriptionBannerData;
  onUploadPress: () => void;
}

export const PharmacyPrescriptionBanner: React.FC<PharmacyPrescriptionBannerProps> = ({
  presBanner,
  onUploadPress,
}) => {
  const { isBangla } = useLanguage();
  const { width } = useWindowDimensions();

  const title = isBangla
    ? (presBanner?.titleBn || 'প্রেসক্রিপশন আপলোড করুন\nও ঘরে বসেই ওষুধ পান')
    : (presBanner?.title || 'Upload Prescription\n& Get Medicines Delivered');

  const subtitle = isBangla
    ? (presBanner?.subtitleBn || 'আপনার প্রেসক্রিপশনের ছবি আপলোড করুন, আমাদের রেজিস্টার্ড ফার্মাসিস্ট বাকি সব ব্যবস্থা করবে।')
    : (presBanner?.subtitle || 'Upload your prescription and our pharmacist will take care of the rest.');

  const buttonText = isBangla
    ? (presBanner?.buttonLabelBn || 'এখনই আপলোড করুন')
    : (presBanner?.buttonLabel || 'Upload Now');

  return (
    <View className="my-6 px-4 w-full max-w-[1100px] self-center">
      <View
        style={{ backgroundColor: '#3A827B' }}
        className="rounded-[28px] sm:rounded-[34px] px-6 py-7 sm:px-10 sm:py-9 md:px-12 md:py-11 relative overflow-hidden shadow-xl shadow-teal-950/25"
      >
        {/* Background Decorative Element 1: Translucent Prescription Sheet (Left/Middle) */}
        <View
          style={{
            position: 'absolute',
            left: width >= 640 ? 40 : 20,
            top: width >= 640 ? 60 : 70,
            width: 90,
            height: 115,
            borderRadius: 18,
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            borderWidth: 1.5,
            borderColor: 'rgba(255, 255, 255, 0.16)',
            transform: [{ rotate: '-12deg' }],
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <Ionicons name="document-text-outline" size={38} color="rgba(255, 255, 255, 0.22)" />
        </View>

        {/* Background Decorative Element 2: Bright Teal Square with Plus Icon (Center/Right) */}
        <View
          style={{
            position: 'absolute',
            right: width >= 640 ? 140 : 80,
            top: width >= 640 ? 35 : 45,
            width: width >= 640 ? 120 : 105,
            height: width >= 640 ? 120 : 105,
            borderRadius: 26,
            backgroundColor: '#1E9E8E',
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 8,
            pointerEvents: 'none',
          }}
        >
          <Ionicons name="add" size={54} color="rgba(255, 255, 255, 0.88)" />
        </View>

        {/* Background Decorative Element 3: Translucent Card with Pill (Far Right) */}
        <View
          style={{
            position: 'absolute',
            right: width >= 640 ? 25 : 15,
            top: width >= 640 ? 55 : 62,
            width: width >= 640 ? 95 : 82,
            height: width >= 640 ? 110 : 96,
            borderRadius: 20,
            backgroundColor: 'rgba(255, 255, 255, 0.08)',
            borderWidth: 1.5,
            borderColor: 'rgba(255, 255, 255, 0.14)',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <View
            style={{
              width: 44,
              height: 22,
              borderRadius: 11,
              backgroundColor: 'rgba(255, 255, 255, 0.18)',
            }}
          />
        </View>

        {/* Foreground Content */}
        <View className="relative z-10 max-w-[540px]">
          {/* Main Headline */}
          <Text
            className="text-white font-black text-2xl sm:text-3xl md:text-4xl tracking-tight leading-tight mb-2.5"
            style={{
              textShadowColor: 'rgba(0, 0, 0, 0.15)',
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 3,
            }}
          >
            {title}
          </Text>

          {/* Subtitle Description */}
          <Text className="text-white/90 text-xs sm:text-sm md:text-base font-medium leading-relaxed mb-6">
            {subtitle}
          </Text>

          {/* Upload Button */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={onUploadPress}
            className="bg-white self-start px-6 sm:px-7 py-3 sm:py-3.5 rounded-full flex-row items-center gap-2 shadow-lg shadow-black/20 active:scale-95"
          >
            <Text className="text-[#0F172A] text-sm sm:text-base font-black tracking-wide">
              {buttonText}
            </Text>
            {/* Standard Upload Glyph with Tray & Up Arrow */}
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 9l5-5 5 5M12 4v12"
                stroke="#0F172A"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default PharmacyPrescriptionBanner;
