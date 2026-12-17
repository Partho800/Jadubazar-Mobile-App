import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  Animated,
  StatusBar,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory } from '../../context/CategoryContext';
import { useUser } from '../../context/UserContext';
import { useCall } from '../../context/CallContext';
import { requestMicrophonePermission } from '../../utils/permissionHelper';
import { AppText as Text } from './AppText';
import { SupportAgentAvatar } from './SupportAgentAvatar';
import {
  useGetSupportChatQuery,
  useSendSupportMessageMutation,
} from '../../api/rtk/supportApi';
import {
  useGetOrdersQuery,
  useInitiateCallMutation,
  useEndCallMutation,
  useSendRiderMessageMutation,
} from '../../api/rtk/orderApi';
import { realtimeWs } from '../../api/websocketClient';
import { navigationRef } from '../../navigation/navigationRef';

export interface SupportChatMessage {
  id: string;
  sender: 'support' | 'user';
  text: string;
  time: string;
}

// Global hooks for Order Tracking screen or other views to control support call & chat
let globalOpenSupportChat: ((orderId?: string) => void) | null = null;
let globalStartSupportCall: ((orderId?: string, recipientName?: string, recipientRole?: string, recipientId?: string) => void) | null = null;
let globalHideFloatingButton = false;
const hideListeners: Array<(hide: boolean) => void> = [];

export const setHideSupportFloatingButton = (hide: boolean) => {
  globalHideFloatingButton = hide;
  hideListeners.forEach((fn) => fn(hide));
};

export const openGlobalSupportChat = (orderId?: string) => {
  if (globalOpenSupportChat) {
    globalOpenSupportChat(orderId);
  }
};

export const startGlobalSupportCall = (orderId?: string, recipientName?: string, recipientRole?: string, recipientId?: string) => {
  if (globalStartSupportCall) {
    globalStartSupportCall(orderId, recipientName, recipientRole, recipientId);
  }
};

