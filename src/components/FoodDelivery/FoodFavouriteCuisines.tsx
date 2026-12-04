import React, { useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { AppText as Text } from '../common/AppText';
import { resolveImageUrl } from '../../api/services/retail.service';

export interface FavouriteCuisineItem {
  id: string;
  title: string;
  imageUrl: string;
  name?: string;
  titleBn?: string;
  nameBn?: string;
}

interface FoodFavouriteCuisinesProps {
  categories?: FavouriteCuisineItem[];
  onCuisinePress?: (item: FavouriteCuisineItem) => void;
  onAllCuisinesPress?: () => void;
}

export const FoodFavouriteCuisines: React.FC<FoodFavouriteCuisinesProps> = ({
  categories,
  onCuisinePress,
}) => {
  const { isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();
  const { width } = useWindowDimensions();

  const displayCuisines = useMemo(
    () => (categories && categories.length > 0 ? categories : []),
    [categories]
  );

  const { row1Items, row2Items } = useMemo(() => {
    const r1: FavouriteCuisineItem[] = [];
    const r2: FavouriteCuisineItem[] = [];
    displayCuisines.forEach((cat, idx) => {
      if (idx % 2 === 0) r1.push(cat);
      else r2.push(cat);
    });
    return { row1Items: r1, row2Items: r2 };
  }, [displayCuisines]);

  const cardWidth = useMemo(() => {
    const computed = (width - 32) / 2.38;
    return Math.min(Math.round(computed), 210);
  }, [width]);

  if (displayCuisines.length === 0) {
    return null;
  }

  const renderCard = (item: FavouriteCuisineItem, keyPrefix: string) => {
    const imgUri = item.imageUrl ? resolveImageUrl(item.imageUrl) : '';
    const label =
      isBangla && (item.titleBn || item.nameBn)
        ? item.titleBn || item.nameBn
        : item.title || item.name || 'Cuisine';

    return (
      <TouchableOpacity
        key={`${keyPrefix}-${item.id}`}
        activeOpacity={0.8}
        onPress={() => onCuisinePress?.(item)}
        style={[
          styles.card,
          {
            width: cardWidth,
            backgroundColor: isDarkMode ? '#1E293B' : '#FFFFFF',
            borderColor: isDarkMode ? '#334155' : '#FFFFFF',
          },
        ]}
      >
        <View
          style={[
            styles.imageContainer,
            { backgroundColor: isDarkMode ? '#0F172A' : '#F1F5F9' },
          ]}
        >
          {Boolean(imgUri) ? (
            <Image
              source={{ uri: imgUri }}
              style={styles.cardImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.fallbackIcon}>
              <Ionicons name="fast-food-outline" size={22} color="#FF6B00" />
            </View>
          )}
        </View>
        <View style={styles.textContainer}>
          <Text
            numberOfLines={2}
            style={[
              styles.cardTitle,
              { color: isDarkMode ? '#F8FAFC' : '#0F172A' },
            ]}
          >
            {label}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[
        styles.sectionContainer,
        {
          backgroundColor: isDarkMode ? '#2A1A10' : '#FFF4EC',
        },
      ]}
    >
      <View style={styles.headerContainer}>
        <Text
          style={[
            styles.headerTitle,
            { color: isDarkMode ? '#F8FAFC' : '#0F172A' },
          ]}
        >
          {t('favouriteCuisinesTitle')}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        contentContainerStyle={styles.unifiedScrollContent}
      >
        <View style={styles.rowsWrapper}>
          <View style={styles.rowContainer}>
            {row1Items.map((item) => renderCard(item, 'r1'))}
          </View>
          {row2Items.length > 0 && (
            <View style={styles.rowContainer}>
              {row2Items.map((item) => renderCard(item, 'r2'))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    width: '100%',
    paddingTop: 16,
    paddingBottom: 16,
    marginTop: 4,
    marginBottom: 16,
  },
  headerContainer: {
    paddingHorizontal: 16,
    marginBottom: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.6,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  unifiedScrollContent: {
    paddingLeft: 14,
    paddingRight: 16,
  },
  rowsWrapper: {
    gap: 10,
  },
  rowContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  card: {
    height: 62,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1.5,
  },
  imageContainer: {
    width: 48,
    height: 48,
    borderRadius: 6,
    overflow: 'hidden',
  },
  cardImage: {
    width: 48,
    height: 48,
  },
  fallbackIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B0018',
  },
  textContainer: {
    flex: 1,
    paddingLeft: 8,
    paddingRight: 2,
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 16,
  },
});
