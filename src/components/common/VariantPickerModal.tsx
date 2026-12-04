import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  ScrollView,
  DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from './AppText';
import { ProductVariantOption, extractProductVariants } from '../../utils/productVariants';
import { formatAmount } from '../../utils/formatPrice';

export interface VariantPickerPayload {
  product: any;
  title: string;
  basePrice: number;
  imageUrl?: string;
  accentColor?: string;
  variants?: ProductVariantOption[];
  onConfirm: (selectedVariant: ProductVariantOption) => void;
}

const EVENT_NAME = 'OPEN_GLOBAL_VARIANT_PICKER';

export function openVariantPicker(payload: VariantPickerPayload) {
  DeviceEventEmitter.emit(EVENT_NAME, payload);
}

export const VariantPickerModal: React.FC = () => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const [payload, setPayload] = useState<VariantPickerPayload | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener(EVENT_NAME, (data: VariantPickerPayload) => {
      setSelectedIndex(0);
      setPayload(data);
    });
    return () => sub.remove();
  }, []);

  if (!payload) return null;

  const variants =
    payload.variants && payload.variants.length > 0
      ? payload.variants
      : extractProductVariants(payload.product);

  if (variants.length === 0) return null;

  const activeVariant = variants[selectedIndex] || variants[0];
  const accentColor = payload.accentColor || '#2563EB';
  const displayPrice = activeVariant?.price ?? payload.basePrice;

  const handleConfirm = () => {
    const chosen = activeVariant;
    const cb = payload.onConfirm;
    setPayload(null);
    cb(chosen);
  };

  return (
    <Modal
      visible={!!payload}
      transparent
      animationType="fade"
      onRequestClose={() => setPayload(null)}
    >
      <TouchableWithoutFeedback onPress={() => setPayload(null)}>
        <View className="flex-1 bg-black/55 justify-end">
          <TouchableWithoutFeedback>
            <View
              className={`rounded-t-3xl p-5 pb-7 ${
                isDarkMode ? 'bg-slate-900' : 'bg-white'
              }`}
            >
              {/* Header: Product Thumbnail + Title + Close */}
              <View className="flex-row items-center gap-3 pb-3.5 border-b border-slate-200/70 dark:border-slate-800">
                <View
                  className={`w-14 h-14 rounded-xl overflow-hidden items-center justify-center ${
                    isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                  }`}
                >
                  {Boolean(payload.imageUrl) ? (
                    <Image
                      source={{ uri: payload.imageUrl }}
                      style={{ width: '100%', height: '100%' }}
                      resizeMode="cover"
                    />
                  ) : (
                    <Ionicons name="cube-outline" size={24} color="#94A3B8" />
                  )}
                </View>

                <View className="flex-1 min-w-0">
                  <Text
                    numberOfLines={2}
                    className={`text-sm font-black ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {payload.title}
                  </Text>
                  <Text style={{ color: accentColor }} className="text-base font-black mt-0.5">
                    ৳{formatAmount(displayPrice)}
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setPayload(null)}
                  className={`w-8 h-8 rounded-full items-center justify-center ${
                    isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                  }`}
                >
                  <Ionicons name="close" size={18} color={isDarkMode ? '#CBD5E1' : '#475569'} />
                </TouchableOpacity>
              </View>

              {/* Variant Options */}
              <Text
                className={`text-xs font-extrabold uppercase tracking-wider mt-4 mb-2.5 ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {isBangla ? 'ভ্যারিয়েন্ট নির্বাচন করুন' : 'Select Variant / Option'}
              </Text>

              <ScrollView
                style={{ maxHeight: 200 }}
                showsVerticalScrollIndicator={false}
              >
                <View className="flex-row flex-wrap gap-2">
                  {variants.map((v, idx) => {
                    const isSelected = idx === selectedIndex;
                    return (
                      <TouchableOpacity
                        key={v.id || idx}
                        activeOpacity={0.8}
                        onPress={() => setSelectedIndex(idx)}
                        style={{
                          backgroundColor: isSelected
                            ? `${accentColor}18`
                            : isDarkMode
                            ? '#1E293B'
                            : '#F8FAFC',
                          borderColor: isSelected
                            ? accentColor
                            : isDarkMode
                            ? '#334155'
                            : '#E2E8F0',
                          borderWidth: 1.5,
                        }}
                        className="px-3.5 py-2 rounded-xl flex-row items-center gap-1.5"
                      >
                        <Text
                          style={{
                            color: isSelected
                              ? accentColor
                              : isDarkMode
                              ? '#E2E8F0'
                              : '#1E293B',
                          }}
                          className="text-xs font-extrabold"
                        >
                          {v.label}
                        </Text>
                        {v.price ? (
                          <Text
                            style={{
                              color: isSelected
                                ? accentColor
                                : isDarkMode
                                ? '#94A3B8'
                                : '#64748B',
                            }}
                            className="text-[11px] font-bold"
                          >
                            • ৳{formatAmount(v.price)}
                          </Text>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Confirm & Add Button */}
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleConfirm}
                style={{ backgroundColor: accentColor }}
                className="w-full py-3 rounded-xl items-center justify-center flex-row gap-2 mt-5"
              >
                <Ionicons name="cart-outline" size={17} color="#FFFFFF" />
                <Text className="text-white text-sm font-black">
                  {isBangla
                    ? `কার্টে যোগ করুন • ৳${formatAmount(displayPrice)}`
                    : `Add to Cart • ৳${formatAmount(displayPrice)}`}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};