export const SupportChatFloatingButton: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { activeCategoryColor } = useCategory();
  const { user, isLoggedIn } = useUser();
  const { startCall: startWebRTCCall } = useCall();

  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const scrollViewRef = useRef<any>(null);

  // Custom Order ID & Call Session ID tracking when triggered from Order Tracking Screen
  const [customOrderId, setCustomOrderId] = useState<string | null>(null);
  const currentCallOrderIdRef = useRef<string | null>(null);
  const activeCallSessionIdRef = useRef<string | null>(null);

  // Dynamic route & external hiding logic (e.g. hides on OrderTrackingScreen)
  const [isExternallyHidden, setIsExternallyHidden] = useState(globalHideFloatingButton);
  const [currentRoute, setCurrentRoute] = useState<string>('');

  useEffect(() => {
    const listener = (hide: boolean) => setIsExternallyHidden(hide);
    hideListeners.push(listener);
    return () => {
      const idx = hideListeners.indexOf(listener);
      if (idx > -1) hideListeners.splice(idx, 1);
    };
  }, []);

  useEffect(() => {
    const updateRoute = () => {
      try {
        if (navigationRef.isReady()) {
          const route = navigationRef.getCurrentRoute();
          setCurrentRoute(route?.name || '');
        }
      } catch (e) {
        // ignore
      }
    };
    updateRoute();
    const unsub = navigationRef.addListener('state', updateRoute);
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  const isTrackingScreen =
    currentRoute === 'OrderTracking' ||
    currentRoute === 'OrderTrackingTab' ||
    currentRoute.toLowerCase().includes('tracking');

  const isCheckoutScreen =
    currentRoute === 'Checkout' ||
    currentRoute === 'CheckoutTab' ||
    currentRoute.toLowerCase().includes('checkout');

  const isCartScreen =
    currentRoute === 'Cart' ||
    currentRoute === 'CartTab' ||
    currentRoute.toLowerCase().includes('cart');

  const isAuthScreen =
    currentRoute === 'Login' ||
    currentRoute === 'Register' ||
    currentRoute === 'Auth' ||
    currentRoute.toLowerCase().includes('login') ||
    currentRoute.toLowerCase().includes('register') ||
    currentRoute.toLowerCase().includes('auth');

  const shouldHideFloating = isExternallyHidden || isTrackingScreen || isAuthScreen;

  // Active in-app VoIP call states
  const [isCallActive, setIsCallActive] = useState(false);
  const [callStatus, setCallStatus] = useState<'CALLING' | 'RINGING' | 'CONNECTED'>('CALLING');
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [activeCallRecipient, setActiveCallRecipient] = useState<{ name: string; role: string } | null>(null);

  const callStatusRef = useRef<'CALLING' | 'RINGING' | 'CONNECTED'>('CALLING');
  const callDurationRef = useRef<number>(0);
  const callTimeoutRef = useRef<any>(null);

  useEffect(() => {
    callStatusRef.current = callStatus;
  }, [callStatus]);

  useEffect(() => {
    callDurationRef.current = callDuration;
  }, [callDuration]);

  // Animation values for ringing pulse
  const pulseAnim1 = useRef(new Animated.Value(1)).current;
  const pulseAnim2 = useRef(new Animated.Value(1)).current;

  // Real 24/7 Support Chat Query with 4-second polling
  const {
    data: supportData,
    refetch,
    isLoading: isChatLoading,
  } = useGetSupportChatQuery(undefined, {
    skip: !isOpen,
    pollingInterval: 4000,
  });

  const { data: ordersData } = useGetOrdersQuery(undefined, { skip: !isOpen });
  const [sendSupportMessageMutation, { isLoading: isSending }] = useSendSupportMessageMutation();
  const [sendRiderMessageMutation] = useSendRiderMessageMutation();
  const [initiateCallMutation] = useInitiateCallMutation();
  const [endCallMutation] = useEndCallMutation();

  const activeOrderId = customOrderId || null;

  // WebSocket subscription for instant customer support replies and call updates
  useEffect(() => {
    if (!isOpen) return;
    const unsubChat = realtimeWs.subscribe('support_chat', () => {
      refetch();
    });
    const unsubCallAnswered = realtimeWs.subscribe('support_call_answered', () => {
      setCallStatus('CONNECTED');
    });
    const unsubCallAccepted = realtimeWs.subscribe('support_call_accepted', () => {
      setCallStatus('CONNECTED');
    });
    const unsubCallEnded = realtimeWs.subscribe('support_call_ended', () => {
      handleEndInAppCall();
    });
    const unsubCallRejected = realtimeWs.subscribe('support_call_rejected', () => {
      handleEndInAppCall();
    });

    return () => {
      unsubChat();
      unsubCallAnswered();
      unsubCallAccepted();
      unsubCallEnded();
      unsubCallRejected();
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
  const apiMessages: SupportChatMessage[] = (supportData?.messages || [])
    .filter((m: any) => {
      const rawText = (m.text || m.message || '').trim();
      // Filter out initiated notices or intermediate Calling notices so customer only sees final log
      if (
        rawText.includes('[IN-APP VOICE CALL INITIATED]') ||
        rawText.includes('[অ্যাপ ভয়েস কল শুরু হয়েছে]') ||
        rawText === 'Voice call\nCalling...' ||
        rawText === 'Voice call\nরিং হচ্ছে...'
      ) {
        return false;
      }
      return true;
    })
    .map((m: any) => {
      let text = (m.text || m.message || '').trim();
      // Clean up legacy ended call notices if present in history
      if (text.includes('[VOICE CALL ENDED]') || text.includes('[ভয়েস কল সম্পন্ন]')) {
        const match = text.match(/Duration:\s*([0-9:]+)/i) || text.match(/সময়কাল:\s*([0-9:]+)/i);
        if (match && match[1]) {
          const parts = match[1].split(':');
          const mins = parseInt(parts[0], 10) || 0;
          const secs = parseInt(parts[1], 10) || 0;
          if (mins > 0 || secs > 0) {
            text = `Voice call\n${mins}:${secs < 10 ? '0' : ''}${secs}`;
          } else {
            text = 'Voice call\nNo answer';
          }
        } else {
          text = 'Voice call\nNo answer';
        }
      }

      return {
        id: m.id || String(Math.random()),
        sender: m.sender === 'customer' || m.sender === 'user' ? 'user' : 'support',
        text,
        time:
          m.time ||
          (m.createdAt
            ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : ''),
      };
    });

  const formatShortDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Helper to format long MongoDB ObjectIds or large strings into a readable short format like JB-123456
  const formatShortOrderId = (id?: string | null) => {
    if (!id) return '';
    const cleanId = String(id).trim();
    if (cleanId.toUpperCase().startsWith('JB-')) return cleanId;
    if (/^[0-9]+$/.test(cleanId)) return `JB-${cleanId.slice(-6)}`;
    // For hex/mongo ObjectIds or random UUIDs, take last 6 chars uppercase
    const lastPart = cleanId.slice(-6).toUpperCase();
    return `JB-${lastPart}`;
  };

  useEffect(() => {
    let interval: any = null;
    if (isCallActive && callStatus === 'CONNECTED') {
      interval = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isCallActive, callStatus]);

  useEffect(() => {
    let animLoop: Animated.CompositeAnimation | null = null;
    if (isCallActive) {
      animLoop = Animated.loop(
        Animated.stagger(400, [
          Animated.sequence([
            Animated.timing(pulseAnim1, {
              toValue: 1.25,
              duration: 1200,
              useNativeDriver: true,
            }),
            Animated.timing(pulseAnim1, {
              toValue: 1,
              duration: 1200,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(pulseAnim2, {
              toValue: 1.45,
              duration: 1200,
              useNativeDriver: true,
            }),
            Animated.timing(pulseAnim2, {
              toValue: 1,
              duration: 1200,
              useNativeDriver: true,
            }),
          ]),
        ])
      );
      animLoop.start();
    } else {
      pulseAnim1.setValue(1);
      pulseAnim2.setValue(1);
    }
    return () => {
      if (animLoop) animLoop.stop();
    };
  }, [isCallActive]);

  // Support Android hardware back button to immediately dismiss and end in-app call
  useEffect(() => {
    if (!isCallActive) return;
    const onBackPress = () => {
      handleEndInAppCall();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [isCallActive]);

  const handleCloseModal = () => {
    if (isCallActive) {
      Alert.alert(
        isBangla ? 'কল চলছে' : 'Call in Progress',
        isBangla
          ? 'আপনি কি কলটি শেষ করে চ্যাট উইন্ডো বন্ধ করতে চান?'
          : 'Do you want to end the call and close the support window?',
        [
          { text: isBangla ? 'না' : 'Cancel', style: 'cancel' },
          {
            text: isBangla ? 'কল শেষ করুন' : 'End Call',
            style: 'destructive',
            onPress: () => {
              handleEndInAppCall();
              setIsOpen(false);
            },
          },
        ]
      );
    } else {
      setIsOpen(false);
    }
  };

  const handleStartInAppCall = async (
    overrideOrderId?: string,
    recipientName?: string,
    recipientRole?: string,
    recipientId?: string
  ) => {
    if (!isLoggedIn) {
      Alert.alert(
        isBangla ? 'লগইন প্রয়োজন' : 'Login Required',
        isBangla
          ? 'সরাসরি অ্যাপে কথা বলতে অনুগ্রহ করে আপনার অ্যাকাউন্টে লগইন করুন।'
          : 'Please log in to your account first to initiate an in-app call.'
      );
      return;
    }

    const hasMicPermission = await requestMicrophonePermission(isBangla);
    if (!hasMicPermission) {
      Alert.alert(
        isBangla ? 'মাইক্রোফোন পারমিশন প্রয়োজন' : 'Microphone Permission Required',
        isBangla
          ? 'ভয়েস কল করতে অনুগ্রহ করে সেটিংস থেকে মাইক্রোফোন অনুমতি দিন।'
          : 'Please allow microphone access in settings to make in-app voice calls.'
      );
      return;
    }

    const targetOrderId = overrideOrderId || customOrderId || activeOrderId || null;
    currentCallOrderIdRef.current = targetOrderId;

    const isRiderCall = Boolean(recipientName);
    const startedWebRTC = await startWebRTCCall({
      targetId: isRiderCall ? (recipientId || targetOrderId || 'admin_support') : 'admin_support',
      targetType: isRiderCall ? 'rider' : 'agent',
      channel: isRiderCall ? 'CUSTOMER_RIDER' : 'CUSTOMER_SUPPORT',
      peerName: recipientName || agentName,
      peerRole: recipientRole || (isRiderCall ? (isBangla ? 'ডেলিভারি রাইডার' : 'Delivery Rider') : agentRole),
      orderId: targetOrderId,
      isBangla,
    });

    if (startedWebRTC) {
      // Log call initiation to backend REST API in background
      try {
        await initiateCallMutation({
          orderId: targetOrderId || 'support',
          callerRole: 'customer',
          callPurpose: targetOrderId ? 'ORDER_SUPPORT' : 'GENERAL_INQUIRY',
          callType: 'voip',
          customerId: user?.id,
          customerPhone: user?.phone,
        }).unwrap();
      } catch (e) {
        console.log('[Call] Initiate API note:', e);
      }
      return;
    }

    if (recipientName) {
      setActiveCallRecipient({
        name: recipientName,
        role: recipientRole || (isBangla ? 'ডেলিভারি রাইডার' : 'Delivery Rider'),
      });
    } else {
      setActiveCallRecipient(null);
    }

    const initialStatus = isAgentOnline ? 'RINGING' : 'CALLING';
    setIsCallActive(true);
    setCallStatus(initialStatus);
    setCallDuration(0);
    setIsMuted(false);
    setIsSpeaker(true);

    // Ensure WebSocket is connected for live signaling
    realtimeWs.connect();

    let realBackendOrderId = targetOrderId;
    let realBackendSaleNumber = targetOrderId;

    // 1. Call Initiate API to backend (Section 3.1 & Support Calling API)
    try {
      const callRes = await initiateCallMutation({
        orderId: targetOrderId || 'support',
        callerRole: 'customer',
        callPurpose: targetOrderId ? 'ORDER_SUPPORT' : 'GENERAL_INQUIRY',
        callType: 'voip',
        customerId: user?.id,
        customerPhone: user?.phone,
      }).unwrap();
      const sessId =
        callRes?.callSessionId ||
        callRes?.data?.call_session_id ||
        callRes?.data?.callSessionId ||
        callRes?.data?.call_id;
      if (sessId) {
        activeCallSessionIdRef.current = sessId;
      }
      if (targetOrderId) {
        if (callRes?.orderId) realBackendOrderId = callRes.orderId;
        if (callRes?.saleNumber) realBackendSaleNumber = callRes.saleNumber;
      }
    } catch (e) {
      console.log('[Call] Initiate API note:', e);
    }

    // 2. Real-time HTTP trigger to Support Chat API so Admin Dashboard receives incoming call popup
    try {
      await sendSupportMessageMutation({
        message: 'Voice call\nCalling...',
        orderId: targetOrderId ? String(realBackendSaleNumber || realBackendOrderId) : undefined,
      }).unwrap();
      refetch();
    } catch (e) {
      console.log('[SupportChat] Call notify note:', e);
    }

    // 3. Trigger Order Chat so order dispatchers also receive incoming call notice (only if order exists)
    if (targetOrderId) {
      try {
        await sendRiderMessageMutation({
          orderId: String(targetOrderId),
          message: 'Voice call\nCalling...',
        }).unwrap();
      } catch (e) {
        console.log('[OrderChat] Call notify note:', e);
      }
    }

    // 4. Send live WebSocket call request event to Admin Dashboard
    const callPayload = {
      type: 'support_call_request',
      orderId: targetOrderId ? (realBackendSaleNumber || targetOrderId) : null,
      order_id: targetOrderId ? (realBackendOrderId || targetOrderId) : null,
      saleNumber: targetOrderId ? realBackendSaleNumber : null,
      call_purpose: targetOrderId ? 'ORDER_SUPPORT' : 'GENERAL_INQUIRY',
      call_type: 'voip',
      callSessionId: activeCallSessionIdRef.current,
      call_session_id: activeCallSessionIdRef.current,
      caller_role: 'customer',
      customer: {
        id: user?.id,
        name: user?.name || 'Customer',
        phone: user?.phone || '',
        avatar: user?.avatar || '',
      },
      agentName,
      timestamp: Date.now(),
    };

    realtimeWs.send(callPayload);
    if (targetOrderId) {
      realtimeWs.send({ ...callPayload, type: 'order_call_request' });
    }

    // 5. 45-second timeout if admin does not answer
    if (callTimeoutRef.current) clearTimeout(callTimeoutRef.current);
    callTimeoutRef.current = setTimeout(() => {
      if (callStatusRef.current !== 'CONNECTED') {
        handleEndInAppCall();
      }
    }, 45000);
  };

  const handleEndInAppCall = async () => {
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    const currentStatus = callStatusRef.current;
    const finalDuration = callDurationRef.current;
    const wasAnswered = currentStatus === 'CONNECTED' && finalDuration > 0;
    const targetOrderId = currentCallOrderIdRef.current || customOrderId || activeOrderId || null;
    const sessId = activeCallSessionIdRef.current;

    setIsCallActive(false);
    setIsOpen(false);
    setCallStatus(isAgentOnline ? 'RINGING' : 'CALLING');
    setCallDuration(0);

    // 1. Call End API to backend (Section 3.2)
    try {
      await endCallMutation({
        orderId: targetOrderId || 'support',
        callSessionId: sessId || undefined,
        durationSeconds: finalDuration,
      }).unwrap();
    } catch (e) {
      console.log('[Call] End API note:', e);
    }

    // 2. Emit live WebSocket call ended event to Admin Dashboard
    const endPayload = {
      type: 'support_call_ended',
      orderId: targetOrderId,
      order_id: targetOrderId,
      callSessionId: sessId,
      call_session_id: sessId,
      customer: { id: user?.id, name: user?.name },
      duration: finalDuration,
      answered: wasAnswered,
      timestamp: Date.now(),
    };

    realtimeWs.send(endPayload);
    if (targetOrderId) {
      realtimeWs.send({ ...endPayload, type: 'order_call_ended' });
    }

    currentCallOrderIdRef.current = null;
    activeCallSessionIdRef.current = null;

    // Send single short summary message to chat API
    // Format requested by user:
    // Answered: "Voice call\n1:07"
    // Unanswered: "Voice call\nNo answer"
    const callSummaryText = wasAnswered
      ? `Voice call\n${formatShortDuration(finalDuration)}`
      : 'Voice call\nNo answer';

    try {
      await sendSupportMessageMutation({
        message: callSummaryText,
        orderId: targetOrderId ? String(targetOrderId) : undefined,
      }).unwrap();
      refetch();
    } catch (e) {
      console.log('[SupportChat] Call end note:', e);
    }

    if (targetOrderId) {
      try {
        await sendRiderMessageMutation({
          orderId: String(targetOrderId),
          message: callSummaryText,
        }).unwrap();
      } catch (e) {
        console.log('[OrderChat] Call end note:', e);
      }
    }
  };

  // Register global triggers for external screens like OrderTrackingScreen
  useEffect(() => {
    globalOpenSupportChat = (orderId?: string) => {
      if (orderId) setCustomOrderId(orderId);
      setIsOpen(true);
    };

    globalStartSupportCall = (orderId?: string, recipientName?: string, recipientRole?: string, recipientId?: string) => {
      if (orderId) setCustomOrderId(orderId);
      handleStartInAppCall(orderId, recipientName, recipientRole, recipientId);
    };

    return () => {
      globalOpenSupportChat = null;
      globalStartSupportCall = null;
    };
  }, [activeOrderId, customOrderId, isLoggedIn]);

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
      await sendSupportMessageMutation({
        message: text,
        orderId: customOrderId || undefined,
      }).unwrap();

      if (customOrderId) {
        try {
          await sendRiderMessageMutation({
            orderId: customOrderId,
            message: text,
          }).unwrap();
        } catch (e) {
          // ignore
        }
      }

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
      {!isCallActive && !shouldHideFloating && (
        <View
          style={[
            styles.floatingContainer,
            (isCartScreen || isCheckoutScreen) && {
              bottom: Platform.OS === 'ios' ? 165 : 158,
            },
          ]}
          pointerEvents="box-none"
        >
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => {
              setCustomOrderId(null);
              setIsOpen(true);
            }}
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
      )}

      {/* LIVE SUPPORT CHAT MODAL */}
      {isOpen && !isCallActive && (
        <Modal
          visible={isOpen && !isCallActive}
          animationType="slide"
          transparent={true}
          onRequestClose={handleCloseModal}
        >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          {/* Soft clean backdrop (reduced darkness and harsh shadows) */}
          <View className="flex-1 bg-slate-900/25 justify-end">
            <TouchableWithoutFeedback onPress={handleCloseModal}>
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
                      {customOrderId ? (
                        <View className="px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20">
                          <Text className="text-[10px] font-black text-blue-600 dark:text-blue-400">
                            #{formatShortOrderId(customOrderId)}
                          </Text>
                        </View>
                      ) : (
                        <View className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                          <Text className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                            {isAgentOnline ? 'Live 24/7' : 'Offline'}
                          </Text>
                        </View>
                      )}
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

                {/* Header Action Buttons (Call & Close) */}
                <View className="flex-row items-center gap-2">
                  {/* In-App VoIP Call Support Button */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => handleStartInAppCall()}
                    className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 shadow-sm"
                    accessibilityLabel="Call Support"
                  >
                    <Ionicons name="call" size={13} color="#FFFFFF" />
                    <Text className="text-xs font-bold text-white">
                      {isBangla ? 'কল করুন' : 'Call'}
                    </Text>
                  </TouchableOpacity>

                  {/* Close Button */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={handleCloseModal}
                    className={`w-8 h-8 rounded-full items-center justify-center ${
                      isDarkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200/80'
                    }`}
                  >
                    <Ionicons name="close" size={18} color={isDarkMode ? '#CBD5E1' : '#64748B'} />
                  </TouchableOpacity>
                </View>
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
                      const isVoiceCall =
                        msg.text.startsWith('Voice call') || msg.text.startsWith('ভয়েস কল');

                      if (isVoiceCall) {
                        const parts = msg.text.split('\n');
                        const callTitle = parts[0] || 'Voice call';
                        const callSubtitle = parts[1] || 'No answer';
                        const isNoAnswer =
                          callSubtitle.toLowerCase().includes('no answer') ||
                          callSubtitle.includes('উত্তর মেলেনি');

                        return (
                          <View
                            key={msg.id}
                            className={`flex-row ${isUser ? 'justify-end' : 'justify-start'} mb-1.5`}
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
                              className={`p-3 px-4 rounded-2xl min-w-[150px] ${
                                isUser
                                  ? 'rounded-br-sm'
                                  : isDarkMode
                                  ? 'rounded-bl-sm border border-slate-800/80'
                                  : 'rounded-bl-sm border border-slate-100'
                              }`}
                            >
                              <View className="flex-row items-center gap-2.5">
                                <View
                                  className={`w-7 h-7 rounded-full items-center justify-center ${
                                    isUser
                                      ? 'bg-white/20'
                                      : isNoAnswer
                                      ? 'bg-rose-500/10'
                                      : 'bg-emerald-500/10'
                                  }`}
                                >
                                  <Ionicons
                                    name={isNoAnswer ? 'call-outline' : 'call'}
                                    size={14}
                                    color={
                                      isUser
                                        ? '#FFFFFF'
                                        : isNoAnswer
                                        ? '#EF4444'
                                        : '#10B981'
                                    }
                                  />
                                </View>
                                <View>
                                  <Text
                                    className={`text-xs font-black ${
                                      isUser
                                        ? 'text-white'
                                        : isDarkMode
                                        ? 'text-slate-100'
                                        : 'text-slate-900'
                                    }`}
                                  >
                                    {callTitle}
                                  </Text>
                                  <Text
                                    className={`text-[11px] font-bold mt-0.5 ${
                                      isUser
                                        ? 'text-white/85'
                                        : isNoAnswer
                                        ? 'text-rose-500'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    {callSubtitle}
                                  </Text>
                                </View>
                              </View>

                              <Text
                                className={`text-[9px] font-bold mt-1.5 self-end ${
                                  isUser
                                    ? 'text-white/70'
                                    : 'text-slate-400'
                                }`}
                              >
                                {msg.time}
                              </Text>
                            </View>
                          </View>
                        );
                      }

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

      {/* FULL SCREEN IN-APP VOIP CALL MODAL (CLEAN WHITE MODE REDESIGNED) */}
      {isCallActive && (
        <Modal
          visible={isCallActive}
          animationType="fade"
          transparent={true}
          onRequestClose={handleEndInAppCall}
          statusBarTranslucent
        >
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: '#FFFFFF',
              paddingTop: Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0) + 12,
              paddingBottom: Math.max(insets.bottom, Platform.OS === 'ios' ? 34 : 20) + 16,
              paddingHorizontal: 24,
              justifyContent: 'space-between',
            },
          ]}
        >
          {/* Top Header inside Call Screen - Order ID displayed prominent at top */}
          <View style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 8 }}>
            {Boolean(customOrderId || currentCallOrderIdRef.current) && (
              <View
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 7,
                  borderRadius: 20,
                  backgroundColor: '#EFF6FF',
                  borderWidth: 1,
                  borderColor: '#BFDBFE',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Ionicons name="receipt-outline" size={15} color="#2563EB" />
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#1D4ED8', letterSpacing: 0.5 }}>
                  {isBangla
                    ? `অর্ডার নম্বর: #${formatShortOrderId(customOrderId || currentCallOrderIdRef.current)}`
                    : `Order ID: #${formatShortOrderId(customOrderId || currentCallOrderIdRef.current)}`}
                </Text>
              </View>
            )}
          </View>

          {/* Center Avatar & Animated Pulse Rings */}
          <View style={{ alignItems: 'center', justifyContent: 'center', flex: 1, paddingVertical: 12 }}>
            <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
              {/* Animated Outer Pulse Ring */}
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.pulseCircle,
                  {
                    width: 150,
                    height: 150,
                    borderRadius: 75,
                    borderColor: '#10B981',
                    opacity: pulseAnim2.interpolate({
                      inputRange: [1, 1.45],
                      outputRange: [0.35, 0],
                    }),
                    transform: [{ scale: pulseAnim2 }],
                  },
                ]}
              />
              {/* Animated Inner Pulse Ring */}
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.pulseCircle,
                  {
                    width: 150,
                    height: 150,
                    borderRadius: 75,
                    borderColor: '#059669',
                    opacity: pulseAnim1.interpolate({
                      inputRange: [1, 1.25],
                      outputRange: [0.45, 0],
                    }),
                    transform: [{ scale: pulseAnim1 }],
                  },
                ]}
              />

              {/* Central Support Agent Avatar */}
              <View
                style={{
                  width: 104,
                  height: 104,
                  borderRadius: 52,
                  backgroundColor: '#F8FAFC',
                  borderWidth: 3,
                  borderColor: '#10B981',
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: '#0F172A',
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.12,
                  shadowRadius: 12,
                  elevation: 6,
                }}
              >
                <SupportAgentAvatar
                  size={72}
                  isDarkMode={false}
                  color={activeCategoryColor}
                  showOnlineDot={true}
                />
              </View>
            </View>

            {/* Support Representative or Rider Name & Title */}
            <Text style={{ fontSize: 24, fontWeight: '900', color: '#0F172A', marginTop: 18, textAlign: 'center' }}>
              {activeCallRecipient?.name || agentName}
            </Text>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748B', marginTop: 4, textAlign: 'center' }}>
              {activeCallRecipient?.role || agentRole}
            </Text>

            {/* Call Status Badge */}
            <View
              style={{
                marginTop: 20,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 18,
                paddingVertical: 8,
                borderRadius: 20,
                backgroundColor:
                  callStatus === 'CONNECTED'
                    ? '#ECFDF5'
                    : callStatus === 'RINGING'
                    ? '#FFFBEB'
                    : '#EFF6FF',
                borderWidth: 1,
                borderColor:
                  callStatus === 'CONNECTED'
                    ? '#A7F3D0'
                    : callStatus === 'RINGING'
                    ? '#FDE68A'
                    : '#BFDBFE',
              }}
            >
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor:
                    callStatus === 'CONNECTED'
                      ? '#059669'
                      : callStatus === 'RINGING'
                      ? '#D97706'
                      : '#2563EB',
                }}
              />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '800',
                  color:
                    callStatus === 'CONNECTED'
                      ? '#047857'
                      : callStatus === 'RINGING'
                      ? '#B45309'
                      : '#1D4ED8',
                  letterSpacing: 0.5,
                }}
              >
                {callStatus === 'CONNECTED'
                  ? formatShortDuration(callDuration)
                  : callStatus === 'RINGING'
                  ? isBangla
                    ? 'রিং হচ্ছে...'
                    : 'Ringing...'
                  : isBangla
                  ? 'কল করা হচ্ছে...'
                  : 'Calling...'}
              </Text>
            </View>
          </View>

          {/* Bottom Controls */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-around',
              paddingBottom: 12,
              paddingTop: 12,
              zIndex: 999,
              elevation: 20,
            }}
          >
            {/* Mute Button */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setIsMuted(!isMuted)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={{ alignItems: 'center' }}
            >
              <View
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 30,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 8,
                  backgroundColor: isMuted ? '#FEF3C7' : '#F1F5F9',
                  borderWidth: 1,
                  borderColor: isMuted ? '#FDE68A' : '#E2E8F0',
                }}
              >
                <Ionicons
                  name={isMuted ? 'mic-off' : 'mic'}
                  size={24}
                  color={isMuted ? '#D97706' : '#334155'}
                />
              </View>
              <Text style={{ fontSize: 12, fontWeight: '700', color: isMuted ? '#B45309' : '#475569' }}>
                {isMuted
                  ? isBangla
                    ? 'আনমিউট'
                    : 'Unmute'
                  : isBangla
                  ? 'মিউট'
                  : 'Mute'}
              </Text>
            </TouchableOpacity>

            {/* End Call Button - Prominent, guaranteed touchable */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleEndInAppCall}
              hitSlop={{ top: 24, bottom: 24, left: 24, right: 24 }}
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                elevation: 25,
              }}
              accessibilityRole="button"
              accessibilityLabel="End Call"
            >
              <View
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: 38,
                  backgroundColor: '#E11D48',
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: '#E11D48',
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.35,
                  shadowRadius: 12,
                  elevation: 10,
                }}
              >
                <Ionicons
                  name="call"
                  size={34}
                  color="#FFFFFF"
                  style={{ transform: [{ rotate: '135deg' }] }}
                />
              </View>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#E11D48', marginTop: 8 }}>
                {isBangla ? 'কল শেষ করুন' : 'End Call'}
              </Text>
            </TouchableOpacity>

            {/* Speaker Button */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setIsSpeaker(!isSpeaker)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={{ alignItems: 'center' }}
            >
              <View
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 30,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 8,
                  backgroundColor: isSpeaker ? '#EFF6FF' : '#F1F5F9',
                  borderWidth: 1,
                  borderColor: isSpeaker ? '#BFDBFE' : '#E2E8F0',
                }}
              >
                <Ionicons
                  name={isSpeaker ? 'volume-high' : 'volume-mute'}
                  size={24}
                  color={isSpeaker ? '#2563EB' : '#334155'}
                />
              </View>
              <Text style={{ fontSize: 12, fontWeight: '700', color: isSpeaker ? '#1D4ED8' : '#475569' }}>
                {isSpeaker
                  ? isBangla
                    ? 'স্পিকার'
                    : 'Speaker'
                  : isBangla
                  ? 'ইয়ারপিস'
                  : 'Earpiece'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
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
  pulseCircle: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
  },
});
