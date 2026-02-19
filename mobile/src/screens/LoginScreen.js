import React, { useState } from 'react';
import { View, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  TextInput,
  Button,
  Card,
  Title,
  ActivityIndicator,
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function LoginScreen({ navigation }) {
  const { login, loading } = useAuth();
  const { theme } = useTheme();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [formLoading, setFormLoading] = useState(false);

  const handleSubmit = async () => {
    if (!formData.email || !formData.password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      setFormLoading(true);
      await login(formData.email, formData.password);
    } catch (error) {
      const errorMessage = error.message || 'Login failed. Please try again.';
      Alert.alert('Login Failed', errorMessage);
    } finally {
      setFormLoading(false);
    }
  };

  const isLoading = loading || formLoading;

  return (
    <SafeAreaView style={[localStyles.container, { backgroundColor: theme.colors.screenBackground }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={localStyles.keyboardView}
      >
        <View style={localStyles.content}>
          <View style={localStyles.headerContainer}>
            <View style={[localStyles.logoContainer, { backgroundColor: theme.colors.primary }]}>
              <Text style={localStyles.logoText}>$</Text>
            </View>
            <Title style={[localStyles.appTitle, { color: theme.colors.textPrimary }]}>
              Budget Buddy
            </Title>
            <Text style={[localStyles.subtitle, { color: theme.colors.textSecondary }]}>
              Track your expenses with ease
            </Text>
          </View>

          <Card style={[localStyles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={localStyles.cardContent}>
              <Title style={[localStyles.formTitle, { color: theme.colors.textPrimary }]}>
                Welcome Back
              </Title>

              <TextInput
                mode="outlined"
                label="Email"
                value={formData.email}
                onChangeText={(text) => setFormData({ ...formData, email: text })}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={localStyles.input}
                disabled={isLoading}
              />

              <TextInput
                mode="outlined"
                label="Password"
                value={formData.password}
                onChangeText={(text) => setFormData({ ...formData, password: text })}
                secureTextEntry
                autoCapitalize="none"
                style={localStyles.input}
                disabled={isLoading}
              />

              <Button
                mode="contained"
                onPress={handleSubmit}
                style={[localStyles.submitButton, { backgroundColor: theme.colors.primary }]}
                disabled={isLoading}
                contentStyle={localStyles.submitButtonContent}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={localStyles.submitButtonText}>Sign In</Text>
                )}
              </Button>

              <View style={localStyles.registerContainer}>
                <Text style={[localStyles.registerText, { color: theme.colors.textSecondary }]}>
                  Don't have an account?{' '}
                </Text>
                <Button
                  mode="text"
                  onPress={() => navigation.navigate('Register')}
                  disabled={isLoading}
                  textColor={theme.colors.primary}
                  compact
                >
                  Sign Up
                </Button>
              </View>
            </Card.Content>
          </Card>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const localStyles = StyleSheet.create({
  container: { flex: 1 },
  keyboardView: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  logoText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: 'white',
  },
  appTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: { fontSize: 16 },
  card: {
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cardContent: { padding: 24 },
  formTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 24,
  },
  input: { marginBottom: 16 },
  submitButton: {
    marginTop: 8,
    marginBottom: 16,
    borderRadius: 12,
  },
  submitButtonContent: { paddingVertical: 8 },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  registerText: { fontSize: 14 },
});