import React from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, Button } from 'react-native-paper';
import { useTheme } from '../context/ThemeContext';

export default function WelcomeScreen({ navigation }) {
  const { theme } = useTheme();

  const handleGetStarted = () => {
    console.log('Get Started pressed - navigating to Register');
    navigation.navigate('Register');
  };

  const handleSignIn = () => {
    console.log('Sign In pressed - navigating to Login');
    navigation.navigate('Login');
  };

  return (
    <SafeAreaView style={[localStyles.container, { backgroundColor: theme.colors.primary }]}>
      <StatusBar backgroundColor={theme.colors.primary} barStyle="light-content" />

      <View style={localStyles.content}>
        {/* Enhanced Logo Section */}
        <View style={localStyles.headerContainer}>
          <View style={localStyles.logoContainer}>
            {/* Multi-layer logo design */}
            <View style={localStyles.logoBackground}>
              <View style={localStyles.logoMiddle}>
                <View style={localStyles.logoInner}>
                  <Text style={localStyles.logoText}>$</Text>
                </View>
              </View>
            </View>
          </View>
          <Text style={localStyles.welcomeText}>Welcome to</Text>
          <Text style={localStyles.appTitle}>Budget Buddy</Text>
          <Text style={localStyles.subtitle}>Take control of your financial future</Text>
        </View>

        {/* Centered Feature Cards in 2x2 Grid */}
        <View style={localStyles.featuresContainer}>
          <View style={localStyles.featuresRow}>
            <View style={localStyles.featureCard}>
              <Text style={localStyles.featureIcon}>📊</Text>
              <Text style={localStyles.featureTitle}>Track</Text>
              <Text style={localStyles.featureSubtext}>Expenses</Text>
            </View>
            <View style={localStyles.featureCard}>
              <Text style={localStyles.featureIcon}>🎯</Text>
              <Text style={localStyles.featureTitle}>Budget</Text>
              <Text style={localStyles.featureSubtext}>Goals</Text>
            </View>
          </View>
          <View style={localStyles.featuresRow}>
            <View style={localStyles.featureCard}>
              <Text style={localStyles.featureIcon}>📈</Text>
              <Text style={localStyles.featureTitle}>Analyze</Text>
              <Text style={localStyles.featureSubtext}>Insights</Text>
            </View>
            <View style={localStyles.featureCard}>
              <Text style={localStyles.featureIcon}>🔒</Text>
              <Text style={localStyles.featureTitle}>Secure</Text>
              <Text style={localStyles.featureSubtext}>& Private</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={localStyles.buttonContainer}>
          <Button
            mode="contained"
            onPress={handleGetStarted}
            style={localStyles.primaryButton}
            contentStyle={localStyles.buttonContent}
          >
            <Text style={localStyles.primaryButtonText}>Get Started</Text>
          </Button>

          <Button
            mode="outlined"
            onPress={handleSignIn}
            style={localStyles.secondaryButton}
            contentStyle={localStyles.buttonContent}
          >
            <Text style={localStyles.secondaryButtonText}>Already Have an Account</Text>
          </Button>
        </View>

        {/* Footer */}
        {/* <Text style={localStyles.footer}>Join thousands managing their finances smarter</Text> */}
      </View>
    </SafeAreaView>
  );
}

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 40,
    paddingBottom: 40,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoContainer: {
    marginBottom: 32,
    alignItems: 'center',
  },
  logoBackground: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  logoMiddle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoInner: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  welcomeText: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 8,
    fontWeight: '400',
  },
  appTitle: {
    fontSize: 40,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: -1.5,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '300',
  },
  featuresContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  featuresRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 24,
  },
  featureCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
    width: '42%',
    minHeight: 100,
    justifyContent: 'center',
  },
  featureIcon: {
    fontSize: 32,
    marginBottom: 4,
  },
  featureTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
    textAlign: 'center',
  },
  featureSubtext: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '300',
  },
  buttonContainer: {
    width: '100%',
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: '#fff',
    marginBottom: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  secondaryButton: {
    borderColor: 'rgba(255, 255, 255, 0.9)',
    borderWidth: 2,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  buttonContent: {
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  primaryButtonText: {
    color: '#3b82f6',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
    fontStyle: 'italic',
    fontWeight: '300',
  },
});