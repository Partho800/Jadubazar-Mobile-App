import React, { createContext, useContext, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Animated,
  Platform,
  Image,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface FlyItemPayload {
  startX: number;
  startY: number;
  imageUrl?: string;
  onComplete?: () => void;
}

interface FlyToCartContextType {
  triggerFlyToCart: (payload: FlyItemPayload) => void;
}

const FlyToCartContext = createContext<FlyToCartContextType>({
  triggerFlyToCart: () => {},
});

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ActiveFlyer {
  id: string;
  startX: number;
  startY: number;
  imageUrl?: string;
  animX: Animated.Value;
  animY: Animated.Value;
  animScale: Animated.Value;
  animOpacity: Animated.Value;
}

export const FlyToCartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [flyers, setFlyers] = useState<ActiveFlyer[]>([]);

  // Calculate target position (Cart Tab in bottom navigation bar)
  // The bottom bar has width 92% (max 420px), centered horizontally.
  // There are 5 tabs: Home(0), Categories(1), Offers(2), Cart(3), Search(4).
  const barWidth = Math.min(SCREEN_WIDTH * 0.92, 420);
  const barLeft = (SCREEN_WIDTH - barWidth) / 2;
  const targetX = barLeft + (3.5 / 5) * barWidth - 18;
  const targetY = SCREEN_HEIGHT - (Platform.OS === 'ios' ? 24 : 16) - 48;

  const triggerFlyToCart = useCallback(
    ({ startX, startY, imageUrl, onComplete }: FlyItemPayload) => {
      const id = `flyer_${Date.now()}_${Math.random()}`;

      const animX = new Animated.Value(startX);
      const animY = new Animated.Value(startY);
      const animScale = new Animated.Value(1);
      const animOpacity = new Animated.Value(1);

      const flyer: ActiveFlyer = {
        id,
        startX,
        startY,
        imageUrl,
        animX,
        animY,
        animScale,
        animOpacity,
      };

      setFlyers((prev) => [...prev, flyer]);

      // Trigger multi-axis bezier animation for parabolic curve towards Cart Tab
      Animated.parallel([
        // Horizontal motion
        Animated.timing(animX, {
          toValue: targetX,
          duration: 480,
          easing: Easing.bezier(0.25, 0.1, 0.25, 1),
          useNativeDriver: true,
        }),
        // Vertical drop motion (slightly arched)
        Animated.sequence([
          // Slight upward hop first
          Animated.timing(animY, {
            toValue: Math.max(startY - 40, 30),
            duration: 130,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          // Then fast accelerate downwards into Cart
          Animated.timing(animY, {
            toValue: targetY,
            duration: 350,
            easing: Easing.bezier(0.5, 0, 0.75, 0),
            useNativeDriver: true,
          }),
        ]),
        // Scale: Pop to 1.3, then shrink down to 0.25 as it enters cart
        Animated.sequence([
          Animated.timing(animScale, {
            toValue: 1.3,
            duration: 130,
            useNativeDriver: true,
          }),
          Animated.timing(animScale, {
            toValue: 0.25,
            duration: 350,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        // Opacity: stay solid, fade at very end
        Animated.sequence([
          Animated.delay(420),
          Animated.timing(animOpacity, {
            toValue: 0,
            duration: 60,
            useNativeDriver: true,
          }),
        ]),
      ]).start(() => {
        setFlyers((prev) => prev.filter((f) => f.id !== id));
        onComplete?.();
      });
    },
    [targetX, targetY]
  );

  return (
    <FlyToCartContext.Provider value={{ triggerFlyToCart }}>
      {children}

      {/* Floating Animated Layer on top of everything */}
      <View
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        className="z-[9999]"
      >
        {flyers.map((f) => (
          <Animated.View
            key={f.id}
            style={[
              styles.floatingItem,
              {
                transform: [
                  { translateX: f.animX },
                  { translateY: f.animY },
                  { scale: f.animScale },
                ],
                opacity: f.animOpacity,
              },
            ]}
          >
            {f.imageUrl ? (
              <View style={styles.imageBubble}>
                <Image
                  source={{ uri: f.imageUrl }}
                  style={styles.bubbleImage}
                  resizeMode="cover"
                />
                <View style={styles.miniBadge}>
                  <Ionicons name="cart" size={10} color="#FFFFFF" />
                </View>
              </View>
            ) : (
              <View style={styles.iconBubble}>
                <Ionicons name="cart" size={16} color="#FFFFFF" />
              </View>
            )}
          </Animated.View>
        ))}
      </View>
    </FlyToCartContext.Provider>
  );
};

const styles = StyleSheet.create({
  floatingItem: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 12,
  },
  imageBubble: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#2563EB',
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleImage: {
    width: '100%',
    height: '100%',
  },
  miniBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});

export const useFlyToCart = () => useContext(FlyToCartContext);
