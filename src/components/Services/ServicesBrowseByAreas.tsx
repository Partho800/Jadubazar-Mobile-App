import React from 'react';
import { View, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/config';

export interface ServiceAreaItem {
  id: string;
  titleKey?: string;
  defaultTitle: string;
  name?: string;
  nameBn?: string;
  image?: string;
  itemCount?: number;
  iconName?: keyof typeof Ionicons.glyphMap;
  iconColorLight?: string;
  iconColorDark?: string;
  bgColorLight?: string;
  bgColorDark?: string;
}

const FALLBACK_SERVICE_AREAS: ServiceAreaItem[] = [
  {
    id: 'home_cleaning',
    titleKey: 'areaHomeCleaning',
    defaultTitle: 'Home Cleaning',
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80',
    itemCount: 10,
    iconName: 'sparkles-outline',
    iconColorLight: '#9333EA',
    iconColorDark: '#C084FC',
    bgColorLight: 'bg-purple-100',
    bgColorDark: 'bg-purple-900/60',
  },
  {
    id: 'appliance_repair',
    titleKey: 'areaApplianceRepair',
    defaultTitle: 'Appliance Repair',
    image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=800&q=80',
    itemCount: 10,
    iconName: 'construct-outline',
    iconColorLight: '#D97706',
    iconColorDark: '#FBBF24',
    bgColorLight: 'bg-amber-100',
    bgColorDark: 'bg-amber-900/60',
  },
  {
    id: 'electrical',
    titleKey: 'areaElectrical',
    defaultTitle: 'Electrical Services',
    image: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=800&q=80',
    itemCount: 10,
    iconName: 'flash-outline',
    iconColorLight: '#CA8A04',
    iconColorDark: '#FACC15',
    bgColorLight: 'bg-yellow-100',
    bgColorDark: 'bg-yellow-900/60',
  },
  {
    id: 'plumbing',
    titleKey: 'areaPlumbing',
    defaultTitle: 'Plumbing Services',
    image: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80',
    itemCount: 10,
    iconName: 'water-outline',
    iconColorLight: '#0284C7',
    iconColorDark: '#38BDF8',
    bgColorLight: 'bg-sky-100',
    bgColorDark: 'bg-sky-900/60',
  },
  {
    id: 'home_improvement',
    titleKey: 'areaHomeImprovement',
    defaultTitle: 'Home Improvement',
    image: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80',
    itemCount: 10,
    iconName: 'hammer-outline',
    iconColorLight: '#4F46E5',
    iconColorDark: '#818CF8',
    bgColorLight: 'bg-indigo-100',
    bgColorDark: 'bg-indigo-900/60',
  },
  {
    id: 'personal_care',
    titleKey: 'areaPersonalCare',
    defaultTitle: 'Personal Care',
    image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80',
    itemCount: 10,
    iconName: 'cut-outline',
    iconColorLight: '#DB2777',
    iconColorDark: '#F472B6',
    bgColorLight: 'bg-pink-100',
    bgColorDark: 'bg-pink-900/60',
  },
  {
    id: 'other_services',
    titleKey: 'areaOtherServices',
    defaultTitle: 'Other Services',
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80',
    itemCount: 10,
    iconName: 'grid-outline',
    iconColorLight: '#0D9488',
    iconColorDark: '#2DD4BF',
    bgColorLight: 'bg-teal-100',
    bgColorDark: 'bg-teal-900/60',
  },
];

const getCategoryIcon = (slugOrName: string = ''): keyof typeof Ionicons.glyphMap => {
  const s = slugOrName.toLowerCase();
  if (s.includes('ac') || s.includes('cool')) return 'snow-outline';
  if (s.includes('electr') || s.includes('wire')) return 'flash-outline';
  if (s.includes('clean')) return 'sparkles-outline';
  if (s.includes('pest') || s.includes('bug')) return 'shield-half-outline';
  if (s.includes('plumb')) return 'water-outline';
  if (s.includes('deal')) return 'pricetags-outline';
  if (s.includes('paint') || s.includes('carpent')) return 'hammer-outline';
  if (s.includes('care') || s.includes('salon')) return 'cut-outline';
  return 'construct-outline';
};

interface ServicesBrowseByAreasProps {
  categories?: any[];
  onAreaPress?: (areaId: string) => void;
}

export const ServicesBrowseByAreas: React.FC<ServicesBrowseByAreasProps> = ({
  categories,
  onAreaPress,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla, t } = useLanguage();

  const hasApiCategories = Array.isArray(categories) && categories.length > 0;
  const displayItems = hasApiCategories ? categories : FALLBACK_SERVICE_AREAS;

  return (
    <View className="my-8 w-full max-w-[1100px] self-center px-4">
      {/* 1. Header Area */}
      <View className="mb-6">
        <Text
          className={`text-xl sm:text-2xl font-black tracking-tight mb-1 ${
            isDarkMode ? 'text-slate-50' : 'text-[#0F172A]'
          }`}
        >
          {t('browseServiceAreasTitle') !== 'browseServiceAreasTitle'
            ? t('browseServiceAreasTitle')
            : 'Browse by Service Areas'}
        </Text>
        <Text
          className={`text-xs sm:text-sm font-medium ${
            isDarkMode ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          {t('browseServiceAreasSub') !== 'browseServiceAreasSub'
            ? t('browseServiceAreasSub')
            : 'Verified, skilled handymen for all household and personal tasks.'}
        </Text>
      </View>

      {/* 2. Grid Layout of Cards: Exactly 2 per line */}
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {displayItems.map((item: any) => {
          const title = isBangla
            ? (item.nameBn || item.name || (item.titleKey && t(item.titleKey) !== item.titleKey ? t(item.titleKey) : item.defaultTitle))
            : (item.name || item.nameBn || (item.titleKey && t(item.titleKey) !== item.titleKey ? t(item.titleKey) : item.defaultTitle));

          const imageUrl = item.image ? resolveImageUrl(item.image) : '';
          const iconName = item.iconName || getCategoryIcon(item.slug || item.name || item.id);

          return (
            <TouchableOpacity
              key={item.id || item.slug}
              activeOpacity={0.88}
              onPress={() => onAreaPress?.(item.id || item.slug)}
              style={{ borderRadius: 16 }}
              className={`w-[48%] rounded-2xl overflow-hidden border shadow-xs ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200/80 shadow-slate-200/40'
              }`}
            >
              {/* Full Width & Height Equal (Aspect Ratio 1:1) Square Image at Top with No Gap */}
              {imageUrl ? (
                <View
                  style={{
                    width: '100%',
                    aspectRatio: 1,
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                  }}
                  className="overflow-hidden bg-slate-100 dark:bg-slate-800"
                >
                  <Image
                    source={{ uri: imageUrl }}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                  />
                </View>
              ) : (
                <View
                  style={{
                    width: '100%',
                    aspectRatio: 1,
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                  }}
                  className={`items-center justify-center ${
                    isDarkMode
                      ? item.bgColorDark || 'bg-indigo-900/60'
                      : item.bgColorLight || 'bg-indigo-100'
                  }`}
                >
                  <Ionicons
                    name={iconName}
                    size={38}
                    color={
                      isDarkMode
                        ? item.iconColorDark || '#A5B4FC'
                        : item.iconColorLight || '#4F46E5'
                    }
                  />
                </View>
              )}

              {/* Text Details Area below the image */}
              <View className="p-3 items-center justify-center">
                <Text
                  numberOfLines={2}
                  className={`text-xs sm:text-sm font-extrabold text-center tracking-tight leading-snug ${
                    isDarkMode ? 'text-slate-100' : 'text-[#0F172A]'
                  }`}
                >
                  {title}
                </Text>

                {item.itemCount !== undefined ? (
                  <Text className="text-[11px] font-semibold text-slate-400 mt-1">
                    {item.itemCount} {isBangla ? 'সার্ভিস' : 'Services'}
                  </Text>
                ) : null}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};
