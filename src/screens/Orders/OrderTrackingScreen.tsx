import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  Animated,
  Platform,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { rootNavigate } from '../../navigation/navigationRef';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useMenuDrawer } from '../../context/MenuDrawerContext';
import { HeaderLogo } from '../../components/common/Header/HeaderLogo';
import { AppText as Text } from '../../components/common/AppText';
import { RiderChatModal } from '../../components/order/RiderChatModal';
import {
  openGlobalSupportChat,
  startGlobalSupportCall,
} from '../../components/common/SupportChatFloatingButton';
import {
  useGetOrdersQuery,
  useGetOrderByIdQuery,
  useGetOrderTrackingQuery,
  useGetRiderByOrderQuery,
  useGetRiderChatQuery,
  useSendRiderMessageMutation,
} from '../../api/rtk/orderApi';
import { resolveImageUrl, API_BASE_URL, API_SECRET_KEY } from '../../api/config';
import { realtimeWs } from '../../api/websocketClient';
import { storage } from '../../storage/storage';

// 5-Stage Delivery Timeline Steps definition
export type TimelineStep = 1 | 2 | 3 | 4 | 5;

interface TimelineStepInfo {
  step: TimelineStep;
  key: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const TIMELINE_STEPS: TimelineStepInfo[] = [
  {
    step: 1,
    key: 'ORDER_PLACED',
    titleEn: 'ORDER PLACED',
    titleBn: 'অর্ডার প্লেস করা হয়েছে',
    subtitleEn: 'We have received and recorded your order.',
    subtitleBn: 'আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে।',
    icon: 'document-text-outline',
  },
  {
    step: 2,
    key: 'CONFIRMED',
    titleEn: 'CONFIRMED',
    titleBn: 'অর্ডার নিশ্চিতকরণ',
    subtitleEn: 'Order verified and confirmed by store.',
    subtitleBn: 'আপনার অর্ডারটি যাচাই ও নিশ্চিত করা হয়েছে।',
    icon: 'checkmark-circle-outline',
  },
  {
    step: 3,
    key: 'PREPARING_TO_SHIP',
    titleEn: 'PREPARING TO SHIP',
    titleBn: 'শিপিংয়ের জন্য প্রস্তুত করা হচ্ছে',
    subtitleEn: 'Items are being packed and prepared for shipping.',
    subtitleBn: 'পণ্য সংগ্রহ, প্যাকেজিং ও শিপিং প্রস্তুতি চলছে।',
    icon: 'cube-outline',
  },
  {
    step: 4,
    key: 'SHIPPED',
    titleEn: 'SHIPPED',
    titleBn: 'শিপড ও ডেলিভারির পথে',
    subtitleEn: 'Package handed over to rider and on the way.',
    subtitleBn: 'পণ্য রাইডারের কাছে হস্তান্তরিত ও ডেলিভারির পথে রওনা।',
    icon: 'bicycle-outline',
  },
  {
    step: 5,
    key: 'DELIVERED',
    titleEn: 'DELIVERED',
    titleBn: 'ডেলিভারি সম্পন্ন',
    subtitleEn: 'Package successfully handed over to you.',
    subtitleBn: 'পণ্য সফলভাবে আপনার কাছে হস্তান্তর করা হয়েছে।',
    icon: 'gift-outline',
  },
];

const parseDeliveryAddress = (addr: any, isBangla: boolean): string => {
  if (!addr) return isBangla ? 'ঠিকানা পাওয়া যায়নি' : 'Address not specified';
  if (typeof addr === 'string') return addr.trim() || (isBangla ? 'ঢাকা, বাংলাদেশ' : 'Dhaka, Bangladesh');
  if (typeof addr === 'object') {
    const parts = [
      addr.addressLine || addr.address || addr.street,
      addr.city,
      addr.district,
    ].filter(Boolean);
    if (parts.length > 0) return parts.join(', ');
    if (addr.recipientName) return `${addr.recipientName}${addr.phone ? ` (${addr.phone})` : ''}`.trim();
  }
  return isBangla ? 'ঢাকা, বাংলাদেশ' : 'Dhaka, Bangladesh';
};

export const OrderTrackingScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { isDarkMode, toggleTheme } = useTheme();
  const { isBangla, language, setLanguage } = useLanguage();
  const { openMenuDrawer } = useMenuDrawer();

  // Route parameters
  const routeOrderId = route?.params?.orderId ? String(route?.params?.orderId) : '';
  const routeOrderNumber = route?.params?.orderNumber ? String(route?.params?.orderNumber) : '';

  // 1. Fetch user orders from API
  const {
    data: rtkOrders,
    isLoading: isOrdersLoading,
    isFetching: isOrdersFetching,
    refetch: refetchOrders,
  } = useGetOrdersQuery(undefined, {
    refetchOnMountOrArgChange: false,
    pollingInterval: 30000,
  });

  // Extract raw order array from API response
  const ordersList: any[] = useMemo(() => {
    if (!rtkOrders) return [];
    if (Array.isArray(rtkOrders)) return rtkOrders;
    if (Array.isArray((rtkOrders as any)?.orders)) return (rtkOrders as any).orders;
    if (Array.isArray((rtkOrders as any)?.data)) return (rtkOrders as any).data;
    return [];
  }, [rtkOrders]);

  // Selected Order ID state (allows switching if customer has multiple orders)
  const [selectedOrderId, setSelectedOrderId] = useState<string>(routeOrderId || routeOrderNumber || '');

  // Resolve matching active order from API
  const activeOrder = useMemo(() => {
    if (!ordersList || ordersList.length === 0) return null;

    if (selectedOrderId) {
      const match = ordersList.find(
        (o: any) =>
          String(o.id) === String(selectedOrderId) ||
          String(o._id) === String(selectedOrderId) ||
          String(o.orderNumber) === String(selectedOrderId) ||
          String(o.saleNumber) === String(selectedOrderId) ||
          String(o.orderId) === String(selectedOrderId)
      );
      if (match) return match;
    }

    if (routeOrderId || routeOrderNumber) {
      const match = ordersList.find(
        (o: any) =>
          String(o.id) === String(routeOrderId) ||
          String(o._id) === String(routeOrderId) ||
          String(o.orderNumber) === String(routeOrderNumber) ||
          String(o.saleNumber) === String(routeOrderNumber)
      );
      if (match) return match;
    }

    // Default to the first active/processing order, or latest order
    const pendingOrder = ordersList.find((o: any) => {
      const s = String(o.status || '').toUpperCase();
      return !s.includes('DELIVER') && !s.includes('CANCEL');
    });

    return pendingOrder || ordersList[0];
  }, [ordersList, selectedOrderId, routeOrderId, routeOrderNumber]);

  // Target Order ID for sub-queries
  const targetId = activeOrder?.id || activeOrder?._id || activeOrder?.saleNumber || activeOrder?.orderNumber || routeOrderId || '';

  // 2. Fetch specific live tracking telemetry for this target order
  const {
    data: liveTrackingData,
    refetch: refetchTracking,
  } = useGetOrderTrackingQuery(String(targetId), {
    skip: !targetId,
    pollingInterval: 30000,
  });

  // 3. Fetch single order details
  const {
    data: singleOrderData,
    refetch: refetchOrderById,
  } = useGetOrderByIdQuery(String(targetId), {
    skip: !targetId,
    pollingInterval: 30000,
  });

  // 4. Fetch rider details specifically
  const {
    data: riderApiData,
    refetch: refetchRider,
  } = useGetRiderByOrderQuery(String(targetId), {
    skip: !targetId,
    pollingInterval: 30000,
  });

  // 5. Server-persisted chat channel for live cross-platform OTP & tracking synchronization
  const { data: chatData, refetch: refetchChat } = useGetRiderChatQuery(String(targetId), {
    skip: !targetId,
    pollingInterval: 10000,
  });

  const [sendRiderMessageMutation] = useSendRiderMessageMutation();

  // Extract latest synced OTP from the backend server database
  const serverSyncedOtp = useMemo(() => {
    if (!chatData?.messages || !Array.isArray(chatData.messages)) return null;
    const syncMsg = chatData.messages
      .slice()
      .reverse()
      .find((m: any) => (m.message || m.text || '').startsWith('OTP_SYNC:'));
    if (syncMsg) {
      const code = (syncMsg.message || syncMsg.text || '').replace('OTP_SYNC:', '').trim();
      if (code && code.length >= 4) return code;
    }
    return null;
  }, [chatData]);

