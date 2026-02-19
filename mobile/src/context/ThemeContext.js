import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';

const ThemeContext = createContext();

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};

export const ThemeProvider = ({ children }) => {
    const systemColorScheme = useColorScheme();
    const [isDarkMode, setIsDarkMode] = useState(systemColorScheme === 'dark');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadThemePreference();
    }, []);

    const loadThemePreference = async () => {
        try {
            const storedTheme = await AsyncStorage.getItem('darkMode');
            if (storedTheme !== null) {
                setIsDarkMode(JSON.parse(storedTheme));
            }
        } catch (error) {
            console.error('Error loading theme preference:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleDarkMode = async () => {
        try {
            const newMode = !isDarkMode;
            setIsDarkMode(newMode);
            await AsyncStorage.setItem('darkMode', JSON.stringify(newMode));
        } catch (error) {
            console.error('Error saving theme preference:', error);
        }
    };

    const theme = {
        isDark: isDarkMode,
        colors: {
            primary: '#3b82f6',
            primaryContainer: isDarkMode ? '#1e40af' : '#dbeafe',
            secondary: '#64748b',
            secondaryContainer: isDarkMode ? '#475569' : '#f1f5f9',
            background: isDarkMode ? '#0f172a' : '#ffffff',
            surface: isDarkMode ? '#1e293b' : '#ffffff',
            surfaceVariant: isDarkMode ? '#334155' : '#f8fafc',
            onBackground: isDarkMode ? '#f8fafc' : '#0f172a',
            onSurface: isDarkMode ? '#f1f5f9' : '#1e293b',
            onSurfaceVariant: isDarkMode ? '#cbd5e1' : '#64748b',
            outline: isDarkMode ? '#475569' : '#cbd5e1',
            error: '#ef4444',
            success: '#10b981',
            warning: '#f59e0b',
            cardBackground: isDarkMode ? '#1e293b' : '#ffffff',
            screenBackground: isDarkMode ? '#0f172a' : '#f5f5f5',
        }
    };

    return (
        <ThemeContext.Provider value={{ theme, isDarkMode, toggleDarkMode, loading }}>
            {children}
        </ThemeContext.Provider>
    );
};

// Enhanced theme object with semantic naming
export const createTheme = (isDark) => ({
    isDark,
    colors: {
        primary: '#3b82f6',
        primaryContainer: isDark ? '#1e40af' : '#dbeafe',
        secondary: '#64748b',
        secondaryContainer: isDark ? '#475569' : '#f1f5f9',
        background: isDark ? '#0f172a' : '#ffffff',
        surface: isDark ? '#1e293b' : '#ffffff',
        surfaceVariant: isDark ? '#334155' : '#f8fafc',
        onBackground: isDark ? '#f8fafc' : '#0f172a',
        onSurface: isDark ? '#f1f5f9' : '#1e293b',
        onSurfaceVariant: isDark ? '#cbd5e1' : '#64748b',
        outline: isDark ? '#475569' : '#cbd5e1',
        error: '#ef4444',
        success: '#10b981',
        warning: '#f59e0b',

        // Semantic colors for common UI elements
        cardBackground: isDark ? '#1e293b' : '#ffffff',
        screenBackground: isDark ? '#0f172a' : '#f5f5f5',
        headerBackground: isDark ? '#1e293b' : '#ffffff',
        borderColor: isDark ? '#475569' : '#e2e8f0',
        textPrimary: isDark ? '#f8fafc' : '#1e293b',
        textSecondary: isDark ? '#cbd5e1' : '#64748b',
        textMuted: isDark ? '#94a3b8' : '#94a3b8',

        // Status colors
        income: '#10b981',
        expense: '#ef4444',
        neutral: '#64748b',

        // Chart colors that work in both modes
        chartColors: [
            '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6',
            '#ef4444', '#ec4899', '#06b6d4', '#84cc16'
        ]
    },
    spacing: {
        xs: 4,
        sm: 8,
        md: 16,
        lg: 24,
        xl: 32,
    },
    borderRadius: {
        sm: 8,
        md: 12,
        lg: 16,
        xl: 24,
    },
    typography: {
        title: {
            fontSize: 24,
            fontWeight: 'bold',
        },
        subtitle: {
            fontSize: 18,
            fontWeight: '600',
        },
        body: {
            fontSize: 16,
            fontWeight: 'normal',
        },
        caption: {
            fontSize: 14,
            fontWeight: 'normal',
        },
        label: {
            fontSize: 12,
            fontWeight: '500',
        }
    }
});