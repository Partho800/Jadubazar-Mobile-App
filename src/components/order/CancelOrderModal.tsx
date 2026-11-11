import React, { useState } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { useCancelOrderMutation } from '../../api/rtk/orderApi';

interface CancelOrderModalProps {
  visible: boolean;
  order: any;
  onClose: () => void;
  onSuccess?: (result: any) => void;
}

export const CANCEL_REASONS = [
  {
    id: 'changed_mind',
    reasonEn: 'Changed my mind',
    reasonBn: 'আমার মত পরিবর্তন করেছি',
  },
  {
    id: 'wrong_items',
    reasonEn: 'Ordered wrong item or quantity',
    reasonBn: 'ভুল পণ্য বা পরিমাণ অর্ডার করেছি',
  },
  {
    id: 'delivery_delay',
    reasonEn: 'Delivery time is too long',
    reasonBn: 'ডেলিভারিতে বেশি সময় লাগছে',
  },
  {
    id: 'change_address',
    reasonEn: 'Need to change delivery address',
    reasonBn: 'ডেলিভারির ঠিকানা পরিবর্তন করতে হবে',
  },
  {
    id: 'better_price',
    reasonEn: 'Found a better price elsewhere',
    reasonBn: 'অন্য কোথাও কম দামে পেয়েছি',
  },
  {
    id: 'other',
    reasonEn: 'Other reason',
    reasonBn: 'অন্যান্য কারণ',
  },
];