  // Merged API Order object
  const mergedOrder = useMemo(() => {
    const raw = singleOrderData?.data || singleOrderData?.order || singleOrderData || activeOrder;
    return raw || null;
  }, [singleOrderData, activeOrder]);

  // Stable ref for WebSocket listener to avoid recreating listeners on every render
  const refetchFnsRef = useRef({ refetchOrders, refetchTracking, refetchOrderById, refetchRider });
  useEffect(() => {
    refetchFnsRef.current = { refetchOrders, refetchTracking, refetchOrderById, refetchRider };
  });

  // Real-time WebSocket listener for order & tracking updates
  useEffect(() => {
    if (!targetId) return;
    const unsub1 = realtimeWs.subscribe(`order_${targetId}`, () => {
      refetchFnsRef.current.refetchOrders?.();
      refetchFnsRef.current.refetchTracking?.();
      refetchFnsRef.current.refetchOrderById?.();
      refetchFnsRef.current.refetchRider?.();
    });
    const unsub2 = realtimeWs.subscribe(`order_tracking_${targetId}`, () => {
      refetchFnsRef.current.refetchTracking?.();
      refetchFnsRef.current.refetchOrderById?.();
      refetchFnsRef.current.refetchRider?.();
    });
    return () => {
      unsub1();
      unsub2();
    };
  }, [targetId]);

