import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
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
  setCartTarget: (x: number, y: number) => void;
}

const FlyToCartContext = createContext<FlyToCartContextType>({
  triggerFlyToCart: () => {},
  setCartTarget: () => {},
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

  // Measured Cart Tab coordinates (with responsive fallback)
  const cartTargetRef = useRef<{ x: number; y: number }>({
    x: SCREEN_WIDTH * 0.68 - 22,
    y: SCREEN_HEIGHT - (Platform.OS === 'ios' ? 76 : 64),
  });

  const setCartTarget = useCallback((x: number, y: number) => {
    if (Number.isFinite(x) && Number.isFinite(y) && x > 0 && y > 0) {
      cartTargetRef.current = { x: x - 22, y: y - 22 };
    }
  }, []);

  const triggerFlyToCart = useCallback(
    ({ startX, startY, imageUrl, onComplete }: FlyItemPayload) => {
      const id = `flyer_${Date.now()}_${Math.random()}`;
      const targetX = cartTargetRef.current.x;
      const targetY = cartTargetRef.current.y;

      const animX = new Animated.Value(startX);
      const animY = new Animated.Value(startY);
      const animScale = new Animated.Value(0.85);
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

      // Smooth visible parabolic leap all the way into the Cart icon
      Animated.parallel([
        // Horizontal glide to exact Cart icon X
        Animated.timing(animX, {
          toValue: targetX,
          duration: 720,
          easing: Easing.bezier(0.22, 0.61, 0.36, 1),
          useNativeDriver: true,
        }),
        // Vertical leap up first, then arc down into Cart icon Y
        Animated.sequence([
          Animated.timing(animY, {
            toValue: Math.max(startY - 68, 24),
            duration: 210,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(animY, {
            toValue: targetY,
            duration: 510,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        // Scale: pop to 1.18 at peak, then shrink smoothly as it lands in Cart
        Animated.sequence([
          Animated.timing(animScale, {
            toValue: 1.18,
            duration: 210,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(animScale, {
            toValue: 0.38,
            duration: 510,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        // Stay completely visible during flight, fade only as it enters Cart
        Animated.sequence([
          Animated.delay(610),
          Animated.timing(animOpacity, {
            toValue: 0,
            duration: 110,
            useNativeDriver: true,
          }),
        ]),
      ]).start(() => {
        setFlyers((prev) => prev.filter((f) => f.id !== id));
        onComplete?.();
      });
    },
    []
  );

  return (
    <FlyToCartContext.Provider value={{ triggerFlyToCart, setCartTarget }}>
      {children}

      {/* Floating Animated Layer on top of everything */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { zIndex: 99999, elevation: 99999 }]}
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
