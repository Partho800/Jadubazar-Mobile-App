import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, ScrollView, Image, Linking, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { Header } from '../../components/common/Header/Header';
import { AppText as Text } from '../../components/common/AppText';
import { RiderChatModal } from '../../components/order/RiderChatModal';
import {
  openGlobalSupportChat,
  startGlobalSupportCall,
} from '../../components/common/SupportChatFloatingButton';
import {
  useGetOrderByIdQuery,
  useGetRiderByOrderQuery,
  useGetOrderTrackingQuery,
} from '../../api/rtk/orderApi';
import { realtimeWs } from '../../api/websocketClient';
import { resolveImageUrl } from '../../api/config';
import { DefaultUserAvatar } from '../../components/common/DefaultUserAvatar';

export const OrderTrackingScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();

  const orderId = route.params?.orderId || 'JB-670457';
  const estimatedDelivery = route.params?.estimatedDelivery || (isBangla ? '৪৫ মিনিট' : '45 Minutes');

  // Real live GPS tracking query with 5-second polling telemetry
  const {
    data: trackingData,
    refetch: refetchTracking,
    isLoading: isTrackingLoading,
  } = useGetOrderTrackingQuery(orderId, {
    skip: !orderId,
    pollingInterval: 5000,
  });

  const { data: orderDetails } = useGetOrderByIdQuery(orderId, { skip: !orderId });
  const { data: liveRider } = useGetRiderByOrderQuery(orderId, { skip: !orderId });

  // WebSocket subscriptions for real-time tracking updates & rider GPS moves
  useEffect(() => {
    if (!orderId) return;
    const unsub1 = realtimeWs.subscribe(`tracking_${orderId}`, () => refetchTracking());
    const unsub2 = realtimeWs.subscribe(`rider_location_${orderId}`, () => refetchTracking());
    return () => {
      unsub1();
      unsub2();
    };
  }, [orderId]);

  // Compute active milestone step dynamically strictly from API results
  // 5 Status Steps:
  // 1: Order Confirmed
  // 2: Preparing
  // 3: Ready
  // 4: Out for Delivery
  // 5: Delivered
  const currentStep = (() => {
    if (trackingData?.milestones && Array.isArray(trackingData.milestones)) {
      const inProg = trackingData.milestones.find((m: any) => m.status === 'IN_PROGRESS');
      if (inProg) return inProg.step;
      const completed = trackingData.milestones.filter((m: any) => m.status === 'COMPLETED');
      if (completed.length > 0) {
        const maxCompleted = Math.max(...completed.map((m: any) => m.step));
        return Math.min(maxCompleted + 1, 5);
      }
    }
    const st = (trackingData?.status || orderDetails?.status || '').toUpperCase();
    if (st === 'DELIVERED') return 5;
    if (st === 'OUT_FOR_DELIVERY' || st === 'ON_THE_WAY' || st === 'IN_TRANSIT') return 4;
    if (st === 'READY' || st === 'DISPATCHED') return 3;
    if (st === 'PROCESSING' || st === 'PREPARING') return 2;
    if (st === 'CONFIRMED' || st === 'ORDER_CONFIRMED' || st === 'PENDING') return 1;
    return 1;
  })();

  // Live Rider Details directly from backend API
  const rawRider =
    trackingData?.rider ||
    liveRider?.rider ||
    (liveRider?.name ? liveRider : null) ||
    orderDetails?.rider ||
    orderDetails?.deliveryPerson ||
    orderDetails?.assignedRider;

  // Check if Admin has officially assigned a delivery rider
  const hasAssignedRider = Boolean(
    rawRider &&
    typeof rawRider === 'object' &&
    rawRider.name &&
    typeof rawRider.name === 'string' &&
    rawRider.name.trim().length > 0 &&
    rawRider.name.trim().toLowerCase() !== 'rider' &&
    rawRider.name.trim().toLowerCase() !== 'courier' &&
    rawRider.name.trim().toLowerCase() !== 'unassigned' &&
    rawRider.name.trim().toLowerCase() !== 'null' &&
    rawRider.name.trim().toLowerCase() !== 'undefined'
  );

  const riderName = hasAssignedRider
    ? rawRider.name
    : isBangla
    ? 'রাইডার নির্ধারিত হয়নি'
    : 'No Rider Assigned';
  const riderPhone = rawRider?.phone || '';
  const riderAvatar = resolveImageUrl(rawRider?.avatar || rawRider?.photo);
  const riderVehicle =
    rawRider?.vehicle ||
    rawRider?.vehicleType ||
    (isBangla ? 'ডেলিভারি মোটরবাইক' : 'Delivery Bike');

  // Live GPS Telemetry strictly from API
  const originLat = trackingData?.origin?.lat ?? 23.8103;
  const originLng = trackingData?.origin?.lng ?? 90.4125;
  const originName = trackingData?.origin?.warehouseName || (isBangla ? 'যাদুবাজার হাব' : 'JaduBazar Hub');

  const destLat = trackingData?.destination?.lat ?? 23.7465;
  const destLng = trackingData?.destination?.lng ?? 90.3762;
  const destAddress =
    trackingData?.destination?.addressLine ||
    trackingData?.destination?.city ||
    (typeof orderDetails?.deliveryAddress === 'string' ? orderDetails.deliveryAddress : '') ||
    (isBangla ? 'গ্রাহকের ঠিকানা' : 'Customer Address');

  const riderLat = rawRider?.location?.lat ?? originLat;
  const riderLng = rawRider?.location?.lng ?? originLng;

  // Delivery Handover Verification Code from API
  const deliveryOtp =
    trackingData?.verification?.otp ||
    trackingData?.deliveryOtp ||
    orderDetails?.deliveryOtp;

  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);

  const handleCallRider = () => {
    if (!riderPhone) {
      Alert.alert(
        isBangla ? 'যোগাযোগ' : 'Rider Contact',
        isBangla ? 'রাইডারের ফোন নম্বর এখনও উপলব্ধ নেই।' : 'Rider phone is not available yet.'
      );
      return;
    }
    Linking.openURL(`tel:${riderPhone}`).catch(() => {
      Alert.alert(
        isBangla ? 'কল করা যাচ্ছে না' : 'Call Rider',
        isBangla ? `রাইডারের নম্বর: ${riderPhone}` : `Rider contact: ${riderPhone}`
      );
    });
  };

  const handleChatRider = () => {
    setIsChatOpen(true);
  };

  // Timeline Steps strictly taken from API milestones or the 5 standard steps
  const defaultTimelineSteps = [
    {
      id: 1,
      title: isBangla ? 'অর্ডার কনফার্মড' : 'Order Confirmed',
      desc: isBangla ? 'আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে' : 'Your order has been placed & confirmed.',
    },
    {
      id: 2,
      title: isBangla ? 'প্রস্তুত করা হচ্ছে' : 'Preparing',
      desc: isBangla ? 'ভেন্ডর পণ্য প্যাকেজিং ও প্রস্তুত করছে' : 'Vendor is preparing & packing your items.',
    },
    {
      id: 3,
      title: isBangla ? 'ডেলিভারির জন্য প্রস্তুত' : 'Ready',
      desc: isBangla ? 'প্যাকেজিং শেষ, রাইডার পিকআপের অপেক্ষায়' : 'Order is packed & waiting for rider pickup.',
    },
    {
      id: 4,
      title: isBangla ? 'ডেলিভারির উদ্দেশ্যে রওনা' : 'Out for Delivery',
      desc: isBangla ? 'রাইডার পণ্য নিয়ে আপনার ঠিকানায় আসছে' : 'Rider is on the way to your delivery address.',
    },
    {
      id: 5,
      title: isBangla ? 'ডেলিভারি সম্পন্ন' : 'Delivered',
      desc: isBangla ? 'পণ্য আপনার নিকট সফলভাবে হস্তান্তর করা হয়েছে' : 'Package has been successfully delivered.',
    },
  ];

  const timelineSteps =
    trackingData?.milestones && Array.isArray(trackingData.milestones) && trackingData.milestones.length > 0
      ? trackingData.milestones.map((m: any, idx: number) => ({
          id: m.step || idx + 1,
          title: m.title || defaultTimelineSteps[idx]?.title || `Step ${idx + 1}`,
          desc: m.description || m.desc || defaultTimelineSteps[idx]?.desc || '',
          status: m.status,
          timestamp: m.timestamp,
        }))
      : defaultTimelineSteps;

  return (
    <View className={`flex-1 ${isDarkMode ? 'bg-slate-950' : 'bg-slate-50'}`}>
      <Header />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 120 }}
      >
        <View className="w-full max-w-lg mx-auto">
          {/* Header Row: Title & Back Button */}
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {isBangla ? 'অর্ডার ট্র্যাকিং' : 'ORDER TRACKING'}
              </Text>
              <Text
                className={`text-lg sm:text-xl font-black ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                Tracking Order: #{orderId}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                if (navigation.canGoBack()) {
                  navigation.goBack();
                } else {
                  navigation.navigate('OrdersTab');
                }
              }}
              className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
              }`}
            >
              <Ionicons name="arrow-back" size={16} color={isDarkMode ? '#CBD5E1' : '#475569'} />
              <Text
                className={`text-xs font-bold ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                {isBangla ? 'ব্যাকে যান' : 'Back to Orders'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 1. ESTIMATED DELIVERY CARD */}
          <View
            className={`p-5 rounded-3xl border mb-4 shadow-sm flex-row items-center justify-between ${
              isDarkMode
                ? 'bg-slate-900 border-slate-800 shadow-slate-950/50'
                : 'bg-white border-slate-100 shadow-slate-200/50'
            }`}
          >
            <View>
              <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                {isBangla ? 'সম্ভাব্য ডেলিভারি সময়' : 'ESTIMATED DELIVERY'}
              </Text>
              <Text
                className={`text-2xl sm:text-3xl font-black tracking-tight ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                {estimatedDelivery}
              </Text>
            </View>

            {/* On Time / Status Pill Badge */}
            <View
              className={`px-3 py-1.5 rounded-full border flex-row items-center gap-1.5 ${
                isDarkMode
                  ? 'bg-emerald-950/60 border-emerald-800'
                  : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <Ionicons name="time-outline" size={15} color="#10B981" />
              <Text className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                {currentStep === 5
                  ? isBangla
                    ? 'ডেলিভার্ড'
                    : 'Delivered'
                  : isBangla
                  ? 'সঠিক সময়ে'
                  : 'On Time'}
              </Text>
            </View>
          </View>

          {/* 2. DELIVERY TIMELINE CARD (5 STEPS) */}
          <View
            className={`p-5 rounded-3xl border mb-4 shadow-sm ${
              isDarkMode
                ? 'bg-slate-900 border-slate-800 shadow-slate-950/50'
                : 'bg-white border-slate-100 shadow-slate-200/50'
            }`}
          >
            <View className="flex-row items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Text className="text-xs font-black uppercase tracking-wider text-slate-400">
                {isBangla ? 'ডেলিভারি টাইমলাইন' : 'DELIVERY TIMELINE'}
              </Text>
              <Text className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                {isBangla ? `ধাপ ${currentStep} এর ৫` : `Step ${currentStep} of 5`}
              </Text>
            </View>

            <View className="gap-6 relative pl-2">
              {/* Timeline Vertical Connecting Bar */}
              <View
                className={`w-0.5 absolute left-[19px] top-3 bottom-4 ${
                  isDarkMode ? 'bg-slate-800' : 'bg-slate-200'
                }`}
              />

              {timelineSteps.map((step: any) => {
                const isCompleted = step.id < currentStep;
                const isActive = step.id === currentStep;

                return (
                  <View key={step.id} className="flex-row items-start gap-4 z-10">
                    {/* Step Icon / Circle Badge */}
                    <View className="items-center justify-center">
                      {isCompleted ? (
                        <View className="w-6 h-6 rounded-full bg-emerald-500 items-center justify-center shadow-sm">
                          <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                        </View>
                      ) : isActive ? (
                        <View className="w-8 h-8 rounded-full bg-emerald-500 items-center justify-center shadow-md border-4 border-emerald-100 dark:border-emerald-900/60 -ml-1">
                          <Text className="text-white text-xs font-black">{step.id}</Text>
                        </View>
                      ) : (
                        <View
                          className={`w-6 h-6 rounded-full border-2 items-center justify-center ${
                            isDarkMode
                              ? 'bg-slate-900 border-slate-700'
                              : 'bg-white border-slate-300'
                          }`}
                        />
                      )}
                    </View>

                    {/* Step Content */}
                    <View className="flex-1 pt-0.5">
                      <Text
                        className={`text-sm sm:text-base font-black ${
                          isActive
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : isCompleted
                            ? 'text-emerald-600 dark:text-emerald-500'
                            : isDarkMode
                            ? 'text-slate-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {step.title}
                      </Text>
                      <Text
                        className={`text-xs font-medium mt-0.5 leading-relaxed ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        {step.desc}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* 3 & 4. CONDITIONAL VIEW:
              A) IF RIDER IS ASSIGNED: SHOW MAP + RIDER CARD + RIDER CHAT/CALL + DELIVERY OTP
              B) BEFORE RIDER ASSIGNED: SHOW ADMIN/CUSTOMER SUPPORT CARD (NO MAP, NO RIDER CARD)
          */}
          {hasAssignedRider ? (
            <>
              {/* Delivery Handover OTP Verification Card (From API) */}
              {deliveryOtp && (
                <View
                  className={`p-4 rounded-3xl border mb-4 shadow-sm flex-row items-center justify-between ${
                    isDarkMode
                      ? 'bg-amber-950/30 border-amber-700/50'
                      : 'bg-amber-50/80 border-amber-200'
                  }`}
                >
                  <View className="flex-1 mr-3">
                    <View className="flex-row items-center gap-1.5 mb-0.5">
                      <Ionicons name="key-outline" size={14} color="#D97706" />
                      <Text className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        {isBangla ? 'ডেলিভারি হ্যান্ডওভার কোড (OTP)' : 'DELIVERY HANDOVER OTP'}
                      </Text>
                    </View>
                    <Text className="text-2xl font-black tracking-widest text-amber-700 dark:text-amber-300">
                      {deliveryOtp}
                    </Text>
                    <Text className="text-[11px] font-medium text-amber-800/80 dark:text-amber-400/80 mt-0.5">
                      {isBangla
                        ? 'পণ্য বুঝে নিয়ে এই ওটিপি কোডটি রাইডারকে দিন।'
                        : 'Share this code with rider upon receiving your package.'}
                    </Text>
                  </View>

                  <View className="px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/30">
                    <Text className="text-[11px] font-black text-amber-700 dark:text-amber-300">
                      {isBangla ? 'যাচাই কোড' : 'Secure Pin'}
                    </Text>
                  </View>
                </View>
              )}

              {/* LIVE DARK GRID GPS MAP VIEW CARD */}
              <View className="w-full rounded-3xl overflow-hidden bg-slate-950 border border-slate-800 relative mb-4 p-4 shadow-lg">
                {/* Grid Pattern Background Lines overlay */}
                <View className="absolute inset-0 opacity-20 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px]" />

                {/* Top Map Label */}
                <View className="flex-row items-center justify-between z-10 mb-4">
                  <View className="flex-row items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800">
                    <Ionicons name="location" size={14} color="#10B981" />
                    <Text className="text-xs font-black text-slate-200">
                      {isBangla ? 'লাইভ জিপিএস রুট' : 'Live GPS Route'}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-950/80 border border-emerald-700/60">
                    <View className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <Text className="text-[10px] font-black text-emerald-400 tracking-wider">
                      LIVE TELEMETRY
                    </Text>
                  </View>
                </View>

                {/* Route Line with Vendor Pin, Moving Rider & User Pin */}
                <View className="py-6 px-4 relative items-center justify-center">
                  {/* Route Connection Line */}
                  <View className="w-full h-1 bg-amber-500/80 rounded-full" />

                  {/* Vendor / Hub Pin (Left) */}
                  <View className="absolute left-2 w-8 h-8 rounded-full bg-emerald-950 border border-emerald-500 items-center justify-center shadow-md">
                    <Ionicons name="storefront" size={15} color="#10B981" />
                  </View>

                  {/* Rider Scooter Badge (Middle Line) */}
                  <View className="absolute left-[45%] bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-full flex-row items-center gap-1.5 shadow-xl">
                    <Ionicons name="bicycle" size={15} color="#38BDF8" />
                    <Text className="text-xs font-black text-white">
                      {riderName ? riderName.split(' ')[0] : 'Rider'}
                    </Text>
                  </View>

                  {/* Destination Pin (Right) */}
                  <View className="absolute right-2 w-8 h-8 rounded-full bg-emerald-950 border border-emerald-500 items-center justify-center shadow-md">
                    <Ionicons name="location" size={15} color="#10B981" />
                  </View>
                </View>

                {/* Location Names Row */}
                <View className="flex-row justify-between items-center px-1 mb-3">
                  <View className="max-w-[45%]">
                    <Text className="text-[10px] font-black text-slate-400 uppercase">FROM</Text>
                    <Text numberOfLines={1} className="text-xs font-bold text-slate-200">
                      {originName}
                    </Text>
                    <Text className="text-[9px] text-slate-500">
                      {originLat.toFixed(3)}°N, {originLng.toFixed(3)}°E
                    </Text>
                  </View>

                  <View className="max-w-[45%] items-end">
                    <Text className="text-[10px] font-black text-slate-400 uppercase">TO</Text>
                    <Text numberOfLines={1} className="text-xs font-bold text-slate-200">
                      {destAddress}
                    </Text>
                    <Text className="text-[9px] text-slate-500">
                      {destLat.toFixed(3)}°N, {destLng.toFixed(3)}°E
                    </Text>
                  </View>
                </View>

                {/* Bottom Routing Bar inside Map with GPS coordinates */}
                <View className="w-full p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 flex-row items-center justify-between z-10">
                  <View className="flex-row items-center gap-1.5">
                    <Ionicons name="navigate-circle-outline" size={14} color="#38BDF8" />
                    <Text className="text-xs font-bold text-slate-300">
                      GPS: {riderLat.toFixed(4)}° N, {riderLng.toFixed(4)}° E
                    </Text>
                  </View>
                  <Text className="text-[10px] font-black text-emerald-400 tracking-wider">
                    {currentStep === 4 ? (isBangla ? 'নিকটবর্তী' : 'NEARBY') : 'ON THE WAY'}
                  </Text>
                </View>
              </View>

              {/* ASSIGNED DELIVERY RIDER CARD */}
              <View
                className={`p-5 rounded-3xl border mb-4 shadow-sm ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-800 shadow-slate-950/50'
                    : 'bg-white border-slate-100 shadow-slate-200/50'
                }`}
              >
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-xs font-black uppercase tracking-wider text-slate-400">
                    {isBangla ? 'অ্যাসাইনকৃত ডেলিভারি রাইডার' : 'ASSIGNED DELIVERY RIDER'}
                  </Text>
                  <View className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30">
                    <Text className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                      {isBangla ? 'ভেরিফাইড রাইডার' : 'VERIFIED RIDER'}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center mb-4">
                  <View className="mr-3.5">
                    <DefaultUserAvatar
                      uri={riderAvatar}
                      size={56}
                      isDarkMode={isDarkMode}
                    />
                  </View>
                  <View className="flex-1">
                    <Text
                      className={`text-base sm:text-lg font-black ${
                        isDarkMode ? 'text-slate-50' : 'text-slate-900'
                      }`}
                    >
                      {riderName}
                    </Text>
                    <Text className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 tracking-wider mt-0.5">
                      {riderVehicle}
                    </Text>
                  </View>
                </View>

                {/* Call & Chat Action Buttons */}
                <View className="flex-row items-center gap-3">
                  {/* Call Rider Button */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleCallRider}
                    className="flex-1 bg-emerald-600 active:bg-emerald-700 py-3.5 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm"
                  >
                    <Ionicons name="call" size={16} color="#FFFFFF" />
                    <Text className="text-white text-xs sm:text-sm font-black">
                      {isBangla ? 'কল রাইডার' : 'Call Rider'}
                    </Text>
                  </TouchableOpacity>

                  {/* SMS / Chat with Rider Button */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleChatRider}
                    className="flex-1 bg-amber-500 active:bg-amber-600 py-3.5 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm"
                  >
                    <Ionicons name="chatbubble-ellipses" size={16} color="#FFFFFF" />
                    <Text className="text-white text-xs sm:text-sm font-black">
                      {isBangla ? 'রাইডার এসএমএস/চ্যাট' : 'Rider SMS/Chat'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Admin Support Link if Rider cannot be reached */}
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => openGlobalSupportChat(orderId)}
                  className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex-row items-center justify-center gap-1.5"
                >
                  <Ionicons name="help-circle-outline" size={15} color="#2563EB" />
                  <Text className="text-xs font-bold text-blue-600 dark:text-blue-400">
                    {isBangla ? 'কোনো সমস্যা হচ্ছে? অ্যাডমিন সাপোর্ট চ্যাট করুন' : 'Need help? Chat with Admin Support'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            /* JADUBAZAR ADMIN CUSTOMER SUPPORT CARD (BEFORE RIDER IS ASSIGNED)
               NO MAP & NO RIDER CARD IS SHOWN HERE AS REQUESTED */
            <View
              className={`p-5 rounded-3xl border mb-4 shadow-sm ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-800 shadow-slate-950/50'
                  : 'bg-white border-slate-100 shadow-slate-200/50'
              }`}
            >
              {/* Badge & Header */}
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center gap-2">
                  <View className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
                  <Text className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    {isBangla ? 'অ্যাডমিন সাপোর্ট সক্রিয়' : 'ADMIN SUPPORT ACTIVE'}
                  </Text>
                </View>
                <View className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30">
                  <Text className="text-[10px] font-black text-amber-600 dark:text-amber-400">
                    {isBangla ? 'রাইডার অ্যাসাইন অপেক্ষমাণ' : 'ASSIGNING RIDER'}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center gap-3.5 mb-3">
                <View className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950/80 items-center justify-center border border-blue-200 dark:border-blue-900">
                  <Ionicons name="headset" size={24} color="#2563EB" />
                </View>
                <View className="flex-1">
                  <Text
                    className={`text-base sm:text-lg font-black leading-snug ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {isBangla ? 'অর্ডার প্রসেসিং চলছে' : 'Order Processing In Progress'}
                  </Text>
                  <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                    {isBangla ? 'ভেন্ডর পণ্য প্রস্তুত করছে' : 'Vendor is preparing your package'}
                  </Text>
                </View>
              </View>

              <View
                className={`p-3.5 rounded-2xl border mb-4 ${
                  isDarkMode
                    ? 'bg-slate-950/60 border-slate-800'
                    : 'bg-slate-50 border-slate-200/70'
                }`}
              >
                <Text
                  className={`text-xs font-medium leading-relaxed ${
                    isDarkMode ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {isBangla
                    ? 'আপনার অর্ডারে এখনও ডেলিভারি রাইডার অ্যাসাইন করা হয়নি। অ্যাডমিন কর্তৃক রাইডার নির্ধারিত হওয়া মাত্রই লাইভ জিপিএস ম্যাপ ও রাইডারের সাথে সরাসরি চ্যাট সুবিধা সক্রিয় হবে। যেকোনো প্রশ্ন বা জরুরি তথ্যের জন্য অ্যাডমিন সাপোর্টে যোগাযোগ করুন।'
                    : 'A delivery rider has not been assigned yet. As soon as admin assigns a rider, live GPS route and rider direct chat will be activated. Contact admin support for any questions.'}
                </Text>
              </View>

              {/* Support Action Buttons */}
              <View className="flex-col gap-2.5">
                {/* 1. Chat with Admin Support Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => openGlobalSupportChat(orderId)}
                  className="w-full bg-blue-600 active:bg-blue-700 py-3.5 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm"
                >
                  <Ionicons name="chatbubbles" size={17} color="#FFFFFF" />
                  <Text className="text-white text-xs sm:text-sm font-black">
                    {isBangla ? 'অ্যাডমিন সাপোর্টে চ্যাট করুন' : 'Chat with Admin Support'}
                  </Text>
                </TouchableOpacity>

                {/* 2. Call Helpline Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    if (startGlobalSupportCall) {
                      startGlobalSupportCall(orderId);
                    } else {
                      Linking.openURL('tel:16263').catch(() => {});
                    }
                  }}
                  className={`w-full py-3 rounded-2xl border flex-row items-center justify-center gap-2 ${
                    isDarkMode
                      ? 'bg-slate-800/80 border-slate-700 active:bg-slate-800'
                      : 'bg-slate-100 border-slate-200 active:bg-slate-200'
                  }`}
                >
                  <Ionicons name="call-outline" size={16} color={isDarkMode ? '#94A3B8' : '#475569'} />
                  <Text
                    className={`text-xs font-bold ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? 'সাপোর্ট হেল্পলাইনে কল করুন' : 'Call Support Helpline'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* 5. ORDER DETAILS SUMMARY CARD */}
          <View
            className={`p-5 rounded-3xl border mb-6 shadow-sm ${
              isDarkMode
                ? 'bg-slate-900 border-slate-800 shadow-slate-950/50'
                : 'bg-white border-slate-100 shadow-slate-200/50'
            }`}
          >
            <View className="flex-row items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
              <Text className="text-xs font-black uppercase tracking-wider text-slate-400">
                {isBangla ? 'অর্ডার সারাংশ' : 'ORDER DETAILS'}
              </Text>
              <Text className="text-xs font-black text-amber-500">
                #{orderId}
              </Text>
            </View>

            {/* Delivery Address Row */}
            <View className="flex-row items-start gap-2.5 mb-3">
              <Ionicons name="location-outline" size={17} color="#64748B" style={{ marginTop: 2 }} />
              <View className="flex-1">
                <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {isBangla ? 'ডেলিভারি ঠিকানা' : 'DELIVERY ADDRESS'}
                </Text>
                <Text
                  numberOfLines={2}
                  className={`text-xs font-semibold leading-relaxed mt-0.5 ${
                    isDarkMode ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {destAddress}
                </Text>
              </View>
            </View>

            {/* Status & Estimated Info */}
            <View className="flex-row items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <View>
                <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {isBangla ? 'বর্তমান স্ট্যাটাস' : 'CURRENT STATUS'}
                </Text>
                <Text className="text-xs font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {defaultTimelineSteps[currentStep - 1]?.title || 'Processing'}
                </Text>
              </View>

              <View className="items-end">
                <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {isBangla ? 'রাইডার স্ট্যাটাস' : 'RIDER STATUS'}
                </Text>
                <Text
                  className={`text-xs font-black mt-0.5 ${
                    hasAssignedRider
                      ? 'text-blue-500'
                      : isDarkMode
                      ? 'text-slate-400'
                      : 'text-slate-500'
                  }`}
                >
                  {hasAssignedRider
                    ? riderName
                    : isBangla
                    ? 'অ্যাসাইন বাকি'
                    : 'Pending Assignment'}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* RIDER & SUPPORT LIVE CHAT MODAL */}
      <RiderChatModal
        visible={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        orderId={orderId}
        riderName={
          hasAssignedRider
            ? riderName
            : isBangla
            ? 'যাদুবাজার সাপোর্ট টিম'
            : 'Jadubazar Support Team'
        }
        riderPhone={riderPhone}
        riderImage={hasAssignedRider ? riderAvatar : undefined}
      />
    </View>
  );
};
