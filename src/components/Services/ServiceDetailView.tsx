import React, { useState, useMemo, useEffect } from 'react';
import { View, Image, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { rootNavigate } from '../../navigation/navigationRef';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useService } from '../../context/ServiceContext';
import { cartStore } from '../../store/cartStore';
import { AppText as Text } from '../common/AppText';
import { useGetServiceSlotsQuery, useGetServicesCatalogQuery } from '../../api/rtk/servicesApi';
import { resolveImageUrl } from '../../api/config';
import { formatAmount } from '../../utils/formatPrice';
import { ProductDealCarousel } from '../Ecommerce/ProductDealCarousel';

export const ServiceDetailView: React.FC = () => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { selectedService, closeServiceDetails } = useService();

  const [selectedDateIndex, setSelectedDateIndex] = useState<number>(0);
  const [selectedTimeIndex, setSelectedTimeIndex] = useState<number>(0);
  const [isCustomDate, setIsCustomDate] = useState<boolean>(false);
  const [customDateText, setCustomDateText] = useState<string>('');
  const [isCustomTime, setIsCustomTime] = useState<boolean>(false);
  const [customTimeText, setCustomTimeText] = useState<string>('');
  const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(0);

  const dateOptions = useMemo(() => {
    const list = [];
    const now = new Date();
    const monthNamesEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthNamesBn = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
    const dayNamesEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayNamesBn = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

    for (let i = 0; i < 4; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);

      const dayIdx = d.getDay();
      const monthIdx = d.getMonth();
      const dateNum = d.getDate();

      let label = '';
      if (i === 0) {
        label = isBangla ? 'আজকে' : 'Today';
      } else if (i === 1) {
        label = isBangla ? 'আগামীকাল' : 'Tomorrow';
      } else {
        label = isBangla ? dayNamesBn[dayIdx] : dayNamesEn[dayIdx];
      }

      const formattedMonth = isBangla ? monthNamesBn[monthIdx] : monthNamesEn[monthIdx];
      const formattedDate = `${formattedMonth} ${dateNum}`;
      const isoDate = `${d.getFullYear()}-${String(monthIdx + 1).padStart(2, '0')}-${String(dateNum).padStart(2, '0')}`;

      list.push({ label, date: formattedDate, isoDate });
    }
    return list;
  }, [isBangla]);

  const activeDate = dateOptions[selectedDateIndex] || dateOptions[0];

  const { data: slotsData } = useGetServiceSlotsQuery(
    selectedService?.id
      ? { serviceId: selectedService.id, date: activeDate?.isoDate }
      : undefined,
    { skip: !selectedService?.id }
  );
  const { data: relatedServicesData } = useGetServicesCatalogQuery();

  const timeSlots = useMemo(() => {
    const DEFAULT_TIME_SLOTS: {
      id: string;
      label: string;
      icon: keyof typeof Ionicons.glyphMap;
      available?: boolean;
    }[] = [
      { id: 'slot-1', label: '09:00 AM – 12:00 PM', icon: 'sunny-outline' },
      { id: 'slot-2', label: '12:00 PM – 03:00 PM', icon: 'partly-sunny-outline' },
      { id: 'slot-3', label: '03:00 PM – 06:00 PM', icon: 'cloudy-outline' },
      { id: 'slot-4', label: '06:00 PM – 09:00 PM', icon: 'moon-outline' },
    ];

    if (slotsData?.slots && Array.isArray(slotsData.slots) && slotsData.slots.length > 0) {
      return slotsData.slots.map((slot: any, idx: number) => {
        const slotLabel = String(slot.label || slot.time || `Slot ${idx + 1}`);
        let icon: keyof typeof Ionicons.glyphMap = 'time-outline';
        const lower = slotLabel.toLowerCase();
        if (lower.includes('morning') || lower.includes('am') || lower.includes('09:') || lower.includes('10:')) {
          icon = 'sunny-outline';
        } else if (lower.includes('noon') || lower.includes('12:') || lower.includes('01:') || lower.includes('02:')) {
          icon = 'partly-sunny-outline';
        } else if (lower.includes('afternoon') || lower.includes('03:') || lower.includes('04:')) {
          icon = 'cloudy-outline';
        } else if (lower.includes('evening') || lower.includes('night') || lower.includes('pm')) {
          icon = 'moon-outline';
        }
        return {
          id: slot.id || `slot-${idx}`,
          label: slotLabel,
          icon,
          available: slot.available !== false,
        };
      });
    }

    return DEFAULT_TIME_SLOTS;
  }, [slotsData]);

  useEffect(() => {
    if (selectedTimeIndex >= timeSlots.length) {
      setSelectedTimeIndex(0);
    }
  }, [timeSlots.length, selectedTimeIndex]);

  if (!selectedService) return null;

  const rawPrice = selectedService.price;
  const numericPrice =
    typeof rawPrice === 'number'
      ? rawPrice
      : parseFloat(String(rawPrice || 0).replace(/[^0-9.]/g, '')) || 500;

  const handleBookAndCheckout = () => {
    const chosenDate = dateOptions[selectedDateIndex] || dateOptions[0];
    const chosenSlot = timeSlots[selectedTimeIndex] || timeSlots[0];
    const finalDate = isCustomDate && customDateText.trim()
      ? customDateText.trim()
      : chosenDate?.isoDate || chosenDate?.date;
    const finalFormattedDate = isCustomDate && customDateText.trim()
      ? customDateText.trim()
      : `${chosenDate?.label} (${chosenDate?.date})`;
    const finalSlot = isCustomTime && customTimeText.trim()
      ? customTimeText.trim()
      : chosenSlot?.label;

    const added = cartStore.addItem({
      id: selectedService.id || `srv-${Date.now()}`,
      name: selectedService.title,
      price: numericPrice,
      image: resolveImageUrl(selectedService.imageUrl) || '',
      category: 'services',
      specifications: {
        scheduledDate: finalDate,
        scheduledSlot: finalSlot,
        formattedDate: finalFormattedDate,
      },
    });

    if (!added) return;

    closeServiceDetails();
    rootNavigate('CheckoutTab');
  };

  const whatsIncluded = isBangla
    ? [
        'দক্ষ ও ভেরিফাইড টেকনিশিয়ান দ্বারা সার্ভিস',
        'সঠিক সময়ে ডোরস্টেপ সার্ভিস ও ইন্সপেকশন',
        '৭ দিনের সার্ভিস ওয়ারেন্টি ও মানি-ব্যাক গ্যারান্টি',
        'স্বচ্ছ মূল্য — কোনো হিডেন চার্জ নেই',
      ]
    : [
        'Verified & background-checked professionals',
        'On-time doorstep inspection & service delivery',
        '7-Day service warranty & quality guarantee',
        'Transparent pricing with zero hidden charges',
      ];

  const faqs = isBangla
    ? [
        {
          q: 'সার্ভিস চার্জে কি যন্ত্রাংশের দাম অন্তর্ভুক্ত?',
          a: 'প্রাথমিক সার্ভিস ও ইন্সপেকশন চার্জ এখানে দেওয়া আছে। কোনো পার্টস পরিবর্তনের প্রয়োজন হলে আপনার অনুমতি নিয়ে আলাদা বিল করা হবে।',
        },
        {
          q: 'আমি কি বুকিংয়ের সময় পরিবর্তন করতে পারব?',
          a: 'হ্যাঁ, সার্ভিস শুরুর কমপক্ষে ২ ঘণ্টা আগে সাপোর্ট টিমের সাথে যোগাযোগ করে সময় পরিবর্তন করতে পারবেন।',
        },
      ]
    : [
        {
          q: 'Are spare parts included in the starting price?',
          a: 'The listed price covers standard inspection and service labor. Any required replacement parts are billed transparently after your approval.',
        },
        {
          q: 'Can I reschedule my service slot?',
          a: 'Yes, you can reschedule free of charge up to 2 hours before the scheduled arrival time.',
        },
      ];

  const imageUri = resolveImageUrl(selectedService.imageUrl);

  return (
    <View
      style={{
        width: '100%',
        backgroundColor: isDarkMode ? '#020617' : '#FFFFFF',
      }}
      className="pb-28"
    >
      {/* 1. Modern Edge-to-Edge Hero Banner */}
      <View style={{ width: '100%', height: 240, position: 'relative' }}>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          ) : (
            <LinearGradient
              colors={['#4F46E5', '#7C3AED']}
              style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="construct-outline" size={56} color="#FFFFFF" />
            </LinearGradient>
          )}

          <LinearGradient
            colors={['rgba(15,23,42,0.55)', 'transparent', 'rgba(15,23,42,0.75)']}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          />

          {/* Floating Back Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={closeServiceDetails}
            style={{
              position: 'absolute',
              top: 14,
              left: 14,
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: 'rgba(15, 23, 42, 0.7)',
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.25)',
            }}
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Bottom Overlay Pills */}
          <View
            style={{ position: 'absolute', bottom: 26, left: 16, right: 16 }}
            className="flex-row items-center justify-between"
          >
            <View className="bg-[#5B50E6] px-3 py-1 rounded-full flex-row items-center gap-1.5">
              <Ionicons name="shield-checkmark" size={12} color="#FFFFFF" />
              <Text className="text-white text-[10px] font-black uppercase tracking-wider">
                {selectedService.categoryTag || 'Service'}
              </Text>
            </View>

            <View className="bg-black/60 px-2.5 py-1 rounded-full flex-row items-center gap-1">
              <Ionicons name="star" size={12} color="#FACC15" />
              <Text className="text-white text-xs font-black">
                {selectedService.rating || 4.8}
              </Text>
              <Text className="text-slate-300 text-[10px] font-semibold">
                ({selectedService.reviewsCount || 95})
              </Text>
            </View>
          </View>
        </View>

        {/* 2. Service Summary Card (Flat, No Border) */}
        <View className="px-4 -mt-4">
          <View
            style={{
              backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
              borderRadius: 20,
            }}
            className="p-4"
          >
            <Text
              className={`text-xl font-black leading-snug mb-2 ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              {selectedService.title}
            </Text>

            <View className="flex-row items-center flex-wrap gap-2 mb-3">
              <View
                className={`px-3 py-1 rounded-full flex-row items-center gap-1.5 ${
                  isDarkMode ? 'bg-slate-800' : 'bg-indigo-50'
                }`}
              >
                <Ionicons name="time-outline" size={13} color="#5B50E6" />
                <Text className="text-xs font-bold text-[#5B50E6]">
                  {selectedService.duration || '1-2 Hours'}
                </Text>
              </View>

              <View
                className={`px-3 py-1 rounded-full flex-row items-center gap-1.5 ${
                  isDarkMode ? 'bg-emerald-950' : 'bg-emerald-50'
                }`}
              >
                <Ionicons name="checkmark-circle" size={13} color="#10B981" />
                <Text className="text-xs font-bold text-emerald-600">
                  {isBangla ? '৭ দিনের ওয়ারেন্টি' : '7-Day Warranty'}
                </Text>
              </View>
            </View>

            <Text
              className={`text-xs sm:text-sm leading-relaxed ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {selectedService.description}
            </Text>
          </View>
        </View>

        {/* 3. Schedule Date & Time Slot Selector (Redesigned, Flat & Borderless) */}
        <View className="px-4 mt-4">
          <View
            style={{
              backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
              borderRadius: 24,
            }}
            className="p-4"
          >
            {/* Header with Live Selected Date Pill */}
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center gap-2.5">
                <View
                  style={{
                    backgroundColor: isDarkMode ? '#312E81' : '#EEF2FF',
                  }}
                  className="w-9 h-9 rounded-xl items-center justify-center"
                >
                  <Ionicons name="calendar" size={18} color="#5B50E6" />
                </View>
                <View>
                  <Text
                    className={`text-base font-black ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    {isBangla ? 'তারিখ ও সময় নির্বাচন' : 'Select Date & Time'}
                  </Text>
                  <Text className="text-[11px] font-semibold text-slate-400">
                    {isBangla ? 'আপনার সুবিধামতো স্লট বেছে নিন' : 'Pick a convenient arrival slot'}
                  </Text>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                }}
                className="px-2.5 py-1 rounded-full"
              >
                <Text className="text-[11px] font-black text-[#5B50E6]">
                  {isCustomDate && customDateText.trim() ? customDateText.trim() : activeDate?.date}
                </Text>
              </View>
            </View>

            {/* Sub-label: Date */}
            <Text className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              {isBangla ? 'তারিখ' : 'Choose Date'}
            </Text>

            {/* Redesigned 4-Column Calendar Date Cards */}
            <View className="flex-row justify-between gap-2 mb-3">
              {dateOptions.map((d, idx) => {
                const isSelected = !isCustomDate && selectedDateIndex === idx;
                const [monthPart, dayPart] = d.date.split(' ');
                return (
                  <TouchableOpacity
                    key={d.isoDate}
                    activeOpacity={0.85}
                    onPress={() => {
                      setIsCustomDate(false);
                      setSelectedDateIndex(idx);
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: isSelected
                        ? '#5B50E6'
                        : isDarkMode
                        ? '#1E293B'
                        : '#FFFFFF',
                    }}
                    className="py-3 px-1.5 rounded-2xl items-center justify-center"
                  >
                    <Text
                      numberOfLines={1}
                      className={`text-[10px] font-bold ${
                        isSelected
                          ? 'text-indigo-200'
                          : isDarkMode
                          ? 'text-slate-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {d.label}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className={`text-lg font-black my-0.5 ${
                        isSelected
                          ? 'text-white'
                          : isDarkMode
                          ? 'text-slate-50'
                          : 'text-slate-900'
                      }`}
                    >
                      {dayPart || d.date}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className={`text-[10px] font-extrabold uppercase ${
                        isSelected
                          ? 'text-indigo-100'
                          : isDarkMode
                          ? 'text-slate-400'
                          : 'text-slate-500'
                      }`}
                    >
                      {monthPart || ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Custom Date Selector Option */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setIsCustomDate((prev) => !prev)}
              style={{
                backgroundColor: isCustomDate
                  ? '#5B50E6'
                  : isDarkMode
                  ? '#1E293B'
                  : '#FFFFFF',
              }}
              className="px-3.5 py-2.5 rounded-2xl flex-row items-center justify-between mb-3"
            >
              <View className="flex-row items-center gap-2">
                <Ionicons
                  name="calendar-outline"
                  size={15}
                  color={isCustomDate ? '#FFFFFF' : '#5B50E6'}
                />
                <Text
                  className={`text-xs font-extrabold ${
                    isCustomDate
                      ? 'text-white'
                      : isDarkMode
                      ? 'text-slate-200'
                      : 'text-slate-700'
                  }`}
                >
                  {isBangla ? 'কাস্টম তারিখ দিন' : 'Custom Date'}
                </Text>
              </View>
              <Ionicons
                name={isCustomDate ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={isCustomDate ? '#FFFFFF' : '#94A3B8'}
              />
            </TouchableOpacity>

            {isCustomDate && (
              <TextInput
                value={customDateText}
                onChangeText={setCustomDateText}
                placeholder={isBangla ? 'যেমন: 25 Dec 2026 বা 2026-12-25' : 'e.g. 25 Dec 2026 or 2026-12-25'}
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                style={{
                  backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                  color: isDarkMode ? '#F8FAFC' : '#0F172A',
                  borderWidth: 1,
                  borderColor: '#5B50E650',
                }}
                className="px-3.5 py-2.5 rounded-xl text-xs font-bold mb-4"
              />
            )}

            {/* Sub-label: Time Slot */}
            <Text className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              {isBangla ? 'সময়' : 'Preferred Time Slot'}
            </Text>

            {/* Redesigned 2-Column Time Slot Cards */}
            <View className="flex-row flex-wrap justify-between gap-y-2.5">
              {timeSlots.map((slot, idx) => {
                const isSelected = !isCustomTime && selectedTimeIndex === idx;
                return (
                  <TouchableOpacity
                    key={slot.id}
                    activeOpacity={0.85}
                    onPress={() => {
                      setIsCustomTime(false);
                      setSelectedTimeIndex(idx);
                    }}
                    style={{
                      width: '48.5%',
                      backgroundColor: isSelected
                        ? '#5B50E6'
                        : isDarkMode
                        ? '#1E293B'
                        : '#FFFFFF',
                    }}
                    className="px-3 py-3 rounded-2xl flex-row items-center gap-2"
                  >
                    <View
                      style={{
                        backgroundColor: isSelected
                          ? 'rgba(255,255,255,0.2)'
                          : isDarkMode
                          ? '#0F172A'
                          : '#F1F5F9',
                      }}
                      className="w-7 h-7 rounded-full items-center justify-center"
                    >
                      <Ionicons
                        name={slot.icon}
                        size={14}
                        color={isSelected ? '#FFFFFF' : '#5B50E6'}
                      />
                    </View>
                    <Text
                      numberOfLines={1}
                      className={`text-[11px] font-extrabold flex-1 ${
                        isSelected
                          ? 'text-white'
                          : isDarkMode
                          ? 'text-slate-200'
                          : 'text-slate-700'
                      }`}
                    >
                      {slot.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Custom Time Selector Option */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setIsCustomTime((prev) => !prev)}
              style={{
                backgroundColor: isCustomTime
                  ? '#5B50E6'
                  : isDarkMode
                  ? '#1E293B'
                  : '#FFFFFF',
              }}
              className="px-3.5 py-2.5 rounded-2xl flex-row items-center justify-between mt-3"
            >
              <View className="flex-row items-center gap-2">
                <Ionicons
                  name="time-outline"
                  size={15}
                  color={isCustomTime ? '#FFFFFF' : '#5B50E6'}
                />
                <Text
                  className={`text-xs font-extrabold ${
                    isCustomTime
                      ? 'text-white'
                      : isDarkMode
                      ? 'text-slate-200'
                      : 'text-slate-700'
                  }`}
                >
                  {isBangla ? 'কাস্টম সময় দিন' : 'Custom Time'}
                </Text>
              </View>
              <Ionicons
                name={isCustomTime ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={isCustomTime ? '#FFFFFF' : '#94A3B8'}
              />
            </TouchableOpacity>

            {isCustomTime && (
              <TextInput
                value={customTimeText}
                onChangeText={setCustomTimeText}
                placeholder={isBangla ? 'যেমন: 04:30 PM বা 05:00 PM - 06:00 PM' : 'e.g. 04:30 PM or 05:00 PM - 06:00 PM'}
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                style={{
                  backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                  color: isDarkMode ? '#F8FAFC' : '#0F172A',
                  borderWidth: 1,
                  borderColor: '#5B50E650',
                }}
                className="px-3.5 py-2.5 rounded-xl text-xs font-bold mt-2.5"
              />
            )}
          </View>
        </View>

        {/* 4. What's Included */}
        <View className="px-4 mt-4">
          <View
            style={{
              backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
              borderRadius: 20,
            }}
            className="p-4"
          >
            <Text
              className={`text-base font-black mb-3 ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              {isBangla ? 'এই সার্ভিসে যা যা থাকছে' : "What's Included"}
            </Text>

            <View className="gap-2.5">
              {whatsIncluded.map((point, idx) => (
                <View key={idx} className="flex-row items-center gap-2.5">
                  <View className="w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-950 items-center justify-center">
                    <Ionicons name="checkmark" size={14} color="#5B50E6" />
                  </View>
                  <Text
                    className={`text-xs sm:text-sm font-semibold flex-1 ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    {point}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* 5. Quick FAQ Accordion */}
        <View className="px-4 mt-4">
          <View
            style={{
              backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF',
              borderRadius: 20,
            }}
            className="p-4"
          >
            <Text
              className={`text-base font-black mb-3 ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              {isBangla ? 'সাধারণ জিজ্ঞাসা' : 'Frequently Asked Questions'}
            </Text>

            <View className="gap-2">
              {faqs.map((item, idx) => {
                const isOpen = expandedFaqIndex === idx;
                return (
                  <TouchableOpacity
                    key={idx}
                    activeOpacity={0.85}
                    onPress={() => setExpandedFaqIndex(isOpen ? null : idx)}
                    className={`p-3 rounded-2xl ${
                      isDarkMode ? 'bg-slate-900' : 'bg-slate-100'
                    }`}
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <Text
                        className={`text-xs sm:text-sm font-extrabold flex-1 ${
                          isDarkMode ? 'text-slate-100' : 'text-slate-900'
                        }`}
                      >
                        {item.q}
                      </Text>
                      <Ionicons
                        name={isOpen ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={isDarkMode ? '#94A3B8' : '#64748B'}
                      />
                    </View>
                    {isOpen && (
                      <Text
                        className={`text-xs mt-2 leading-relaxed ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        {item.a}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Custom Time Selector Option */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setIsCustomTime((prev) => !prev)}
              style={{
                backgroundColor: isCustomTime
                  ? '#5B50E6'
                  : isDarkMode
                  ? '#1E293B'
                  : '#FFFFFF',
              }}
              className="px-3.5 py-2.5 rounded-2xl flex-row items-center justify-between mt-3"
            >
              <View className="flex-row items-center gap-2">
                <Ionicons
                  name="time-outline"
                  size={15}
                  color={isCustomTime ? '#FFFFFF' : '#5B50E6'}
                />
                <Text
                  className={`text-xs font-extrabold ${
                    isCustomTime
                      ? 'text-white'
                      : isDarkMode
                      ? 'text-slate-200'
                      : 'text-slate-700'
                  }`}
                >
                  {isBangla ? 'কাস্টম সময় দিন' : 'Custom Time'}
                </Text>
              </View>
              <Ionicons
                name={isCustomTime ? 'chevron-up' : 'chevron-down'}
                size={15}
                color={isCustomTime ? '#FFFFFF' : '#94A3B8'}
              />
            </TouchableOpacity>

            {isCustomTime && (
              <TextInput
                value={customTimeText}
                onChangeText={setCustomTimeText}
                placeholder={isBangla ? 'যেমন: 04:30 PM বা 05:00 PM - 06:00 PM' : 'e.g. 04:30 PM or 05:00 PM - 06:00 PM'}
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                style={{
                  backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
                  color: isDarkMode ? '#F8FAFC' : '#0F172A',
                  borderWidth: 1,
                  borderColor: '#5B50E650',
                }}
                className="px-3.5 py-2.5 rounded-xl text-xs font-bold mt-2.5"
              />
            )}
          </View>
        </View>

        {/* Bottom Checkout Action Bar (Below All Sections, No Border) */}
        <View className="px-4 mt-5">
          <View
            style={{
              backgroundColor: isDarkMode ? '#0F172A' : '#F8FAFC',
              borderRadius: 20,
            }}
            className="p-4 flex-row items-center justify-between"
          >
            <View>
              <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {isBangla ? 'সার্ভিস চার্জ' : 'Starting At'}
              </Text>
              <Text
                className={`text-xl font-black ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                ৳{formatAmount(numericPrice)}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.9}
              onPress={handleBookAndCheckout}
              style={{ backgroundColor: '#5B50E6' }}
              className="px-6 py-3.5 rounded-2xl flex-row items-center gap-2"
            >
              <Ionicons name="cart-outline" size={18} color="#FFFFFF" />
              <Text className="text-white text-sm font-black">
                {isBangla ? 'চেকআউট করুন' : 'Proceed to Checkout'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Related Services Carousel */}
        {(() => {
          const rawSrv: any = relatedServicesData;
          const list =
            rawSrv?.services || rawSrv?.products || rawSrv?.data?.services || rawSrv?.data || rawSrv;
          const items = (Array.isArray(list) ? list : [])
            .filter((it: any) => String(it?.id || '') !== String(selectedService?.id || ''))
            .slice(0, 10);
          if (items.length === 0) return null;
          return (
            <View className="mt-6">
              <ProductDealCarousel
                title="Related Services"
                titleBn="সম্পর্কিত সার্ভিসসমূহ"
                items={items}
                targetVertical="services"
              />
            </View>
          );
        })()}
    </View>
  );
};
