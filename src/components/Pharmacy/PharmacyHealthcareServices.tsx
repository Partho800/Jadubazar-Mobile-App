import React from 'react';
import { View, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';

export interface HealthcareServiceItem {
  id: string;
  titleKey?: string;
  defaultTitle: string;
  titleBn?: string;
  subKey?: string;
  defaultSub: string;
  subtitleBn?: string;
  actionKey?: string;
  defaultAction: string;
  actionTextBn?: string;
  iconName: keyof typeof Ionicons.glyphMap;
  iconColorLight: string;
  iconColorDark: string;
  bgColorLight: string;
  bgColorDark: string;
}

const DEFAULT_SERVICES: HealthcareServiceItem[] = [
  {
    id: 'doc_consult',
    titleKey: 'docConsultTitle',
    defaultTitle: 'Doctor Consultation',
    titleBn: 'ডাক্তার কনসালটেশন',
    subKey: 'docConsultSub',
    defaultSub: 'Talk to a doctor online',
    subtitleBn: 'অনলাইনে ডাক্তারের সাথে কথা বলুন',
    actionKey: 'bookNow',
    defaultAction: 'Book Now',
    actionTextBn: 'বুক করুন',
    iconName: 'person-outline',
    iconColorLight: '#0D9488',
    iconColorDark: '#2DD4BF',
    bgColorLight: 'bg-teal-100',
    bgColorDark: 'bg-teal-900/60',
  },
  {
    id: 'lab_tests',
    titleKey: 'labTestsTitle',
    defaultTitle: 'Lab Tests at Home',
    titleBn: 'ল্যাব টেস্ট ও ডায়াগনস্টিক',
    subKey: 'labTestsSub',
    defaultSub: 'Book tests & get reports online',
    subtitleBn: 'ঘরে বসে রক্ত পরীক্ষা ও রিপোর্ট',
    actionKey: 'bookNow',
    defaultAction: 'Book Now',
    actionTextBn: 'বুক করুন',
    iconName: 'flask-outline',
    iconColorLight: '#059669',
    iconColorDark: '#34D399',
    bgColorLight: 'bg-emerald-100',
    bgColorDark: 'bg-emerald-900/60',
  },
  {
    id: 'med_reminder',
    titleKey: 'medReminderTitle',
    defaultTitle: 'Medicine Reminder',
    titleBn: 'ওষুধের রিমাইন্ডার',
    subKey: 'medReminderSub',
    defaultSub: 'Never miss your meds again',
    subtitleBn: 'সঠিক সময়ে ওষুধ সেবনের অ্যালার্ট',
    actionKey: 'setReminder',
    defaultAction: 'Set Reminder',
    actionTextBn: 'রিমাইন্ডার দিন',
    iconName: 'notifications-outline',
    iconColorLight: '#2563EB',
    iconColorDark: '#60A5FA',
    bgColorLight: 'bg-blue-100',
    bgColorDark: 'bg-blue-900/60',
  },
  {
    id: 'full_checkup',
    titleKey: 'fullCheckupTitle',
    defaultTitle: 'Full Body Checkup',
    titleBn: 'ফুল বডি হেলথ চেকআপ',
    subKey: 'fullCheckupSub',
    defaultSub: 'Complete health checkup packages',
    subtitleBn: 'কমপ্লিট স্বাস্থ্য পরীক্ষা প্যাকেজ',
    actionKey: 'exploreNow',
    defaultAction: 'Explore Now',
    actionTextBn: 'প্যাকেজ দেখুন',
    iconName: 'clipboard-outline',
    iconColorLight: '#9333EA',
    iconColorDark: '#C084FC',
    bgColorLight: 'bg-purple-100',
    bgColorDark: 'bg-purple-900/60',
  },
];

interface PharmacyHealthcareServicesProps {
  services?: any[];
  onServicePress?: (serviceId: string) => void;
  onViewAllPress?: () => void;
}

export const PharmacyHealthcareServices: React.FC<PharmacyHealthcareServicesProps> = ({
  services,
  onServicePress,
  onViewAllPress,
}) => {
  const { isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();

  // If live API services exist, map them with custom styling
  const items: HealthcareServiceItem[] = (Array.isArray(services) && services.length > 0)
    ? services.map((s, idx) => {
        const icons: Array<keyof typeof Ionicons.glyphMap> = [
          'person-outline',
          'flask-outline',
          'notifications-outline',
          'clipboard-outline',
        ];
        const colors = [
          { light: '#0D9488', dark: '#2DD4BF', bgLight: 'bg-teal-100', bgDark: 'bg-teal-900/60' },
          { light: '#059669', dark: '#34D399', bgLight: 'bg-emerald-100', bgDark: 'bg-emerald-900/60' },
          { light: '#2563EB', dark: '#60A5FA', bgLight: 'bg-blue-100', bgDark: 'bg-blue-900/60' },
          { light: '#9333EA', dark: '#C084FC', bgLight: 'bg-purple-100', bgDark: 'bg-purple-900/60' },
        ];
        const c = colors[idx % colors.length];

        return {
          id: String(s.id || `srv-${idx}`),
          defaultTitle: s.title || 'Healthcare Service',
          titleBn: s.titleBn,
          defaultSub: s.subtitle || '',
          subtitleBn: s.subtitleBn,
          defaultAction: s.actionText || 'Book Now',
          actionTextBn: s.actionTextBn,
          iconName: icons[idx % icons.length],
          iconColorLight: c.light,
          iconColorDark: c.dark,
          bgColorLight: c.bgLight,
          bgColorDark: c.bgDark,
        };
      })
    : DEFAULT_SERVICES;

  return (
    <View className="my-8 w-full max-w-[1100px] self-center px-4">
      {/* 1. Header Row */}
      <View className="flex-row items-center justify-between mb-5">
        <Text
          className={`text-xl sm:text-2xl font-black tracking-tight ${
            isDarkMode ? 'text-slate-50' : 'text-[#0F172A]'
          }`}
        >
          {t('healthcareServices') !== 'healthcareServices'
            ? t('healthcareServices')
            : 'Healthcare Services'}
        </Text>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onViewAllPress}
          className="flex-row items-center gap-1 px-1 py-1"
        >
          <Text
            className={`text-xs sm:text-sm font-extrabold ${
              isDarkMode ? 'text-teal-400' : 'text-[#0F172A]'
            }`}
          >
            {t('viewAll')}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color={isDarkMode ? '#2DD4BF' : '#0F172A'}
          />
        </TouchableOpacity>
      </View>

      {/* 2. Services List / Grid Layout */}
      <View className="flex-col gap-4">
        {items.map((item) => {
          const title = isBangla
            ? item.titleBn || item.defaultTitle
            : item.defaultTitle;

          const subtitle = isBangla
            ? item.subtitleBn || item.defaultSub
            : item.defaultSub;

          const action = isBangla
            ? item.actionTextBn || item.defaultAction
            : item.defaultAction;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.88}
              onPress={() => onServicePress?.(item.id)}
              className={`w-full rounded-2xl p-5 sm:p-6 border flex-row items-center gap-4 sm:gap-6 shadow-sm ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-800 shadow-none'
                  : 'bg-white border-slate-100 shadow-slate-200/40'
              }`}
            >
              {/* Left Icon Area */}
              <View
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl items-center justify-center shrink-0 ${
                  isDarkMode ? item.bgColorDark : item.bgColorLight
                }`}
              >
                <Ionicons
                  name={item.iconName}
                  size={34}
                  color={isDarkMode ? item.iconColorDark : item.iconColorLight}
                />
              </View>

              {/* Right Details Area */}
              <View className="flex-1 justify-center">
                <Text
                  className={`text-base sm:text-lg font-black tracking-tight mb-1 ${
                    isDarkMode ? 'text-slate-100' : 'text-[#0F172A]'
                  }`}
                >
                  {title}
                </Text>

                <Text
                  className={`text-xs sm:text-sm font-medium leading-relaxed mb-2.5 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {subtitle}
                </Text>

                {/* Action Link Row */}
                <View className="flex-row items-center gap-1.5">
                  <Text
                    className={`text-xs sm:text-sm font-black tracking-wide ${
                      isDarkMode ? 'text-teal-400' : 'text-[#0F172A]'
                    }`}
                  >
                    {action}
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={14}
                    color={isDarkMode ? '#2DD4BF' : '#0F172A'}
                  />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};
