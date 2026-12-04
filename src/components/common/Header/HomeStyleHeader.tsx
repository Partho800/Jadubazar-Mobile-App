import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../../context/ThemeContext';
import { useMenuDrawer } from '../../../context/MenuDrawerContext';
import { useCategory } from '../../../context/CategoryContext';
import { rootNavigate } from '../../../navigation/navigationRef';
import { HeaderLogo } from './HeaderLogo';
import { EcommerceStickyCategoryBar } from '../../Ecommerce/EcommerceStickyCategoryBar';

interface HomeStyleHeaderProps {
  onSelectCategory?: (categoryId: string) => void;
  onLogoPress?: () => void;
}

export const HomeStyleHeader: React.FC<HomeStyleHeaderProps> = ({
  onSelectCategory,
  onLogoPress,
}) => {
  const { theme, isDarkMode } = useTheme();
  const { openMenuDrawer } = useMenuDrawer();
  const { setActiveCategory } = useCategory();

  const handleCategorySelect = (catId: string) => {
    if (onSelectCategory) {
      onSelectCategory(catId);
      return;
    }
    setActiveCategory(catId);
    try {
      rootNavigate('HomeTab');
    } catch (e) {}
  };

  return (
    <View style={{ backgroundColor: theme.background, zIndex: 50, elevation: 6 }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.background }} />
      <View
        style={{
          height: 54,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          backgroundColor: theme.background,
        }}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            if (onLogoPress) {
              onLogoPress();
            } else {
              try {
                rootNavigate('HomeTab');
              } catch (e) {}
            }
          }}
        >
          <HeaderLogo width={108} height={32} />
        </TouchableOpacity>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => rootNavigate('NotificationsTab')}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            accessibilityLabel="Notifications"
          >
            <Ionicons
              name="notifications-outline"
              size={20}
              color={isDarkMode ? '#F8FAFC' : '#0F172A'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={openMenuDrawer}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: isDarkMode ? '#1E293B' : '#F1F5F9',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            accessibilityLabel="Menu"
          >
            <Ionicons
              name="menu-outline"
              size={22}
              color={isDarkMode ? '#F8FAFC' : '#0F172A'}
            />
          </TouchableOpacity>
        </View>
      </View>
      <EcommerceStickyCategoryBar onSelectCategory={handleCategorySelect} />
    </View>
  );
};
