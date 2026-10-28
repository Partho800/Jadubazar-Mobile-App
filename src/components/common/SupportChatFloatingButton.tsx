import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TouchableWithoutFeedback,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory } from '../../context/CategoryContext';
import { useUser } from '../../context/UserContext';
import { AppText as Text } from './AppText';
import { SupportAgentAvatar } from './SupportAgentAvatar';
import {
  useGetSupportChatQuery,
  useSendSupportMessageMutation,
} from '../../api/rtk/supportApi';
import { realtimeWs } from '../../api/websocketClient';

export interface SupportChatMessage {
  id: string;
  sender: 'support' | 'user';
  text: string;
  time: string;
}

export const SupportChatFloatingButton: React.FC = () => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { activeCategoryColor } = useCategory();
  const { isLoggedIn } = useUser();

  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const scrollViewRef = useRef<any>(null);

  // Real 24/7 Support Chat Query with 4-second polling
  const {
    data: supportData,
    refetch,
    isLoading: isChatLoading,
  } = useGetSupportChatQuery(undefined, {
    skip: !isOpen,
    pollingInterval: 4000,
  });

  const [sendSupportMessageMutation, { isLoading: isSending }] = useSendSupportMessageMutation();

  // WebSocket subscription for instant customer support replies
  useEffect(() => {
    if (!isOpen) return;
    const unsub = realtimeWs.subscribe('support_chat', () => {
      refetch();
    });
    return () => {
      unsub();
    };
  }, [isOpen]);

  // Dynamic agent info directly from backend
  const agentName =
    supportData?.agent?.name ||
    (isBangla ? 'জাদুলাইভ সাপোর্ট' : 'JaduBazar Support');
  const agentRole =
    supportData?.agent?.role ||
    (isBangla ? '২৪/৭ গ্রাহক সেবা হেল্পডেস্ক' : '24/7 Customer Support Desk');
  const isAgentOnline = supportData?.agent?.isOnline ?? true;

  // Format messages directly from backend API
  const apiMessages: SupportChatMessage[] = (supportData?.messages || []).map((m: any) => ({
    id: m.id || String(Math.random()),
    sender: m.sender === 'customer' || m.sender === 'user' ? 'user' : 'support',
    text: m.text || m.message || '',
    time:
      m.time ||
      (m.createdAt
        ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : ''),
  }));

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text) return;

    if (!isLoggedIn) {
      Alert.alert(
        isBangla ? 'লগইন প্রয়োজন' : 'Login Required',
        isBangla
          ? '২৪/৭ গ্রাহক সেবা হেল্পডেস্ক প্রতিনিধির সাথে কথা বলতে অনুগ্রহ করে আপনার অ্যাকাউন্টে লগইন করুন।'
          : 'Please log in to your account first to chat with our 24/7 customer support desk.'
      );
      return;
    }

    if (!textToSend) setInputText('');

    try {
      await sendSupportMessageMutation({ message: text }).unwrap();
      refetch();
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 150);
    } catch (err: any) {
      console.log('[SupportChat] Send error:', err);
      if (err?.status === 401 || err?.data?.error === 'UNAUTHORIZED') {
        Alert.alert(
          isBangla ? 'লগইন প্রয়োজন' : 'Login Required',
          isBangla
            ? 'আপনার সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে পুনরায় লগইন করুন।'
            : 'Your session has expired. Please log in again.'
        );
      }
    }
  };

  return (
    <>
      {/* FLOATING CHAT BUTTON */}
      <View style={styles.floatingContainer} pointerEvents="box-none">
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => setIsOpen(true)}
          style={[
            styles.floatingButton,
            {
              backgroundColor: activeCategoryColor,
              alignItems: 'center',
              justifyContent: 'center',
            },
          ]}
        >
          <Ionicons name="chatbubbles" size={23} color="#FFFFFF" />
          {/* Online green indicator dot */}
          <View style={styles.onlineDot} />
        </TouchableOpacity>
      </View>

      {/* LIVE SUPPORT CHAT MODAL */}
      {isOpen && (
        <Modal
          visible={isOpen}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setIsOpen(false)}
        >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          {/* Soft clean backdrop (reduced darkness and harsh shadows) */}
          <View className="flex-1 bg-slate-900/25 justify-end">
            <TouchableWithoutFeedback onPress={() => setIsOpen(false)}>
              <View className="flex-1" />
            </TouchableWithoutFeedback>

            {/* Modal Bottom Sheet Container */}
            <View
              className={`w-full h-[85%] max-h-[720px] rounded-t-[32px] overflow-hidden border-t shadow-lg ${
                isDarkMode
                  ? 'bg-[#0F172A] border-slate-800 shadow-black/40'
                  : 'bg-white border-slate-100 shadow-slate-900/10'
              }`}
            >
              {/* Top Sheet Drag Pill */}
              <View className="py-2.5 items-center justify-center">
                <View
                  className={`w-11 h-1.2 rounded-full ${
                    isDarkMode ? 'bg-slate-700/70' : 'bg-slate-200'
                  }`}
                  style={{ height: 5 }}
                />
              </View>

              {/* HEADER BAR */}
              <View
                className={`px-4 pb-3 pt-1 border-b flex-row items-center justify-between ${
                  isDarkMode ? 'border-slate-800/80 bg-[#0F172A]' : 'border-slate-100 bg-white'
                }`}
              >
                {/* Support Agent Info */}
                <View className="flex-row items-center flex-1 mr-2">
                  <View className="mr-3">
                    <SupportAgentAvatar
                      size={44}
                      isDarkMode={isDarkMode}
                      color={activeCategoryColor}
                      showOnlineDot={isAgentOnline}
                    />
                  </View>

                  <View className="flex-1">
                    <View className="flex-row items-center gap-2">
                      <Text
                        className={`text-base font-black ${
                          isDarkMode ? 'text-slate-50' : 'text-slate-900'
                        }`}
                      >
                        {agentName}
                      </Text>
                      <View className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                        <Text className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                          {isAgentOnline ? 'Live 24/7' : 'Offline'}
                        </Text>
                      </View>
                    </View>
                    <Text
                      className={`text-xs font-semibold mt-0.5 ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {agentRole}
                    </Text>
                  </View>
                </View>

                {/* Close Button */}
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setIsOpen(false)}
                  className={`w-8 h-8 rounded-full items-center justify-center ${
                    isDarkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200/80'
                  }`}
                >
                  <Ionicons name="close" size={18} color={isDarkMode ? '#CBD5E1' : '#64748B'} />
                </TouchableOpacity>
              </View>

              {/* CHAT MESSAGES BODY */}
              <ScrollView
                ref={scrollViewRef}
                onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 24, flexGrow: 1 }}
                className="flex-1"
              >
                {isChatLoading && apiMessages.length === 0 ? (
                  <View className="flex-1 items-center justify-center py-12">
                    <ActivityIndicator size="small" color={activeCategoryColor} />
                    <Text className="text-xs font-bold text-slate-400 mt-2">
                      {isBangla ? 'সাপোর্ট চ্যাট লোড হচ্ছে...' : 'Connecting to support desk...'}
                    </Text>
                  </View>
                ) : apiMessages.length === 0 ? (
                  <View className="flex-1 justify-center py-6">
                    <View className="items-center mb-6">
                      <View className="w-16 h-16 rounded-3xl bg-blue-50 dark:bg-blue-950/40 items-center justify-center mb-3">
                        <Ionicons name="headset" size={30} color="#2563EB" />
                      </View>
                      <Text className={`text-base font-black text-center ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        {isBangla ? 'জাদুবাজার ২৪/৭ লাইভ সাপোর্ট' : 'JaduBazar 24/7 Live Support'}
                      </Text>
                      <Text className="text-xs font-medium text-slate-400 text-center mt-1 px-4">
                        {isBangla
                          ? 'আমাদের হেল্পডেস্কে আপনাকে স্বাগতম। আপনার যেকোনো প্রশ্ন বা সহায়তার জন্য সরাসরি মেসেজ পাঠান।'
                          : 'Welcome to our helpdesk. Our support specialists are available 24/7 to assist with your orders, refunds, and queries.'}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <>
                    {apiMessages.map((msg) => {
                      const isUser = msg.sender === 'user';
                      return (
                        <View
                          key={msg.id}
                          className={`flex-row ${isUser ? 'justify-end' : 'justify-start'} mb-1`}
                        >
                          {!isUser && (
                            <View className="mr-2 self-end mb-0.5">
                              <SupportAgentAvatar
                                size={28}
                                isDarkMode={isDarkMode}
                                color={activeCategoryColor}
                                showOnlineDot={false}
                              />
                            </View>
                          )}

                          <View
                            style={{
                              backgroundColor: isUser
                                ? activeCategoryColor
                                : isDarkMode
                                ? '#1E293B'
                                : '#F8FAFC',
                            }}
                            className={`max-w-[82%] p-3.5 px-4 rounded-2xl ${
                              isUser
                                ? 'rounded-br-sm'
                                : isDarkMode
                                ? 'rounded-bl-sm border border-slate-800/80'
                                : 'rounded-bl-sm border border-slate-100'
                            }`}
                          >
                            <Text
                              className={`text-xs font-semibold leading-relaxed ${
                                isUser
                                  ? 'text-white'
                                  : isDarkMode
                                  ? 'text-slate-100'
                                  : 'text-slate-800'
                              }`}
                            >
                              {msg.text}
                            </Text>
                            <Text
                              className={`text-[9px] font-bold mt-1 self-end ${
                                isUser
                                  ? 'text-white/75'
                                  : isDarkMode
                                  ? 'text-slate-400'
                                  : 'text-slate-400'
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

              {/* Login Reminder Banner if unauthenticated */}
              {!isLoggedIn && (
                <View className="p-2.5 mx-4 mb-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex-row items-center gap-2">
                  <Ionicons name="information-circle" size={17} color="#F59E0B" />
                  <Text className="text-[11px] font-bold text-amber-600 dark:text-amber-400 flex-1">
                    {isBangla
                      ? 'সরাসরি হেল্পডেস্ক প্রতিনিধির সাথে কথা বলতে প্রথমে লগইন করুন।'
                      : 'Please log in to your customer account to message live support.'}
                  </Text>
                </View>
              )}

              {/* INPUT FOOTER */}
              <View
                className={`p-3 px-4 border-t flex-row items-center gap-2.5 ${
                  isDarkMode
                    ? 'bg-[#0F172A] border-slate-800/80'
                    : 'bg-white border-slate-100'
                }`}
              >
                <View
                  className={`flex-1 flex-row items-center px-3.5 h-11 rounded-2xl ${
                    isDarkMode
                      ? 'bg-slate-900 border border-slate-800'
                      : 'bg-slate-50 border border-slate-100'
                  }`}
                >
                  <TextInput
                    value={inputText}
                    onChangeText={setInputText}
                    placeholder={
                      isBangla
                        ? 'আপনার মেসেজ লিখুন...'
                        : 'Type your message here...'
                    }
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    className={`flex-1 text-xs font-semibold py-0 ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                    onSubmitEditing={() => handleSend()}
                  />
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => handleSend()}
                  style={{ backgroundColor: activeCategoryColor }}
                  className="w-11 h-11 rounded-2xl items-center justify-center active:scale-95 shadow-sm"
                >
                  <Ionicons name="send" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 96 : 88,
    right: 16,
    width: 50,
    height: 50,
    zIndex: 9999,
  },
  floatingButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  onlineDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#34D399',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
