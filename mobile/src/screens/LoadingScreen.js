import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';
import { theme, styles } from '../theme/theme';

export default function LoadingScreen() {
  return (
    <View style={[styles.centered, localStyles.container]}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
      <Text style={localStyles.text}>Loading Budget Buddy...</Text>
    </View>
  );
}

const localStyles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.primary,
  },
  text: {
    marginTop: 20,
    fontSize: 18,
    color: '#fff',
    textAlign: 'center',
  },
});