export const CancelOrderModal: React.FC<CancelOrderModalProps> = ({
  visible,
  order,
  onClose,
  onSuccess,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();

  const [selectedReasonId, setSelectedReasonId] = useState<string>(CANCEL_REASONS[0].id);
  const [note, setNote] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [cancelOrderMutation, { isLoading }] = useCancelOrderMutation();

  const orderNumber =
    order?.orderNumber ||
    order?.saleNumber ||
    order?.orderId ||
    String(order?.id || '').slice(-6).toUpperCase() ||
    '';

  const rawId = order?.id || order?._id || '';
  const saleNum = order?.saleNumber || order?.orderNumber || '';
  const orderId = rawId || saleNum;

  const handleConfirmCancelRequest = async () => {
    if (!orderId) {
      setErrorMessage(isBangla ? 'অর্ডার শনাক্ত করা যায়নি।' : 'Order ID could not be identified.');
      return;
    }

    const selectedObj = CANCEL_REASONS.find((r) => r.id === selectedReasonId);
    const reasonText = isBangla
      ? (selectedObj?.reasonBn || selectedObj?.reasonEn || 'Changed my mind')
      : (selectedObj?.reasonEn || 'Changed my mind');

    setErrorMessage(null);

    try {
      const res: any = await cancelOrderMutation({
        orderId: String(rawId || saleNum),
        saleNumber: saleNum ? String(saleNum) : undefined,
        reason: reasonText,
        note: note.trim() || undefined,
      }).unwrap();

      if (res?.success === false) {
        setErrorMessage(
          res?.message ||
            (isBangla
              ? 'অর্ডার বাতিল করা সম্ভব হয়নি।'
              : 'Unable to cancel this order.')
        );
        return;
      }

      // If order got confirmed on server right before tapping cancel
      if (
        res?.action === 'CANCELLATION_REQUESTED' ||
        res?.status === 'PENDING_APPROVAL'
      ) {
        Alert.alert(
          isBangla ? 'অর্ডার কনফার্ম হয়েছে' : 'Order Already Confirmed',
          isBangla
            ? 'অর্ডারটি ইতিমধ্যে কনফার্ম হয়ে গেছে। অ্যাডমিন এখন এটি পর্যালোচনা করবেন।'
            : 'This order is already confirmed. Admin will review it.',
          [
            {
              text: isBangla ? 'ঠিক আছে' : 'OK',
              onPress: () => {
                onClose();
                if (onSuccess) {
                  onSuccess({
                    orderId,
                    cancellationStatus: res?.status || 'CONFIRMED',
                    status: res?.order?.status || 'CONFIRMED',
                    action: res?.action,
                  });
                }
              },
            },
          ]
        );
        return;
      }

      const successMsg = isBangla
        ? 'অর্ডারটি সফলভাবে বাতিল করা হয়েছে।'
        : 'Order cancelled successfully.';

      Alert.alert(
        isBangla ? 'বাতিল সফল হয়েছে' : 'Cancellation Successful',
        successMsg,
        [
          {
            text: isBangla ? 'ঠিক আছে' : 'OK',
            onPress: () => {
              onClose();
              if (onSuccess) {
                onSuccess({
                  orderId,
                  cancellationStatus: 'CANCELLED',
                  status: res?.order?.status || 'CANCELLED',
                  action: res?.action || 'DIRECT_CANCEL',
                });
              }
            },
          },
        ]
      );
    } catch (err: any) {
      console.warn('[CancelOrderModal] cancelOrder error:', err);
      const apiErrorMsg =
        err?.data?.message ||
        err?.data?.error ||
        err?.message ||
        (isBangla
          ? 'অর্ডার বাতিল করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Failed to cancel order. Please try again.');
      setErrorMessage(apiErrorMsg);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 justify-end sm:justify-center p-0 sm:p-4">
        <View
          className={`w-full max-h-[90vh] rounded-t-[32px] sm:rounded-3xl p-5 ${
            isDarkMode ? 'bg-slate-900 border border-slate-800' : 'bg-white'
          }`}
        >
          {/* Header */}
          <View className="flex-row items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
            <View className="flex-row items-center gap-2.5">
              <View className="w-10 h-10 rounded-2xl bg-rose-500/15 items-center justify-center">
                <Ionicons name="close-circle-outline" size={24} color="#EF4444" />
              </View>
              <View>
                <Text className={`text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {isBangla ? 'অর্ডার বাতিল' : 'Cancel Order'}
                </Text>
                {orderNumber ? (
                  <Text className="text-xs font-mono font-bold text-rose-500">
                    #{orderNumber}
                  </Text>
                ) : null}
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              disabled={isLoading}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center"
            >
              <Ionicons name="close" size={18} color={isDarkMode ? '#CBD5E1' : '#64748B'} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} className="mt-3 max-h-[60vh]">
            {/* Reason Selection Title */}
            <Text
              className={`text-xs font-bold uppercase tracking-wider mb-2.5 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {isBangla ? 'বাতিলের কারণ নির্বাচন করুন *' : 'Select Cancellation Reason *'}
            </Text>

            {/* List of reasons */}
            <View className="gap-2">
              {CANCEL_REASONS.map((r) => {
                const isSelected = selectedReasonId === r.id;
                return (
                  <TouchableOpacity
                    key={r.id}
                    activeOpacity={0.8}
                    onPress={() => setSelectedReasonId(r.id)}
                    className={`flex-row items-center p-3 rounded-2xl border transition-colors ${
                      isSelected
                        ? isDarkMode
                          ? 'bg-rose-950/40 border-rose-500'
                          : 'bg-rose-50 border-rose-500'
                        : isDarkMode
                        ? 'bg-slate-800/60 border-slate-700/60'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <View
                      className={`w-5 h-5 rounded-full border items-center justify-center mr-3 ${
                        isSelected
                          ? 'border-rose-500 bg-rose-500'
                          : isDarkMode
                          ? 'border-slate-500'
                          : 'border-slate-400'
                      }`}
                    >
                      {isSelected && <View className="w-2 h-2 rounded-full bg-white" />}
                    </View>
                    <Text
                      className={`text-xs sm:text-sm font-semibold flex-1 ${
                        isSelected
                          ? isDarkMode
                            ? 'text-rose-300 font-bold'
                            : 'text-rose-700 font-bold'
                          : isDarkMode
                          ? 'text-slate-200'
                          : 'text-slate-700'
                      }`}
                    >
                      {isBangla ? r.reasonBn : r.reasonEn}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Optional Note / Comment Input */}
            <View className="mt-4">
              <Text
                className={`text-xs font-bold uppercase tracking-wider mb-2 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isBangla ? 'অতিরিক্ত মন্তব্য (অপশনাল)' : 'Additional Note (Optional)'}
              </Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={
                  isBangla
                    ? 'কোনো নির্দিষ্ট কারণ বা বিস্তারিত থাকলে লিখুন...'
                    : 'Any specific feedback or instructions...'
                }
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                multiline
                numberOfLines={3}
                style={{ textAlignVertical: 'top' }}
                className={`w-full p-3.5 rounded-2xl border text-xs sm:text-sm min-h-[75px] ${
                  isDarkMode
                    ? 'bg-slate-800/80 border-slate-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
            </View>

            {/* Error Message if any */}
            {errorMessage ? (
              <View className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 flex-row items-center gap-2">
                <Ionicons name="information-circle" size={16} color="#EF4444" />
                <Text className="text-xs text-rose-500 flex-1">{errorMessage}</Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Action Buttons */}
          <View className="flex-row items-center gap-3 mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
            <TouchableOpacity
              onPress={onClose}
              disabled={isLoading}
              className={`flex-1 py-3.5 rounded-2xl items-center justify-center border ${
                isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
              }`}
            >
              <Text className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                {isBangla ? 'ফিরে যান' : 'Go Back'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleConfirmCancelRequest}
              disabled={isLoading}
              className="flex-1 py-3.5 rounded-2xl bg-rose-600 active:bg-rose-700 flex-row items-center justify-center gap-2 shadow-md"
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
                  <Text className="text-xs font-black text-white uppercase tracking-wider">
                    {isBangla ? 'অর্ডার বাতিল করুন' : 'Confirm Cancel'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};
