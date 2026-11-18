import React from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LoadingMascot } from '../../components/common/LoadingMascot';

export const SplashScreen: React.FC = () => {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LoadingMascot size={130} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
});
