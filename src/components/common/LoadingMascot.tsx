import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Easing } from 'react-native';
import Svg, { G, Path, Circle } from 'react-native-svg';

interface LoadingMascotProps {
  size?: number;
  duration?: number;
}

export const LoadingMascot: React.FC<LoadingMascotProps> = ({
  size = 130,
  duration = 2000,
}) => {
  const fillAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        // Fill from bottom to top
        Animated.timing(fillAnim, {
          toValue: 1,
          duration: duration * 0.65,
          easing: Easing.bezier(0.42, 0, 0.25, 1),
          useNativeDriver: false,
        }),
        // Pause briefly when fully filled
        Animated.delay(duration * 0.15),
        // Smoothly fade/reset to bottom
        Animated.timing(fillAnim, {
          toValue: 0,
          duration: duration * 0.2,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [fillAnim, duration]);

  const animatedHeight = fillAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, size],
  });

  const renderMascotPaths = (fillColor: string) => (
    <G transform="translate(170, 50) scale(0.3264)">
      {/* Sparkles */}
      <Path
        fill={fillColor}
        d="m292.65,45.26s-48.11,6.87-47.61,51.14c0,0-5.69-47.07-48.09-47.07,0,0,45.13-6.11,45.38-49.33,0,0,2.47,44.25,50.33,45.26Z"
      />
      <Path
        fill={fillColor}
        d="m383.89,128.35s-40.79,5.1-40.36,37.93c0,0-4.83-34.92-40.79-34.92,0,0,38.26-4.52,38.48-36.61,0,0,2.1,32.83,42.68,33.59Z"
      />

      {/* Pot rim & lid */}
      <Path
        fill={fillColor}
        d="m256.69,227.9c-2.38,0-4.77,0-7.13.02.12-1.17.17-2.38.17-3.61,0-15.46-8.47-27.98-18.92-27.98s-18.93,12.53-18.93,27.98c0,1.52.08,3.03.25,4.48C91.6,233.6,0,257.7,0,286.69c0,32.47,114.92,58.8,256.69,58.8s256.67-26.33,256.67-58.8-114.92-58.8-256.67-58.8Zm5.54,74.14c-96.73,0-175.14-13.39-175.14-29.87,0-13.82,55.06-25.47,129.81-28.88,9.15-.41,18.62-.71,28.32-.88,5.59-.08,11.27-.13,17.01-.13,96.73,0,175.14,13.39,175.14,29.89s-78.41,29.87-175.14,29.87Z"
      />

      {/* Wand / Ladle */}
      <Path
        fill={fillColor}
        d="m317.28,260.42L765.74,48.2s26.27-13.48,31.9,0c5.63,13.48-13.13,21.46-13.13,21.46l-441.19,208.75s-21.81,8.91-26.03,0-3.71-16.23,0-17.98Z"
      />

      {/* Pot body ("U" shape) */}
      <Path
        fill={fillColor}
        d="m339.79,380.2l-4.71,251.55c-.38,20.5-8.76,40.25-23.89,54.08-11.94,10.92-29.41,19.73-54.51,18.99-17.17-.51-31.13-5.28-42.35-11.98-25.52-15.22-40.6-43.28-40.6-73v-240.58l-106.96-9.38v267.45c0,37.69,10.42,74.52,30.08,106.02,13.62-10.62,30.75-16.97,49.36-16.97,44.39,0,80.37,35.98,80.37,80.37,0,7.38-1.01,14.52-2.88,21.3,10.34,1.61,21.32,2.49,32.98,2.49,9.13,0,17.87-.52,26.23-1.5-2.04-7.08-3.16-14.56-3.16-22.29,0-44.39,35.98-80.37,80.37-80.37,22.34,0,42.55,9.12,57.11,23.84,23.71-33.23,36.55-73.57,36.55-115.14v-268.95l-114,14.07Z"
      />

      {/* Wheels / Eyes */}
      <Circle fill={fillColor} cx="146.22" cy="806.12" r="65.03" />
      <Circle fill={fillColor} cx="360.13" cy="806.12" r="65.03" />

      {/* Smile & Cheeks */}
      <Path
        fill={fillColor}
        d="m60.1,874.94c-9.09,8.95-28.92,32.54-30.8,69.61-.14,2.82-5.3,2.7-7.15-.19-5.51-8.63-10.94-23.92-2.3-45.42,9.36-23.3,25.99-28.04,36.13-28.59,3.1-.17,5.84,2.89,4.11,4.59Z"
      />
      <Path
        fill={fillColor}
        d="m454.33,874.94c9.09,8.95,28.92,32.54,30.8,69.61.14,2.82,5.3,2.7,7.15-.19,5.51-8.63-10.94-23.92,2.3-45.42-9.36-23.3-25.99-28.04-36.13-28.59-3.1-.17,5.84,2.89,4.11,4.59Z"
      />
      <Path
        fill={fillColor}
        d="m468.05,906.94c-29.69,19.6-219.24,133.75-422.75-.17-1.12-.74-2.51.46-1.91,1.66,10.16,20.55,62.04,109.21,203.51,116.95,0,0,163.75,2.75,223.04-116.74.6-1.21-.77-2.44-1.9-1.7Z"
      />
      <Path
        fill={fillColor}
        d="m196.92,1040.28c20.41,5.57,71.44,15.77,131.99.22,4.61-1.18,7.87,4.44,4.49,7.8-10.11,10.04-30.93,23.14-71.11,24.01-43.54.95-62.27-14.74-69.95-25.42-2.35-3.27.7-7.67,4.58-6.61Z"
      />
    </G>
  );

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* 1. Base Layer: White Mascot */}
      <View style={[styles.layer, { width: size, height: size }]}>
        <Svg width={size} height={size} viewBox="0 0 512 512">
          {renderMascotPaths('#FFFFFF')}
        </Svg>
      </View>

      {/* 2. Liquid Layer: Rising Yellow Fill from Bottom to Top */}
      <Animated.View
        style={[
          styles.clipContainer,
          {
            width: size,
            height: animatedHeight,
          },
        ]}
      >
        <View style={[styles.innerYellow, { width: size, height: size }]}>
          <Svg width={size} height={size} viewBox="0 0 512 512">
            {renderMascotPaths('#FFBE00')}
          </Svg>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    backgroundColor: 'transparent',
  },
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  clipContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  innerYellow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
  },
});
