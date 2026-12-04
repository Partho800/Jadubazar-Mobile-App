import React from 'react';
import { View, TouchableOpacity, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText as Text } from './AppText';
import { useLanguage } from '../../context/LanguageContext';

interface CardCartStepperProps {
  quantity: number;
  accentColor: string;
  onAdd: (e: any) => void;
  onDecrement: (e: any) => void;
  style?: StyleProp<ViewStyle>;
  isDarkMode?: boolean;
  outOfStock?: boolean;
  isBangla?: boolean;
}

export const CardCartStepper: React.FC<CardCartStepperProps> = ({
  quantity,
  accentColor,
  onAdd,
  onDecrement,
  style,
  outOfStock = false,
  isBangla: isBanglaProp,
}) => {
  const { isBangla: ctxBangla } = useLanguage();
  const isBangla = isBanglaProp ?? ctxBangla;
  if (outOfStock) {
    return (
      <View
        style={[
          {
            backgroundColor: '#FEE2E2',
            borderColor: '#FCA5A5',
            borderWidth: 1,
            paddingHorizontal: 7,
            paddingVertical: 3,
            borderRadius: 10,
          },
          style,
        ]}
      >
        <Text
          style={{
            color: '#B91C1C',
            fontSize: 9,
            fontWeight: '900',
          }}
        >
          {isBangla ? 'স্টক শেষ' : 'Out of Stock'}
        </Text>
      </View>
    );
  }
  if (quantity > 0) {
    return (
      <View
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: accentColor,
            borderRadius: 999,
            height: 28,
            paddingHorizontal: 4,
            gap: 4,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.16,
            shadowRadius: 3,
            elevation: 3,
          },
          style,
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={(e) => {
            e?.stopPropagation?.();
            onDecrement(e);
          }}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 4 }}
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="remove" size={14} color="#FFFFFF" />
        </TouchableOpacity>

        <Text
          style={{
            color: '#FFFFFF',
            fontSize: 11.5,
            fontWeight: '900',
            minWidth: 16,
            textAlign: 'center',
          }}
        >
          {quantity}
        </Text>

        <TouchableOpacity
          activeOpacity={0.75}
          onPress={(e) => {
            e?.stopPropagation?.();
            onAdd(e);
          }}
          hitSlop={{ top: 6, bottom: 6, left: 4, right: 6 }}
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="add" size={14} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={(e) => {
        e?.stopPropagation?.();
        onAdd(e);
      }}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
      style={[
        {
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#E5E7EB',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.12,
          shadowRadius: 3,
          elevation: 3,
        },
        style,
      ]}
    >
      <Ionicons name="add" size={18} color={accentColor} />
    </TouchableOpacity>
  );
};
