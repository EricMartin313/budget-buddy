import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  TextInput,
  Button,
  Card,
  ActivityIndicator,
  IconButton
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth(); // Use the register function from AuthContext
  const { theme } = useTheme();
  const [formData, setFormData] = useState({
    firstName: '', // Split name into firstName and lastName to match backend
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    // Validation
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim() || !formData.password) {
      setError('Please fill in all fields');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    try {
      setLoading(true);
      setError('');

      console.log('🔐 Creating account for:', formData.email);

      // Use the register function from AuthContext
      const userData = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        password: formData.password
      };

      await register(userData);
      console.log('✅ Registration successful - App.js should handle navigation');

    } catch (err) {
      console.error('❌ Registration error:', err);

      let errorMessage = 'Failed to create account. Please try again.';
      if (err.message) {
        errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[localStyles.container, { backgroundColor: theme.colors.screenBackground }]}>
      {/* Header */}
      <View style={[localStyles.header, { backgroundColor: theme.colors.screenBackground }]}>
        <IconButton
          icon="arrow-left"
          iconColor={theme.colors.textPrimary}
          onPress={() => navigation.goBack()}
        />
        <Text style={[localStyles.headerTitle, { color: theme.colors.textPrimary }]}>
          Create Account
        </Text>
        <View style={localStyles.placeholder} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={localStyles.keyboardView}
      >
        <ScrollView
          style={localStyles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={localStyles.scrollContent}
        >
          <Card style={[localStyles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={localStyles.cardContent}>

              {/* App Logo/Title */}
              <View style={localStyles.logoContainer}>
                <Text style={[localStyles.appTitle, { color: theme.colors.primary }]}>
                  Budget Buddy
                </Text>
                <Text style={[localStyles.subtitle, { color: theme.colors.textSecondary }]}>
                  Create your account to start tracking expenses
                </Text>
              </View>

              {/* Error Message */}
              {error ? (
                <View style={[localStyles.errorContainer, { backgroundColor: theme.colors.errorContainer }]}>
                  <Text style={[localStyles.errorText, { color: theme.colors.error }]}>
                    {error}
                  </Text>
                </View>
              ) : null}

              {/* First Name Input */}
              <TextInput
                mode="outlined"
                label="First Name"
                value={formData.firstName}
                onChangeText={(text) => setFormData({ ...formData, firstName: text })}
                style={localStyles.input}
                placeholder="e.g., John"
                outlineColor={theme.colors.outline}
                activeOutlineColor={theme.colors.primary}
                textColor={theme.colors.textPrimary}
                disabled={loading}
              />

              {/* Last Name Input */}
              <TextInput
                mode="outlined"
                label="Last Name"
                value={formData.lastName}
                onChangeText={(text) => setFormData({ ...formData, lastName: text })}
                style={localStyles.input}
                placeholder="e.g., Smith"
                outlineColor={theme.colors.outline}
                activeOutlineColor={theme.colors.primary}
                textColor={theme.colors.textPrimary}
                disabled={loading}
              />

              {/* Email Input */}
              <TextInput
                mode="outlined"
                label="Email Address"
                value={formData.email}
                onChangeText={(text) => setFormData({ ...formData, email: text })}
                keyboardType="email-address"
                autoCapitalize="none"
                style={localStyles.input}
                placeholder="demo@budgetbuddy.com"
                outlineColor={theme.colors.outline}
                activeOutlineColor={theme.colors.primary}
                textColor={theme.colors.textPrimary}
                disabled={loading}
              />

              {/* Password Input */}
              <TextInput
                mode="outlined"
                label="Password"
                value={formData.password}
                onChangeText={(text) => setFormData({ ...formData, password: text })}
                secureTextEntry
                style={localStyles.input}
                placeholder="At least 6 characters"
                outlineColor={theme.colors.outline}
                activeOutlineColor={theme.colors.primary}
                textColor={theme.colors.textPrimary}
                disabled={loading}
              />

              {/* Confirm Password Input */}
              <TextInput
                mode="outlined"
                label="Confirm Password"
                value={formData.confirmPassword}
                onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
                secureTextEntry
                style={localStyles.input}
                placeholder="Re-enter your password"
                outlineColor={theme.colors.outline}
                activeOutlineColor={theme.colors.primary}
                textColor={theme.colors.textPrimary}
                disabled={loading}
              />

              {/* Create Account Button */}
              <Button
                mode="contained"
                onPress={handleSubmit}
                loading={loading}
                disabled={loading}
                style={[localStyles.submitButton, { backgroundColor: theme.colors.primary }]}
                contentStyle={localStyles.submitContent}
              >
                <Text style={localStyles.submitText}>
                  {loading ? 'Creating Account...' : 'Create Account'}
                </Text>
              </Button>

              {/* Login Link */}
              <View style={localStyles.loginLinkContainer}>
                <Text style={[localStyles.loginPrompt, { color: theme.colors.textSecondary }]}>
                  Already have an account?{' '}
                </Text>
                <Button
                  mode="text"
                  onPress={() => navigation.navigate('Login')}
                  textColor={theme.colors.primary}
                  style={localStyles.loginLink}
                  disabled={loading}
                >
                  <Text>Sign In</Text>
                </Button>
              </View>

            </Card.Content>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 48,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  card: {
    borderRadius: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cardContent: {
    padding: 24,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  errorContainer: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
  },
  input: {
    marginBottom: 16,
  },
  submitButton: {
    marginTop: 24,
    marginBottom: 16,
    borderRadius: 12,
  },
  submitContent: {
    paddingVertical: 8,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  loginLinkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  loginPrompt: {
    fontSize: 14,
  },
  loginLink: {
    marginLeft: -8,
  },
});