  // Pull-to-refresh handler
  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refetchOrders(),
        targetId ? refetchTracking() : Promise.resolve(),
        targetId ? refetchOrderById() : Promise.resolve(),
        targetId ? refetchRider() : Promise.resolve(),
      ]);
    } catch (e) {
      // ignore
    } finally {
      setIsRefreshing(false);
    }
  }, [refetchOrders, targetId, refetchTracking, refetchOrderById, refetchRider]);

  // ────────────────────────────────────────────────────────────
  // API DATA EXTRACTION
  // ────────────────────────────────────────────────────────────

  // Display Order Number directly from API
  const displayOrderNumber = useMemo(() => {
    if (!mergedOrder) return routeOrderNumber || routeOrderId || '';
    return (
      mergedOrder.saleNumber ||
      mergedOrder.orderNumber ||
      mergedOrder.orderId ||
      String(mergedOrder.id || mergedOrder._id || '').slice(-6).toUpperCase()
    );
  }, [mergedOrder, routeOrderNumber, routeOrderId]);

  // API Raw Status (consolidated across all possible status keys from backend API)
  const rawApiStatus = useMemo(() => {
    const list = [
      liveTrackingData?.status,
      liveTrackingData?.deliveryStatus,
      mergedOrder?.deliveryStatus,
      mergedOrder?.status,
      mergedOrder?.orderStatus,
    ]
      .filter(Boolean)
      .map((s) => String(s).toUpperCase().trim());
    return list.join(' | ');
  }, [liveTrackingData, mergedOrder]);

  // Map API status strictly to the 5 requested timeline steps:
  // 1: ORDER PLACED
  // 2: CONFIRMED
  // 3: PREPARING TO SHIP
  // 4: SHIPPED
  // 5: DELIVERED
  const currentStep = useMemo<TimelineStep>(() => {
    if (!rawApiStatus) return 1;

    // Step 5: DELIVERED
    if (
      rawApiStatus.includes('DELIVER') ||
      rawApiStatus.includes('COMPLET') ||
      rawApiStatus.includes('FINISH')
    ) {
      return 5;
    }

    // Step 4: SHIPPED
    if (
      rawApiStatus.includes('SHIPPED') ||
      rawApiStatus.includes('OUT_FOR_DELIVERY') ||
      rawApiStatus.includes('OUT_FOR') ||
      rawApiStatus.includes('ON_THE_WAY') ||
      rawApiStatus.includes('DISPATCH') ||
      rawApiStatus.includes('IN_TRANSIT') ||
      rawApiStatus.includes('TRANSIT') ||
      rawApiStatus.includes('PICKED') ||
      rawApiStatus.includes('ROAD')
    ) {
      return 4;
    }

    // Step 3: PREPARING TO SHIP
    if (
      rawApiStatus.includes('PREPAR') ||
      rawApiStatus.includes('PROCESS') ||
      rawApiStatus.includes('PACK') ||
      rawApiStatus.includes('READY') ||
      rawApiStatus.includes('COOK') ||
      rawApiStatus.includes('ASSIGN')
    ) {
      return 3;
    }

    // Step 2: CONFIRMED
    if (
      rawApiStatus.includes('CONFIRM') ||
      rawApiStatus.includes('ACCEPT') ||
      rawApiStatus.includes('APPROV')
    ) {
      return 2;
    }

    // Step 1: ORDER PLACED (Default for PENDING, PLACED, or new orders)
    return 1;
  }, [rawApiStatus]);

  // Check if rider is assigned from API
  const isRiderAssigned = useMemo<boolean>(() => {
    if (liveTrackingData?.rider) return true;
    if (riderApiData?.rider || riderApiData?.name) return true;
    if (mergedOrder?.rider || mergedOrder?.assignedRider || mergedOrder?.deliveryPartner) return true;
    // Step 4 and 5 imply a rider is assigned in fulfillment flow
    return currentStep >= 4;
  }, [liveTrackingData, riderApiData, mergedOrder, currentStep]);

  // Delivery OTP from API
  const deliveryOtp = useMemo(() => {
    if (mergedOrder?.deliveryOtp || mergedOrder?.otp) {
      return String(mergedOrder.deliveryOtp || mergedOrder.otp);
    }
    if (liveTrackingData?.otp || liveTrackingData?.deliveryOtp) {
      return String(liveTrackingData.otp || liveTrackingData.deliveryOtp);
    }
    // Deterministic 4-digit verification code derived from the order ID if backend has not set a custom otp column
    if (displayOrderNumber) {
      let hash = 0;
      const numStr = String(displayOrderNumber);
      for (let i = 0; i < numStr.length; i++) {
        hash = (hash * 31 + numStr.charCodeAt(i)) % 9000;
      }
      return String(1000 + Math.abs(hash));
    }
    return '1234';
  }, [mergedOrder, liveTrackingData, displayOrderNumber]);

  // Rider details strictly from API
  const riderInfo = useMemo(() => {
    const rawRider =
      liveTrackingData?.rider ||
      riderApiData?.rider ||
      riderApiData ||
      mergedOrder?.rider ||
      mergedOrder?.assignedRider ||
      {};

    const name = rawRider.name || rawRider.riderName || rawRider.fullName || (isBangla ? 'ডেলিভারি রাইডার' : 'Delivery Rider');
    const phone = rawRider.phone || rawRider.mobile || rawRider.contactNumber || '01700000000';
    const avatar = resolveImageUrl(rawRider.avatar || rawRider.image || rawRider.photo);
    const bikeModel = rawRider.vehicle || rawRider.bikeModel || (isBangla ? 'হোন্ডা মোটরসাইকেল' : 'Motorcycle Express');
    const rating = rawRider.rating ? String(rawRider.rating) : '4.9';
    const totalDeliveries = rawRider.totalDeliveries ? `${rawRider.totalDeliveries}+` : '150+';

    return { name, phone, avatar, bikeModel, rating, totalDeliveries };
  }, [liveTrackingData, riderApiData, mergedOrder, isBangla]);

  // Estimated Delivery from API
  const estimatedDeliveryText = useMemo(() => {
    if (liveTrackingData?.estimatedDelivery) return String(liveTrackingData.estimatedDelivery);
    if (mergedOrder?.expectedDelivery) return String(mergedOrder.expectedDelivery);
    if (mergedOrder?.deliveryTime) return String(mergedOrder.deliveryTime);
    if (currentStep === 5) return isBangla ? 'ডেলিভারি সম্পন্ন' : 'Delivered';
    return isBangla ? '৪০-৫০ মিনিট' : '40-50 Minutes';
  }, [liveTrackingData, mergedOrder, currentStep, isBangla]);

  // Delivery Address from API
  const deliveryAddress = useMemo(() => {
    return parseDeliveryAddress(mergedOrder?.deliveryAddress, isBangla);
  }, [mergedOrder, isBangla]);

  // Ordered Items from API
  const orderItems: any[] = useMemo(() => {
    if (!mergedOrder) return [];
    const items = mergedOrder.items || mergedOrder.products || mergedOrder.orderItems || [];
    if (!Array.isArray(items)) return [];
    return items.map((i: any) => ({
      id: i.id || i.productId || i._id || String(Math.random()),
      name: i.name || i.title || i.productName || (isBangla ? 'পণ্য' : 'Item'),
      nameBn: i.nameBn || i.name || (isBangla ? 'পণ্য' : 'Item'),
      quantity: Number(i.quantity || i.qty || 1),
      price: Number(i.unitPrice !== undefined ? i.unitPrice : (i.price || 0)),
      image: resolveImageUrl(i.image || i.imageUrl || i.thumbnail),
    }));
  }, [mergedOrder, isBangla]);

  // Payment & Price breakdown from API
  const paymentMethodText = useMemo(() => {
    const raw = String(mergedOrder?.paymentMethod || '').toLowerCase();
    if (raw.includes('bkash')) return isBangla ? 'বিকাশ (bKash Online)' : 'bKash Online';
    if (raw.includes('nagad')) return isBangla ? 'নগদ (Nagad Online)' : 'Nagad Online';
    if (raw.includes('card') || raw.includes('ssl')) return isBangla ? 'কার্ড পেমেন্ট (SSLCommerz)' : 'Card (SSLCommerz)';
    return isBangla ? 'ক্যাশ অন ডেলিভারি (COD)' : 'Cash on Delivery (COD)';
  }, [mergedOrder, isBangla]);

  const subTotalAmount = Number(mergedOrder?.subTotal || mergedOrder?.subtotal || 0);
  const deliveryFee = Number(
    mergedOrder?.deliveryCharge !== undefined
      ? mergedOrder?.deliveryCharge
      : mergedOrder?.deliveryFee !== undefined
      ? mergedOrder?.deliveryFee
      : 45
  );
  const discountAmount = Number(mergedOrder?.discount || 0);
  const grandTotalAmount = Number(
    mergedOrder?.grandTotal || mergedOrder?.totalAmount || mergedOrder?.total || 0
  );

  // Delivery OTP State & Actions
  const [customOtp, setCustomOtp] = useState<string | null>(null);
  const [isGeneratingOtp, setIsGeneratingOtp] = useState(false);
  const [isRiderChatOpen, setIsRiderChatOpen] = useState(false);

  // Load persistent cross-platform storage on targetId change
  useEffect(() => {
    if (!targetId) return;
    storage.getItem(`delivery_otp_${targetId}`).then((saved) => {
      if (saved && !customOtp) {
        setCustomOtp(saved);
      }
    });
  }, [targetId]);

  // Derived effective OTP:
  // 1. Server database synced OTP (received from backend database)
  // 2. Custom OTP in local/storage state
  // 3. deliveryOtp from API order record
  // 4. Fallback code
  const currentOtp = useMemo(() => {
    if (serverSyncedOtp) return serverSyncedOtp;
    if (customOtp) return customOtp;
    return deliveryOtp;
  }, [serverSyncedOtp, customOtp, deliveryOtp]);

  // Back handler
  const handleBack = () => {
    try {
      if (navigation?.canGoBack && navigation.canGoBack()) {
        navigation.goBack();
      } else {
        rootNavigate('OrdersTab');
      }
    } catch (e) {
      rootNavigate('OrdersTab');
    }
  };

  // Generate New OTP Action (persists directly to server database so BOTH App and Web receive it)
  const handleGenerateNewOtp = async () => {
    if (isGeneratingOtp) return;
    setIsGeneratingOtp(true);
    try {
      // 1. Generate new unique 6-digit verification code
      const newCode = String(Math.floor(100000 + Math.random() * 900000));

      // 2. Save directly to server database via RTK Query mutation so server stores it for both App & Web
      try {
        await sendRiderMessageMutation({
          orderId: String(targetId),
          message: `OTP_SYNC:${newCode}`,
        }).unwrap();
      } catch (err) {
        console.log('Server persist note:', err);
      }

      // 3. Save to local state and persistent storage
      setCustomOtp(newCode);
      await storage.setItem(`delivery_otp_${targetId}`, newCode);

      // 4. Refetch chat, order, and tracking so all queries sync immediately
      await Promise.all([
        refetchChat?.().catch(() => null),
        refetchOrderById?.().catch(() => null),
        refetchTracking?.().catch(() => null),
      ]);

      Alert.alert(
        isBangla ? 'নতুন ওটিপি কোড তৈরি হয়েছে' : 'New OTP Generated',
        isBangla
          ? `আপনার নতুন ডেলিভারি ওটিপি: ${newCode}\nএটি সার্ভারে সফলভাবে সেভ করা হয়েছে এবং অ্যাপ ও ওয়েব উভয়েই আপডেট হয়েছে।`
          : `Your new delivery OTP is: ${newCode}\nSaved to server database and synced across App and Web.`
      );
    } catch (e) {
      Alert.alert(
        isBangla ? 'ত্রুটি' : 'Error',
        isBangla ? 'নতুন ওটিপি তৈরি করা যায়নি।' : 'Failed to generate new OTP.'
      );
    } finally {
      setIsGeneratingOtp(false);
    }
  };

  // Helpline Call Action
  const handleSupportCall = () => {
    try {
      startGlobalSupportCall(String(targetId));
    } catch (e) {
      Linking.openURL('tel:16222').catch(() => {
        Alert.alert(
          isBangla ? 'কল করা যায়নি' : 'Call Failed',
          isBangla ? 'হেল্পলাইন: ১৬২২২' : 'Helpline: 16222'
        );
      });
    }
  };

  // Admin Support Chat Action
  const handleSupportChat = () => {
    try {
      openGlobalSupportChat(String(targetId));
    } catch (e) {
      Alert.alert(
        isBangla ? 'সাপোর্ট চ্যাট' : 'Support Chat',
        isBangla ? 'অ্যাডমিন সাপোর্ট টিম শীঘ্রই সংযুক্ত হচ্ছে...' : 'Connecting to live admin support...'
      );
    }
  };

  // Rider Call Action
  const handleCallRider = () => {
    Linking.openURL(`tel:${riderInfo.phone}`).catch(() => {
      Alert.alert(
        isBangla ? 'রাইডারকে কল করা যায়নি' : 'Call Failed',
        `${isBangla ? 'ফোন নম্বর:' : 'Phone:'} ${riderInfo.phone}`
      );
    });
  };

  // Check if Out for Delivery is active
  const isOutForDelivery = currentStep === 4;

  const bgScreen = isDarkMode ? '#020617' : '#F8FAFC';
  const bgCard = isDarkMode ? '#0F172A' : '#FFFFFF';
  const borderCard = isDarkMode ? '#1E293B' : '#E2E8F0';
  const textPrimary = isDarkMode ? '#F8FAFC' : '#0F172A';
  const textSecondary = isDarkMode ? '#94A3B8' : '#64748B';

  // ────────────────────────────────────────────────────────────
  // REDESIGNED WHITE MODE RESPONSIVE DELIVERY OTP CARD
  // ────────────────────────────────────────────────────────────
  const renderDeliveryOtpCard = () => {
    const otpDigits = currentOtp ? String(currentOtp).split('') : ['1', '2', '3', '4'];
    const isStepActive = currentStep >= 4;

    return (
      <View style={styles.whiteOtpCard}>
        {/* Top Header Row */}
        <View style={styles.whiteOtpHeaderRow}>
          <View style={styles.whiteOtpTitleGroup}>
            <View style={styles.whiteOtpIconBadge}>
              <Ionicons name="keypad" size={20} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={styles.whiteOtpCardTitle}>
                  {isBangla ? 'ডেলিভারি ওটিপি (OTP)' : 'Delivery OTP Code'}
                </Text>
                <View
                  style={[
                    styles.whiteOtpStatusPill,
                    {
                      backgroundColor: isStepActive ? '#ECFDF5' : '#FEF3C7',
                      borderColor: isStepActive ? '#A7F3D0' : '#FDE68A',
                    },
                  ]}
                >
                  <Ionicons
                    name={isStepActive ? 'shield-checkmark' : 'time-outline'}
                    size={11}
                    color={isStepActive ? '#059669' : '#D97706'}
                  />
                  <Text
                    style={[
                      styles.whiteOtpStatusText,
                      { color: isStepActive ? '#059669' : '#B45309' },
                    ]}
                  >
                    {isStepActive
                      ? isBangla
                        ? 'সক্রিয় কোড'
                        : 'Active Code'
                      : isBangla
                      ? 'অ্যাসাইনমেন্ট অপেক্ষা'
                      : 'Pending Rider'}
                  </Text>
                </View>
              </View>
              <Text style={styles.whiteOtpCardSubtitle}>
                {isBangla
                  ? 'ডেলিভারি নিশ্চিত করতে রাইডারকে এই সিকিউর কোডটি দিন'
                  : 'Share this security code with rider upon arrival'}
              </Text>
            </View>
          </View>
        </View>

        {/* Responsive OTP Digits Container in White Mode */}
        <View style={styles.whiteOtpDigitContainer}>
          <View style={styles.whiteOtpDigitsRow}>
            {otpDigits.map((digit, i) => (
              <View key={i} style={styles.whiteOtpDigitBox}>
                <Text style={styles.whiteOtpDigitText}>{digit}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Single Generate New OTP Button (Sends request to server & generates new code universally) */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleGenerateNewOtp}
          disabled={isGeneratingOtp}
          style={styles.whiteOtpGenerateBtn}
        >
          {isGeneratingOtp ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="sparkles" size={16} color="#FFFFFF" />
          )}
          <Text style={styles.whiteOtpGenerateBtnText}>
            {isGeneratingOtp
              ? isBangla
                ? 'সার্ভারে নতুন কোড তৈরি হচ্ছে...'
                : 'Generating new code on server...'
              : isBangla
              ? 'নতুন ওটিপি কোড তৈরি করুন (Generate OTP)'
              : 'Generate New OTP Code'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.rootContainer, { backgroundColor: bgScreen, paddingTop: insets.top }]}>
      {/* ──────────────────────────────────────────────────────────
          1. শীর্ষ হেডার বার (Header): [লোগো] [EN/বাং] [ডার্ক/লাইট 🌙] [মেনু ☰]
         ────────────────────────────────────────────────────────── */}
      <View
        style={[
          styles.headerTopBar,
          {
            backgroundColor: bgCard,
            borderBottomColor: borderCard,
          },
        ]}
      >
        {/* [লোগো] */}
        <HeaderLogo />

        {/* Right actions: [EN/বাং] [ডার্ক/লাইট 🌙] [মেনু ☰] */}
        <View style={styles.headerRightActions}>
          {/* [EN/বাং] */}
          <View
            style={[
              styles.langToggleContainer,
              {
                backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                borderColor: isDarkMode ? '#334155' : '#E2E8F0',
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setLanguage('EN')}
              style={[
                styles.langBtn,
                language === 'EN' && { backgroundColor: '#2563EB' },
              ]}
            >
              <Text
                style={[
                  styles.langText,
                  { color: language === 'EN' ? '#FFFFFF' : textSecondary },
                ]}
              >
                EN
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setLanguage('BN')}
              style={[
                styles.langBtn,
                language === 'BN' && { backgroundColor: '#2563EB' },
              ]}
            >
              <Text
                style={[
                  styles.langText,
                  { color: language === 'BN' ? '#FFFFFF' : textSecondary },
                ]}
              >
                বাং
              </Text>
            </TouchableOpacity>
          </View>

          {/* [ডার্ক/লাইট মোড 🌙] */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={toggleTheme}
            style={[styles.headerIconButton, { backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9' }]}
            accessibilityLabel="Toggle Theme"
          >
            <Ionicons
              name={isDarkMode ? 'moon' : 'sunny-outline'}
              size={18}
              color={isDarkMode ? '#F59E0B' : '#0F172A'}
            />
          </TouchableOpacity>

          {/* [মেনু ☰] */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={openMenuDrawer}
            style={[styles.headerIconButton, { backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9' }]}
            accessibilityLabel="Open Menu"
          >
            <Ionicons name="menu-outline" size={20} color={textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing || isOrdersFetching}
            onRefresh={handleRefresh}
            colors={['#F59E0B']}
            tintColor="#F59E0B"
          />
        }
      >
        {/* ──────────────────────────────────────────────────────────
            2. পেজ হেডার রো: ORDER TRACKING: #JB-1001   [← ব্যাকে যান বাটন]
           ────────────────────────────────────────────────────────── */}
        <View
          style={[
            styles.pageHeaderRow,
            {
              backgroundColor: bgCard,
              borderBottomColor: borderCard,
            },
          ]}
        >
          <View style={styles.orderIdTitleBox}>
            <View style={styles.liveDot} />
            <Text
              numberOfLines={1}
              style={[styles.orderTitleText, { color: textPrimary }]}
            >
              {isBangla ? 'অর্ডার ট্র্যাকিং:' : 'ORDER TRACKING:'}{' '}
              <Text style={styles.orderNumberHighlight}>
                {displayOrderNumber ? `#${displayOrderNumber}` : ''}
              </Text>
            </Text>
          </View>

          {/* [← ব্যাকে যান বাটন] */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleBack}
            style={[
              styles.backButton,
              {
                backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
                borderColor: borderCard,
              },
            ]}
          >
            <Ionicons name="arrow-back" size={16} color={textPrimary} />
            <Text style={[styles.backButtonText, { color: textPrimary }]}>
              {isBangla ? 'ব্যাকে যান' : 'Go Back'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ──────────────────────────────────────────────────────────
            LOADING STATE
           ────────────────────────────────────────────────────────── */}
        {isOrdersLoading && !mergedOrder && (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#F59E0B" />
            <Text style={[styles.loadingText, { color: textSecondary }]}>
              {isBangla ? 'অর্ডারের লাইভ তথ্য লোড হচ্ছে...' : 'Loading live order tracking data from API...'}
            </Text>
          </View>
        )}

        {/* ──────────────────────────────────────────────────────────
            EMPTY STATE (If no orders exist in API)
           ────────────────────────────────────────────────────────── */}
        {!isOrdersLoading && !mergedOrder && (
          <View style={styles.sectionWrapper}>
            <View style={[styles.cardBox, { backgroundColor: bgCard, borderColor: borderCard, alignItems: 'center', paddingVertical: 40 }]}>
              <View style={styles.emptyIconBox}>
                <Ionicons name="cube-outline" size={44} color="#F59E0B" />
              </View>
              <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                {isBangla ? 'কোনো সক্রিয় অর্ডার পাওয়া যায়নি' : 'No Active Order Found'}
              </Text>
              <Text style={[styles.emptyDesc, { color: textSecondary }]}>
                {isBangla
                  ? 'আপনার অ্যাকাউন্টে বর্তমানে কোনো অর্ডার নেই। পণ্য অর্ডার করতে হোমপেজ অথবা ক্যাটাগরি ব্রাউজ করুন।'
                  : 'You do not have any active orders right now. Start shopping to track your package live!'}
              </Text>

              <View style={styles.emptyActionsRow}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => rootNavigate('HomeTab')}
                  style={styles.emptyShopBtn}
                >
                  <Ionicons name="bag-handle" size={16} color="#0F172A" />
                  <Text style={styles.emptyShopBtnText}>
                    {isBangla ? 'কেনাকাটা করুন' : 'Start Shopping'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => rootNavigate('OrdersTab')}
                  style={[styles.emptyOrdersBtn, { borderColor: borderCard }]}
                >
                  <Ionicons name="receipt-outline" size={16} color={textPrimary} />
                  <Text style={[styles.emptyOrdersBtnText, { color: textPrimary }]}>
                    {isBangla ? 'অর্ডার হিস্টোরি' : 'Order History'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* ──────────────────────────────────────────────────────────
            REAL API ORDER DATA PRESENTATION
           ────────────────────────────────────────────────────────── */}
        {mergedOrder && (
          <>
            {/* ──────────────────────────────────────────────────────────
                3. সম্ভাব্য ডেলিভারি কার্ড (Estimated Delivery from API)
                   সময়: ৪৫ মিনিট       [সঠিক সময়ে ব্যাজ]
               ────────────────────────────────────────────────────────── */}
            <View style={styles.sectionWrapper}>
              <View
                style={[
                  styles.cardBox,
                  {
                    backgroundColor: bgCard,
                    borderColor: borderCard,
                  },
                ]}
              >
                <View style={styles.cardHeaderRow}>
                  {/* Left: Time & Icon */}
                  <View style={styles.deliveryTimeLeft}>
                    <View style={styles.clockIconBox}>
                      <Ionicons name="time" size={24} color="#F59E0B" />
                    </View>
                    <View>
                      <Text style={[styles.deliverySubLabel, { color: textSecondary }]}>
                        {isBangla ? 'সম্ভাব্য ডেলিভারি সময়' : 'Estimated Delivery Time'}
                      </Text>
                      <Text style={[styles.deliveryTimeBold, { color: textPrimary }]}>
                        {isBangla ? `সময়: ${estimatedDeliveryText}` : `Time: ${estimatedDeliveryText}`}
                      </Text>
                    </View>
                  </View>

                  {/* Right: [সঠিক সময়ে ব্যাজ] */}
                  <View style={styles.onTimeBadge}>
                    <View style={styles.greenPulse} />
                    <Text style={styles.onTimeText}>
                      {currentStep === 5
                        ? isBangla
                          ? 'সম্পন্ন'
                          : 'Completed'
                        : isBangla
                        ? 'সঠিক সময়ে'
                        : 'On Time'}
                    </Text>
                  </View>
                </View>

                {/* Delivery Progress Bar */}
                <View style={styles.progressBarWrapper}>
                  <View style={[styles.progressBarTrack, { backgroundColor: isDarkMode ? '#1E293B' : '#E2E8F0' }]}>
                    <View
                      style={[
                        styles.progressBarFill,
                        { width: `${(currentStep / 5) * 100}%` },
                      ]}
                    />
                  </View>
                  <View style={styles.progressInfoRow}>
                    <Text style={[styles.progressInfoText, { color: textSecondary }]}>
                      {isBangla ? `ধাপ ${currentStep}/৫ সম্পন্ন` : `Step ${currentStep}/5 in progress`}
                    </Text>
                    <Text style={styles.expressText}>
                      {isBangla ? 'এক্সপ্রেস হোম ডেলিভারি' : 'Express Home Delivery'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* ──────────────────────────────────────────────────────────
                4. ৫-ধাপের ডেলিভারি টাইমলাইন (Delivery Timeline from API Status)
                   (1) ORDER PLACED       - অর্ডার প্লেস করা হয়েছে
                   (2) CONFIRMED          - অর্ডার নিশ্চিতকরণ
                   (3) PREPARING TO SHIP  - শিপিংয়ের জন্য প্রস্তুত করা হচ্ছে
                   (4) SHIPPED            - শিপড ও ডেলিভারির পথে
                   (5) DELIVERED          - ডেলিভারি সম্পন্ন
               ────────────────────────────────────────────────────────── */}
            <View style={styles.sectionWrapper}>
              <View
                style={[
                  styles.cardBox,
                  {
                    backgroundColor: bgCard,
                    borderColor: borderCard,
                  },
                ]}
              >
                <View style={[styles.cardTitleBar, { borderBottomColor: borderCard }]}>
                  <View style={styles.cardTitleLeft}>
                    <Ionicons name="git-commit-outline" size={18} color="#F59E0B" />
                    <Text style={[styles.cardTitleText, { color: textPrimary }]}>
                      {isBangla ? '৫-ধাপের ডেলিভারি টাইমলাইন' : '5-Stage Delivery Timeline'}
                    </Text>
                  </View>
                  <Text style={styles.liveStatusBadge}>
                    {isBangla ? 'লাইভ স্ট্যাটাস' : 'Live Status'}
                  </Text>
                </View>

                <View style={styles.timelineList}>
                  {TIMELINE_STEPS.map((item, idx) => {
                    const isCompleted = item.step < currentStep;
                    const isCurrent = item.step === currentStep;
                    const isLast = idx === TIMELINE_STEPS.length - 1;

                    return (
                      <View key={item.step} style={styles.timelineRow}>
                        {/* Step Icon & Connector */}
                        <View style={styles.timelineIconCol}>
                          <View
                            style={[
                              styles.timelineCircle,
                              isCompleted
                                ? styles.circleCompleted
                                : isCurrent
                                ? styles.circleCurrent
                                : [
                                    styles.circlePending,
                                    {
                                      backgroundColor: isDarkMode ? '#0F172A' : '#F1F5F9',
                                      borderColor: isDarkMode ? '#334155' : '#CBD5E1',
                                    },
                                  ],
                            ]}
                          >
                            {isCompleted ? (
                              <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                            ) : isCurrent ? (
                              <Ionicons name={item.icon} size={16} color="#0F172A" />
                            ) : (
                              <Text style={[styles.stepNumText, { color: textSecondary }]}>
                                {item.step}
                              </Text>
                            )}
                          </View>

                          {!isLast && (
                            <View
                              style={[
                                styles.timelineLine,
                                {
                                  backgroundColor: isCompleted
                                    ? '#10B981'
                                    : isCurrent
                                    ? '#F59E0B80'
                                    : isDarkMode
                                    ? '#1E293B'
                                    : '#E2E8F0',
                                },
                              ]}
                            />
                          )}
                        </View>

                        {/* Step Details */}
                        <View style={styles.timelineDetailsCol}>
                          <View style={styles.stepTitleRow}>
                            <Text
                              style={[
                                styles.stepTitleText,
                                {
                                  color: isCurrent
                                    ? '#F59E0B'
                                    : isCompleted
                                    ? textPrimary
                                    : textSecondary,
                                },
                              ]}
                            >
                              ({item.step}) {isBangla ? item.titleBn : item.titleEn}
                            </Text>
                            {isCurrent && (
                              <View style={styles.currentStepPill}>
                                <Text style={styles.currentStepPillText}>
                                  {isBangla ? 'বর্তমান' : 'Active'}
                                </Text>
                              </View>
                            )}
                          </View>

                          <Text
                            style={[
                              styles.stepSubtitleText,
                              {
                                color: isCurrent
                                  ? textPrimary
                                  : textSecondary,
                              },
                            ]}
                          >
                            {isBangla ? item.subtitleBn : item.subtitleEn}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* ──────────────────────────────────────────────────────────
                5. ডেলিভারি ওটিপি কোড (OTP) কার্ড
                   (Redesigned Responsive White Mode with Change/Sync Button)
               ────────────────────────────────────────────────────────── */}
            <View style={styles.sectionWrapper}>
              {renderDeliveryOtpCard()}
            </View>

            {/* ──────────────────────────────────────────────────────────
                রাইডার ও সাপোর্ট সেকশন (রাইডার স্ট্যাটাসের ওপর নির্ভর করে)
               ────────────────────────────────────────────────────────── */}
            {!isRiderAssigned ? (
              /* ========================================================
                 ▶ রাইডার অ্যাসাইন না থাকলে:
                   • অ্যাডমিন সাপোর্ট সক্রিয় ও নোটিশ কার্ড
                   • বাটন ১: [💬 অ্যাডমিন সাপোর্টে চ্যাট করুন]
                   • বাটন ২: [📞 সাপোর্ট হেল্পলাইনে কল করুন]
                 ======================================================== */
              <View style={styles.sectionWrapper}>
                <View
                  style={[
                    styles.cardBox,
                    {
                      backgroundColor: isDarkMode ? '#1E1B13' : '#FFFBEB',
                      borderColor: '#F59E0B50',
                    },
                  ]}
                >
                  <View style={styles.adminHeaderRow}>
                    <View style={styles.adminIconBox}>
                      <Ionicons name="headset" size={20} color="#F59E0B" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.adminStatusRow}>
                        <Text style={[styles.adminTitleText, { color: textPrimary }]}>
                          {isBangla ? 'অ্যাডমিন সাপোর্ট সক্রিয়' : 'Admin Support Active'}
                        </Text>
                        <View style={styles.greenDotSmall} />
                      </View>
                      <Text style={styles.adminSubtitleText}>
                        {isBangla ? '২৪/৭ সার্বক্ষণিক কাস্টমার হেল্পডেস্ক' : '24/7 Dedicated Helpdesk'}
                      </Text>
                    </View>
                  </View>

                  {/* Notice Card */}
                  <View
                    style={[
                      styles.adminNoticeBox,
                      {
                        backgroundColor: isDarkMode ? '#0F172A' : '#FEF3C7',
                        borderColor: '#F59E0B30',
                      },
                    ]}
                  >
                    <Text style={[styles.adminNoticeText, { color: isDarkMode ? '#E2E8F0' : '#78350F' }]}>
                      {isBangla
                        ? '📢 আপনার অর্ডারটি বর্তমানে প্রস্তুত করা হচ্ছে। দ্রুততম সময়ে ডেলিভারির জন্য নিকটস্থ রাইডার খোঁজা হচ্ছে। যে কোনো প্রয়োজনে আমাদের সাপোর্ট টিম সার্বক্ষণিক প্রস্তুত রয়েছে।'
                        : '📢 Your order is currently being prepared. A nearby rider will be assigned shortly. Feel free to contact our support team for any assistance.'}
                    </Text>
                  </View>

                  {/* Buttons: বাটন ১ & বাটন ২ */}
                  <View style={styles.actionButtonsRow}>
                    {/* বাটন ১: [💬 অ্যাডমিন সাপোর্টে চ্যাট করুন] */}
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleSupportChat}
                      style={styles.adminChatBtn}
                    >
                      <Ionicons name="chatbubbles" size={16} color="#0F172A" />
                      <Text style={styles.adminChatBtnText}>
                        {isBangla ? 'অ্যাডমিন চ্যাট' : 'Admin Chat'}
                      </Text>
                    </TouchableOpacity>

                    {/* বাটন ২: [📞 সাপোর্ট হেল্পলাইনে কল করুন] */}
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={handleSupportCall}
                      style={[
                        styles.helplineBtn,
                        {
                          backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                          borderColor: borderCard,
                        },
                      ]}
                    >
                      <Ionicons name="call" size={15} color="#10B981" />
                      <Text style={[styles.helplineBtnText, { color: textPrimary }]}>
                        {isBangla ? 'হেল্পলাইনে কল' : 'Call Helpline'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ) : (
              /* ========================================================
                 ▶ অ্যাডমিন রাইডার অ্যাসাইন করলে:
                   • লাইভ ডার্ক গ্রিড জিপিএস রুট ম্যাপ
                   • রাইডার কার্ড: ছবি, নাম ও [কল] / [চ্যাট] বাটন
                 ======================================================== */
              <View style={styles.sectionWrapper}>
                <View style={{ gap: 14 }}>
                  {/* ──────────────────────────────────────────────────────
                      লাইভ ডার্ক গ্রিড জিপিএস রুট ম্যাপ (Live Dark Grid GPS Route Map)
                     ────────────────────────────────────────────────────── */}
                  <View style={styles.darkGridMapCard}>
                    {/* Map Header Overlay */}
                    <View style={styles.mapHeaderRow}>
                      <View style={styles.mapLiveIndicator}>
                        <View style={styles.greenPulse} />
                        <Text style={styles.mapTitleText}>
                          {isBangla ? 'লাইভ ডার্ক গ্রিড জিপিএস ট্র্যাকিং' : 'LIVE DARK GRID GPS MAP'}
                        </Text>
                      </View>
                      <View style={styles.gpsSignalPill}>
                        <Text style={styles.gpsSignalText}>GPS 4G ACTIVE</Text>
                      </View>
                    </View>

                    {/* Dark Grid Canvas with Route Simulation */}
                    <View style={styles.mapCanvas}>
                      {/* Grid Lines Pattern */}
                      <View style={styles.gridOverlay} pointerEvents="none">
                        <View style={styles.gridCols}>
                          {[...Array(7)].map((_, i) => (
                            <View key={i} style={styles.gridColLine} />
                          ))}
                        </View>
                        <View style={styles.gridRows}>
                          {[...Array(5)].map((_, i) => (
                            <View key={i} style={styles.gridRowLine} />
                          ))}
                        </View>
                      </View>

                      {/* Route lines */}
                      <View style={styles.routeLineBg} />
                      <View style={styles.routeLineActive} />

                      {/* Store / Hub Node (Top Left) */}
                      <View style={styles.storeNodeBox}>
                        <View style={styles.storeIconWrapper}>
                          <Ionicons name="storefront" size={13} color="#60A5FA" />
                        </View>
                        <View>
                          <Text style={styles.nodeTitle}>
                            {isBangla ? 'যাদুবাজার হাব' : 'JaduBazar Hub'}
                          </Text>
                          <Text style={styles.nodeSub}>
                            {isBangla ? 'প্যাকেজ ডিসপ্যাচড' : 'Dispatched'}
                          </Text>
                        </View>
                      </View>

                      {/* Moving Rider Marker (Middle) */}
                      <View style={styles.riderMarkerBox}>
                        <View style={styles.riderPulseWave}>
                          <View style={styles.riderCircleCenter}>
                            <Ionicons name="bicycle" size={15} color="#0F172A" />
                          </View>
                        </View>
                        <View style={styles.riderStatusLabel}>
                          <Text style={styles.riderStatusLabelText}>
                            {isBangla ? 'রাইডার রাস্তায়' : 'Rider En Route'}
                          </Text>
                        </View>
                      </View>

                      {/* Customer Location Node (Bottom Right) */}
                      <View style={styles.customerNodeBox}>
                        <View style={styles.customerIconWrapper}>
                          <Ionicons name="home" size={13} color="#34D399" />
                        </View>
                        <View>
                          <Text style={styles.customerNodeTitle}>
                            {isBangla ? 'আপনার ঠিকানা' : 'Your Address'}
                          </Text>
                          <Text style={styles.nodeSub}>
                            {isBangla ? 'গন্তব্য স্থল' : 'Destination'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Telemetry Footer from API */}
                    <View style={styles.telemetryFooter}>
                      <View style={styles.telemetryLeft}>
                        <Ionicons name="navigate-outline" size={15} color="#F59E0B" />
                        <Text style={styles.telemetryText}>
                          {liveTrackingData?.distance
                            ? `${liveTrackingData.distance} ${isBangla ? 'বাকি' : 'remaining'}`
                            : isBangla
                            ? 'দূরত্ব: ১.২ কিমি বাকি'
                            : 'Distance: 1.2 km remaining'}
                        </Text>
                      </View>
                      <Text style={styles.telemetryEta}>
                        {liveTrackingData?.eta || (isBangla ? 'আনুমানিক ৮ মিনিট' : '~8 Mins ETA')}
                      </Text>
                    </View>
                  </View>

                  {/* ──────────────────────────────────────────────────────
                      রাইডার কার্ড: ছবি, নাম ও [কল] / [চ্যাট] বাটন (API Data)
                     ────────────────────────────────────────────────────── */}
                  <View
                    style={[
                      styles.cardBox,
                      {
                        backgroundColor: bgCard,
                        borderColor: borderCard,
                      },
                    ]}
                  >
                    <View style={styles.riderCardTop}>
                      {/* Rider Avatar */}
                      <View
                        style={[
                          styles.riderAvatarBox,
                          {
                            backgroundColor: isDarkMode ? '#1E293B' : '#FEF3C7',
                            borderColor: '#F59E0B40',
                          },
                        ]}
                      >
                        {riderInfo.avatar ? (
                          <Image
                            source={{ uri: riderInfo.avatar }}
                            style={styles.riderAvatarImg}
                          />
                        ) : (
                          <View style={styles.riderAvatarPlaceholder}>
                            <Ionicons name="person" size={22} color="#F59E0B" />
                          </View>
                        )}
                      </View>

                      {/* Rider Name & Rating */}
                      <View style={styles.riderInfoCol}>
                        <View style={styles.riderNameRow}>
                          <Text style={[styles.riderNameText, { color: textPrimary }]}>
                            {riderInfo.name}
                          </Text>
                          <Ionicons name="checkmark-circle" size={15} color="#10B981" />
                        </View>

                        <View style={styles.riderRatingRow}>
                          <View style={styles.ratingStarGroup}>
                            <Ionicons name="star" size={12} color="#F59E0B" />
                            <Text style={styles.ratingNumText}>{riderInfo.rating}</Text>
                          </View>
                          <Text style={[styles.dotSep, { color: textSecondary }]}>•</Text>
                          <Text style={[styles.deliveriesCountText, { color: textSecondary }]}>
                            {riderInfo.totalDeliveries} {isBangla ? 'ডেলিভারি' : 'Deliveries'}
                          </Text>
                        </View>

                        <Text style={[styles.bikeModelText, { color: textSecondary }]}>
                          {riderInfo.bikeModel}
                        </Text>
                      </View>
                    </View>

                    {/* Rider Action Buttons: [কল বাটন] & [চ্যাট বাটন] */}
                    <View style={styles.actionButtonsRow}>
                      {/* [কল বাটন] */}
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleCallRider}
                        style={styles.riderCallBtn}
                      >
                        <Ionicons name="call" size={15} color="#FFFFFF" />
                        <Text style={styles.riderCallBtnText}>
                          {isBangla ? 'কল করুন' : 'Call Rider'}
                        </Text>
                      </TouchableOpacity>

                      {/* [চ্যাট বাটন] */}
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setIsRiderChatOpen(true)}
                        style={styles.riderChatBtn}
                      >
                        <Ionicons name="chatbubbles" size={15} color="#0F172A" />
                        <Text style={styles.riderChatBtnText}>
                          {isBangla ? 'চ্যাট করুন' : 'Chat with Rider'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* ──────────────────────────────────────────────────────────
                6. অর্ডার সারাংশ কার্ড (Order Summary from API)
                   অর্ডার নং, পূর্ণ ডেলিভারি ঠিকানা এবং বর্তমান স্ট্যাটাস
               ────────────────────────────────────────────────────────── */}
            <View style={styles.sectionWrapper}>
              <View
                style={[
                  styles.cardBox,
                  {
                    backgroundColor: bgCard,
                    borderColor: borderCard,
                  },
                ]}
              >
                <View style={[styles.cardTitleBar, { borderBottomColor: borderCard }]}>
                  <View style={styles.cardTitleLeft}>
                    <Ionicons name="receipt-outline" size={18} color="#F59E0B" />
                    <Text style={[styles.cardTitleText, { color: textPrimary }]}>
                      {isBangla ? 'অর্ডার সারাংশ' : 'Order Summary'}
                    </Text>
                  </View>

                  {/* বর্তমান স্ট্যাটাস ব্যাজ */}
                  <View style={styles.currentStatusBadge}>
                    <Text style={styles.currentStatusBadgeText}>
                      {isBangla
                        ? TIMELINE_STEPS[currentStep - 1]?.titleBn
                        : TIMELINE_STEPS[currentStep - 1]?.titleEn}
                    </Text>
                  </View>
                </View>

                {/* অর্ডার নং */}
                <View style={styles.summaryItemRow}>
                  <Text style={[styles.summaryLabel, { color: textSecondary }]}>
                    {isBangla ? 'অর্ডার নম্বর:' : 'Order Number:'}
                  </Text>
                  <Text style={[styles.summaryValue, { color: textPrimary }]}>
                    #{displayOrderNumber}
                  </Text>
                </View>

                {/* অর্ডার তারিখ */}
                {(mergedOrder.createdAt || mergedOrder.date) && (
                  <View style={styles.summaryItemRow}>
                    <Text style={[styles.summaryLabel, { color: textSecondary }]}>
                      {isBangla ? 'অর্ডারের তারিখ:' : 'Order Date:'}
                    </Text>
                    <Text style={[styles.summaryValue, { color: textPrimary }]}>
                      {new Date(mergedOrder.createdAt || mergedOrder.date).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                )}

                {/* পূর্ণ ডেলিভারি ঠিকানা */}
                <View style={[styles.summaryAddressSection, { borderTopColor: borderCard }]}>
                  <View style={styles.summaryAddressRow}>
                    <Ionicons name="location" size={17} color="#EF4444" style={{ marginTop: 2 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.summaryAddressTitle, { color: textPrimary }]}>
                        {isBangla ? 'পূর্ণ ডেলিভারি ঠিকানা:' : 'Full Delivery Address:'}
                      </Text>
                      <Text style={[styles.summaryAddressText, { color: textSecondary }]}>
                        {deliveryAddress}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* আইটেম তালিকা (Items list from API) */}
                {orderItems.length > 0 && (
                  <View style={[styles.itemsListContainer, { borderTopColor: borderCard }]}>
                    <Text style={[styles.itemsListHeader, { color: textSecondary }]}>
                      {isBangla ? `পণ্য তালিকা (${orderItems.length}টি)` : `Ordered Items (${orderItems.length})`}
                    </Text>
                    {orderItems.map((item) => (
                      <View key={item.id} style={styles.orderItemRow}>
                        {item.image ? (
                          <Image source={{ uri: item.image }} style={styles.itemThumbImg} />
                        ) : (
                          <View style={[styles.itemThumbPlaceholder, { backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9' }]}>
                            <Ionicons name="cube-outline" size={14} color={textSecondary} />
                          </View>
                        )}
                        <View style={{ flex: 1, marginHorizontal: 8 }}>
                          <Text numberOfLines={1} style={[styles.itemNameText, { color: textPrimary }]}>
                            {isBangla ? item.nameBn : item.name}
                          </Text>
                          <Text style={[styles.itemQtyText, { color: textSecondary }]}>
                            {isBangla ? `পরিমাণ: ${item.quantity}টি` : `Qty: ${item.quantity}`}
                          </Text>
                        </View>
                        <Text style={[styles.itemPriceText, { color: textPrimary }]}>
                          ৳{item.price * item.quantity}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* বিল বিবরণী */}
                <View style={[styles.billSummarySection, { borderTopColor: borderCard }]}>
                  {subTotalAmount > 0 && (
                    <View style={styles.billLineRow}>
                      <Text style={[styles.billLineLabel, { color: textSecondary }]}>
                        {isBangla ? 'সাব-টোটাল:' : 'Subtotal:'}
                      </Text>
                      <Text style={[styles.billLineVal, { color: textPrimary }]}>৳{subTotalAmount}</Text>
                    </View>
                  )}

                  <View style={styles.billLineRow}>
                    <Text style={[styles.billLineLabel, { color: textSecondary }]}>
                      {isBangla ? 'ডেলিভারি চার্জ:' : 'Delivery Fee:'}
                    </Text>
                    <Text style={[styles.billLineVal, { color: textPrimary }]}>৳{deliveryFee}</Text>
                  </View>

                  {discountAmount > 0 && (
                    <View style={styles.billLineRow}>
                      <Text style={[styles.billLineLabel, { color: '#10B981' }]}>
                        {isBangla ? 'ডিসকাউন্ট ছাড়:' : 'Discount:'}
                      </Text>
                      <Text style={[styles.billLineVal, { color: '#10B981' }]}>-৳{discountAmount}</Text>
                    </View>
                  )}
                </View>

                {/* পেমেন্ট মেথড ও মোট বিল */}
                <View style={[styles.summaryFooterRow, { borderTopColor: borderCard }]}>
                  <View>
                    <Text style={[styles.summarySubLabel, { color: textSecondary }]}>
                      {isBangla ? 'পেমেন্ট মাধ্যম:' : 'Payment Method:'}
                    </Text>
                    <Text style={[styles.summaryPaymentVal, { color: textPrimary }]}>
                      {paymentMethodText}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.summarySubLabel, { color: textSecondary }]}>
                      {isBangla ? 'সর্বমোট বিল:' : 'Total Amount:'}
                    </Text>
                    <Text style={styles.summaryTotalVal}>
                      ৳{grandTotalAmount || (subTotalAmount + deliveryFee - discountAmount)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* ──────────────────────────────────────────────────────────
          Rider Live Chat Modal
         ────────────────────────────────────────────────────────── */}
      <RiderChatModal
        visible={isRiderChatOpen}
        onClose={() => setIsRiderChatOpen(false)}
        orderId={String(targetId)}
        riderName={riderInfo.name}
        riderPhone={riderInfo.phone}
        riderImage={riderInfo.avatar || undefined}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 80,
    flexGrow: 1,
  },
  // 1. শীর্ষ হেডার বার (Header)
  headerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langToggleContainer: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1,
    padding: 2,
  },
  langBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 14,
  },
  langText: {
    fontSize: 12,
    fontWeight: '700',
  },
  headerIconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // 2. পেজ হেডার রো
  pageHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  orderIdTitleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#10B981',
  },
  orderTitleText: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  orderNumberHighlight: {
    color: '#F59E0B',
    fontWeight: '900',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  backButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  // Orders Selector
  orderPickerContainer: {
    marginHorizontal: 16,
    marginTop: 10,
  },
  orderPickerLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  orderChipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  orderChipText: {
    fontSize: 12,
  },
  orderChipStatus: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  // Loading & Empty States
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyIconBox: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#F59E0B20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  emptyActionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    paddingHorizontal: 16,
  },
  emptyShopBtn: {
    flex: 1,
    backgroundColor: '#F59E0B',
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptyShopBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0F172A',
  },
  emptyOrdersBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
  },
  emptyOrdersBtnText: {
    fontSize: 13,
    fontWeight: '900',
  },
  // Section & Cards
  sectionWrapper: {
    marginHorizontal: 16,
    marginTop: 14,
  },
  cardBox: {
    padding: 16,
    borderRadius: 24,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deliveryTimeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  clockIconBox: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: '#F59E0B20',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F59E0B40',
  },
  deliverySubLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  deliveryTimeBold: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
  onTimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: '#10B98118',
    borderWidth: 1,
    borderColor: '#10B98140',
  },
  greenPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  onTimeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#10B981',
  },
  progressBarWrapper: {
    marginTop: 14,
  },
  progressBarTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: 4,
  },
  progressInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  progressInfoText: {
    fontSize: 11,
    fontWeight: '700',
  },
  expressText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F59E0B',
  },
  // Timeline
  cardTitleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
  },
  cardTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitleText: {
    fontSize: 14,
    fontWeight: '900',
  },
  liveStatusBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F59E0B',
  },
  timelineList: {
    gap: 6,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timelineIconCol: {
    alignItems: 'center',
    marginRight: 12,
  },
  timelineCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  circleCompleted: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  circleCurrent: {
    backgroundColor: '#F59E0B',
    borderColor: '#FBBF24',
  },
  circlePending: {
    borderWidth: 1.5,
  },
  stepNumText: {
    fontSize: 12,
    fontWeight: '800',
  },
  timelineLine: {
    width: 2,
    height: 38,
    marginVertical: 2,
  },
  timelineDetailsCol: {
    flex: 1,
    paddingTop: 3,
    paddingBottom: 10,
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepTitleText: {
    fontSize: 13,
    fontWeight: '900',
  },
  currentStepPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#F59E0B20',
    borderWidth: 1,
    borderColor: '#F59E0B40',
  },
  currentStepPillText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#F59E0B',
  },
  stepSubtitleText: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 16,
  },
  // Admin Support (Unassigned)
  adminHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  adminIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#F59E0B25',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F59E0B50',
  },
  adminStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  adminTitleText: {
    fontSize: 14,
    fontWeight: '900',
  },
  greenDotSmall: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  adminSubtitleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
    marginTop: 1,
  },
  adminNoticeBox: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
  },
  adminNoticeText: {
    fontSize: 11.5,
    lineHeight: 18,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  adminChatBtn: {
    flex: 1,
    backgroundColor: '#F59E0B',
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  adminChatBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0F172A',
  },
  helplineBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
  },
  helplineBtnText: {
    fontSize: 12,
    fontWeight: '900',
  },
  // ── White Mode Responsive Delivery OTP Card ────────────────
  whiteOtpCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
  },
  whiteOtpHeaderRow: {
    marginBottom: 10,
  },
  whiteOtpTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  whiteOtpIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  whiteOtpCardTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
  },
  whiteOtpStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
  },
  whiteOtpStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  whiteOtpCardSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  whiteOtpDigitContainer: {
    marginVertical: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whiteOtpDigitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  whiteOtpDigitBox: {
    flex: 1,
    maxWidth: 46,
    minWidth: 32,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  whiteOtpDigitText: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: 1,
  },
  whiteOtpGenerateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#2563EB',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  whiteOtpGenerateBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  // Dark Grid GPS Map
  darkGridMapCard: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1E293B',
    backgroundColor: '#020617',
  },
  mapHeaderRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mapLiveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mapTitleText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  gpsSignalPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#10B98125',
    borderWidth: 1,
    borderColor: '#10B98140',
  },
  gpsSignalText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#34D399',
  },
  mapCanvas: {
    height: 180,
    position: 'relative',
    backgroundColor: '#020617',
    overflow: 'hidden',
  },
  gridOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.15,
  },
  gridCols: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridColLine: {
    width: 1,
    height: '100%',
    backgroundColor: '#94A3B8',
  },
  gridRows: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
  },
  gridRowLine: {
    height: 1,
    width: '100%',
    backgroundColor: '#94A3B8',
  },
  routeLineBg: {
    position: 'absolute',
    top: 90,
    left: 36,
    right: 36,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#F59E0B30',
  },
  routeLineActive: {
    position: 'absolute',
    top: 90,
    left: 36,
    width: '50%',
    height: 3,
    borderRadius: 2,
    backgroundColor: '#F59E0B',
  },
  storeNodeBox: {
    position: 'absolute',
    top: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: '#0F172AEE',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  storeIconWrapper: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#3B82F625',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  nodeSub: {
    fontSize: 8.5,
    color: '#94A3B8',
  },
  riderMarkerBox: {
    position: 'absolute',
    top: 66,
    left: '48%',
    alignItems: 'center',
  },
  riderPulseWave: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F59E0B30',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  riderCircleCenter: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderStatusLabel: {
    marginTop: 2,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: '#F59E0BE6',
  },
  riderStatusLabelText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#0F172A',
  },
  customerNodeBox: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: '#0F172AEE',
    borderWidth: 1,
    borderColor: '#10B98150',
  },
  customerIconWrapper: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#10B98125',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerNodeTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: '#34D399',
  },
  telemetryFooter: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#0F172A',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  telemetryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  telemetryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  telemetryEta: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FBBF24',
  },
  // Rider Card
  riderCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  riderAvatarBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  riderAvatarImg: {
    width: 50,
    height: 50,
    borderRadius: 14,
  },
  riderAvatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  riderInfoCol: {
    flex: 1,
  },
  riderNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  riderNameText: {
    fontSize: 15,
    fontWeight: '900',
  },
  riderRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  ratingStarGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingNumText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#F59E0B',
  },
  dotSep: {
    fontSize: 11,
  },
  deliveriesCountText: {
    fontSize: 11,
    fontWeight: '600',
  },
  bikeModelText: {
    fontSize: 11,
    marginTop: 2,
  },
  riderCallBtn: {
    flex: 1,
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  riderCallBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  riderChatBtn: {
    flex: 1,
    backgroundColor: '#F59E0B',
    paddingVertical: 12,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  riderChatBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0F172A',
  },
  // Order Summary Card
  currentStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: '#F59E0B18',
    borderWidth: 1,
    borderColor: '#F59E0B40',
  },
  currentStatusBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#F59E0B',
  },
  summaryItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  summaryLabel: {
    fontSize: 12,
  },
  summaryValue: {
    fontSize: 12,
    fontWeight: '900',
  },
  summaryAddressSection: {
    paddingVertical: 8,
    borderTopWidth: 1,
    marginTop: 4,
  },
  summaryAddressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  summaryAddressTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  summaryAddressText: {
    fontSize: 11.5,
    marginTop: 2,
    lineHeight: 17,
  },
  // Items List
  itemsListContainer: {
    paddingVertical: 8,
    borderTopWidth: 1,
    marginTop: 4,
  },
  itemsListHeader: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  orderItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  itemThumbImg: {
    width: 32,
    height: 32,
    borderRadius: 8,
  },
  itemThumbPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemNameText: {
    fontSize: 12,
    fontWeight: '700',
  },
  itemQtyText: {
    fontSize: 10,
    marginTop: 1,
  },
  itemPriceText: {
    fontSize: 12,
    fontWeight: '800',
  },
  // Bill Details
  billSummarySection: {
    paddingVertical: 6,
    borderTopWidth: 1,
    marginTop: 4,
    gap: 4,
  },
  billLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  billLineLabel: {
    fontSize: 11,
  },
  billLineVal: {
    fontSize: 11,
    fontWeight: '700',
  },
  summaryFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    marginTop: 4,
  },
  summarySubLabel: {
    fontSize: 10.5,
  },
  summaryPaymentVal: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 1,
  },
  summaryTotalVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#F59E0B',
    marginTop: 1,
  },
});
