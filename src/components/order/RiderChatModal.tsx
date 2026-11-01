import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Modal,
  Linking,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory } from '../../context/CategoryContext';
import { requestCallPermission } from '../../utils/permissionHelper';
import { AppText as Text } from '../common/AppText';
import { DefaultUserAvatar } from '../common/DefaultUserAvatar';
import { useSendRiderMessageMutation, useGetRiderChatQuery } from '../../api/rtk/orderApi';
import { realtimeWs } from '../../api/websocketClient';

export interface ChatMessage {
  id: string;
  sender: 'rider' | 'user';
  text: string;
  time: string;
}

interface RiderChatModalProps {
  visible: boolean;
  onClose: () => void;
  orderId?: string;
  riderName?: string;
  riderPhone?: string;
  riderImage?: string;
}

export const RiderChatModal: React.FC<RiderChatModalProps> = ({
  visible,
  onClose,
  orderId = '',
  riderName = '',
  riderPhone = '',
  riderImage,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { activeCategoryColor } = useCategory();

  // Fetch real chat history from live API with 3s polling
  const {
    data: chatData,
    refetch,
    isLoading: isChatLoading,
  } = useGetRiderChatQuery(orderId, {
    skip: !visible || !orderId,
    pollingInterval: 3000,
  });

  const [sendRiderMessageMutation, { isLoading: isSending }] = useSendRiderMessageMutation();
  const [inputText, setInputText] = useState('');
  const scrollViewRef = useRef<any>(null);

  // Subscribe to real-time WebSocket channel for this order's chat
  useEffect(() => {
    if (!visible || !orderId) return;
    const unsubscribe = realtimeWs.subscribe(`order_chat_${orderId}`, () => {
      refetch();
    });
    return () => {
      unsubscribe();
    };
  }, [visible, orderId]);

  // Derive dynamic rider details from API response
  const activeRiderName =
    chatData?.rider?.name ||
    riderName ||
    (isBangla ? 'ডেলিভারি রাইডার' : 'Delivery Rider');
  const activeRiderPhone = chatData?.rider?.phone || riderPhone;
  const activeRiderImage = chatData?.rider?.avatar || riderImage;

  // Extract clean messages array strictly from API response (filtering out internal telemetry)
  const apiMessages: ChatMessage[] = (chatData?.messages || [])
    .filter((m: any) => !(m.text || m.message || '').startsWith('OTP_SYNC:'))
    .map((m: any) => {
    const isRiderMsg =
      m.sender === 'rider' ||
      m.sender_role === 'rider' ||
      m.senderRole === 'rider' ||
      m.role === 'rider' ||
      m.isRider === true ||
      (m.senderId && String(m.senderId).startsWith('rider'));

    return {
      id: m.id || String(Math.random()),
      sender: (isRiderMsg ? 'rider' : 'user') as 'rider' | 'user',
      text: m.text || m.message || '',
      time:
        m.time ||
        (m.timestamp
          ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : ''),
    };
  });

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || !orderId) return;

    if (!textToSend) setInputText('');

    try {
      await sendRiderMessageMutation({ orderId, message: text }).unwrap();
      refetch();
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 150);
    } catch (err) {
      console.log('[RiderChatModal] Message send error:', err);
    }
  };

  const handleCallRider = async () => {
    if (!activeRiderPhone) return;
    const hasPermission = await requestCallPermission(isBangla);
    if (hasPermission) {
      Linking.openURL(`tel:${activeRiderPhone}`).catch((err: any) => console.log('Call error', err));
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View className="flex-1 bg-slate-900/25 justify-end">
        <TouchableWithoutFeedback onPress={onClose}>
          <View className="flex-1" />
        </TouchableWithoutFeedback>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className={`w-full h-[88%] max-h-[760px] rounded-t-[32px] overflow-hidden border-t shadow-lg ${
            isDarkMode
              ? 'bg-[#0F172A] border-slate-800 shadow-black/40'
              : 'bg-white border-slate-100 shadow-slate-900/10'
          }`}
        >
          {/* Top Sheet Drag Pill */}
          <View className="py-2.5 items-center justify-center">
            <View
              className={`w-11 rounded-full ${isDarkMode ? 'bg-slate-700/70' : 'bg-slate-200'}`}
              style={{ height: 5 }}
            />
          </View>

          {/* TOP RIDER HEADER BAR */}
          <View
            className={`px-4 pb-3 pt-1 border-b flex-row items-center justify-between ${
              isDarkMode ? 'bg-[#0F172A] border-slate-800/80' : 'bg-white border-slate-100'
            }`}
          >
            <View className="flex-row items-center flex-1 mr-2">
              {/* Rider Avatar with Green Online Indicator */}
              <View className="relative mr-3">
                <DefaultUserAvatar
                  uri={activeRiderImage}
                  size={44}
                  isDarkMode={isDarkMode}
                  borderColor="#10B981"
                />
                <View className="w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 absolute bottom-0 right-0" />
              </View>

              {/* Rider Info */}
              <View className="flex-1">
                <View className="flex-row items-center gap-2">
                  <Text
                    className={`text-base font-black ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    {activeRiderName}
                  </Text>
                  {/* Rating Badge */}
                  <View className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex-row items-center gap-0.5">
                    <Text className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                      ★ 4.9
                    </Text>
                  </View>
                </View>

                <Text
                  numberOfLines={1}
                  className={`text-xs font-semibold mt-0.5 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {activeRiderName.includes('Support') || activeRiderName.includes('সাপোর্ট')
                    ? isBangla
                      ? `অর্ডার হেল্প ডেস্ক • #${orderId}`
                      : `Order Help Desk • #${orderId}`
                    : `Honda Shine • ${isBangla ? 'অন দ্য ওয়ে' : 'On the way'}`}
                </Text>
              </View>
            </View>

            {/* Header Right Actions: Call + Close */}
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleCallRider}
                className="w-9 h-9 rounded-full bg-emerald-500 items-center justify-center shadow-sm"
              >
                <Ionicons name="call" size={16} color="#FFFFFF" />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={onClose}
                className={`w-8 h-8 rounded-full items-center justify-center ${
                  isDarkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200/80'
                }`}
              >
                <Ionicons name="close" size={18} color={isDarkMode ? '#CBD5E1' : '#64748B'} />
              </TouchableOpacity>
            </View>
          </View>

          {/* SUB-HEADER: Order ID & Live Connected Status */}
          <View
            className={`px-4 py-2 border-b flex-row items-center justify-between ${
              isDarkMode ? 'bg-slate-900/40 border-slate-800/60' : 'bg-slate-50/60 border-slate-100'
            }`}
          >
            <Text
              className={`text-xs font-bold ${
                isDarkMode ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              Order ID: <Text className="font-black">{orderId}</Text>
            </Text>

            <View className="flex-row items-center gap-1.5">
              <View className="w-2 h-2 rounded-full bg-emerald-500" />
              <Text className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                Live Connected (API & Socket)
              </Text>
            </View>
          </View>

          {/* MESSAGES LIST AREA */}
          <ScrollView
            ref={scrollViewRef}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12, flexGrow: 1 }}
            className="flex-1"
          >
            {isChatLoading && apiMessages.length === 0 ? (
              <View className="flex-1 items-center justify-center py-12">
                <ActivityIndicator size="small" color="#F59E0B" />
                <Text className="text-xs font-bold text-slate-400 mt-2">
                  {isBangla ? 'মেসেজ লোড হচ্ছে...' : 'Loading chat...'}
                </Text>
              </View>
            ) : apiMessages.length === 0 ? (
              <View className="flex-1 items-center justify-center py-12 px-6">
                <View className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 items-center justify-center mb-3">
                  <Ionicons name="chatbubbles-outline" size={26} color="#F59E0B" />
                </View>
                <Text className={`text-sm font-black text-center ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                  {isBangla ? 'রাইডারের সাথে সরাসরি চ্যাট' : 'Direct Rider Chat'}
                </Text>
                <Text className="text-xs font-medium text-slate-400 text-center mt-1">
                  {isBangla
                    ? 'এখনো কোনো বার্তা পাঠানো হয়নি। নিচের মেসেজ বক্স বা শর্টকাট বাটনে ট্যাপ করে রাইডারকে মেসেজ দিন।'
                    : 'No messages yet. Use the message box below or tap a quick question to contact your rider.'}
                </Text>
              </View>
            ) : (
              <>
                {/* Centered Today Date Badge */}
                <View className="items-center my-1">
                  <View
                    className={`px-3 py-1 rounded-full ${
                      isDarkMode ? 'bg-slate-800/80' : 'bg-slate-100'
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-bold ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      Today
                    </Text>
                  </View>
                </View>

                {apiMessages.map((msg) => {
                  const isRider = msg.sender === 'rider';
                  return (
                    <View
                      key={msg.id}
                      className={`flex-row items-start gap-2 ${
                        isRider ? 'justify-start' : 'justify-end'
                      }`}
                    >
                      {isRider && (
                        <View className="mt-0.5">
                          <DefaultUserAvatar
                            uri={activeRiderImage}
                            size={28}
                            isDarkMode={isDarkMode}
                            borderColor="#10B981"
                          />
                        </View>
                      )}

                      <View className={`max-w-[82%] ${isRider ? 'items-start' : 'items-end'}`}>
                        <View
                          className={`p-3.5 px-4 rounded-2xl ${
                            isRider
                              ? isDarkMode
                                ? 'bg-slate-800/80 border border-slate-700/60 rounded-bl-sm'
                                : 'bg-slate-50 border border-slate-100 rounded-bl-sm'
                              : 'bg-amber-500 rounded-br-sm shadow-sm'
                          }`}
                        >
                          <Text
                            className={`text-xs font-semibold leading-relaxed ${
                              isRider
                                ? isDarkMode
                                  ? 'text-slate-100'
                                  : 'text-slate-800'
                                : 'text-white font-bold'
                            }`}
                          >
                            {msg.text}
                          </Text>
                        </View>
                        <Text
                          className={`text-[9px] font-medium mt-1 px-1 ${
                            isDarkMode ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        >
                          {msg.time}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </>
            )}
          </ScrollView>

          {/* BOTTOM INPUT & SEND BUTTON */}
          <View
            className={`p-3 px-4 border-t flex-row items-center gap-2.5 ${
              isDarkMode ? 'bg-[#0F172A] border-slate-800/80' : 'bg-white border-slate-100'
            }`}
          >
            <View
              className={`flex-1 flex-row items-center px-4 h-11 rounded-2xl ${
                inputText.trim()
                  ? 'border border-amber-500/80 bg-amber-500/5'
                  : isDarkMode
                  ? 'bg-slate-900 border border-slate-800'
                  : 'bg-slate-50 border border-slate-100'
              }`}
            >
              <TextInput
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={() => handleSendMessage()}
                placeholder={isBangla ? 'রাইডারকে মেসেজ পাঠান...' : 'Type a message to rider...'}
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                className={`flex-1 text-xs font-semibold py-0 ${
                  isDarkMode ? 'text-slate-100' : 'text-slate-900'
                }`}
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => handleSendMessage()}
              style={{
                backgroundColor: inputText.trim() ? activeCategoryColor : '#F59E0B',
              }}
              className="w-11 h-11 rounded-2xl items-center justify-center active:scale-95 shadow-sm"
            >
              <Ionicons name="send" size={16} color="#FFFFFF" className="ml-0.5" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
};
