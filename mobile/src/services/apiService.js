import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every outgoing request
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error retrieving auth token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Clear stored credentials on 401 responses
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.multiRemove(['authToken', 'user']);
    }
    return Promise.reject(error);
  }
);

const apiService = {
  healthCheck: async () => {
    try {
      const baseUrl = API_BASE_URL.replace('/api/v1', '');
      const response = await axios.get(`${baseUrl}/health`, { timeout: 5000 });
      return response.data;
    } catch (error) {
      console.error('Health check failed:', error.message);
      throw error;
    }
  },

  // ------------Authentication------------ //
  auth: {
    register: async (userData) => {
      try {
        const response = await api.post('/auth/register', userData);
        return { success: true, data: response.data };
      } catch (error) {
        console.error('Registration failed:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Registration failed'
        };
      }
    },

    login: async (credentials) => {
      try {
        const response = await api.post('/auth/login', credentials);

        // Store token and user data
        if (response.data.token) {
          await AsyncStorage.setItem('authToken', response.data.token);
          await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
        }

        return { success: true, data: response.data };
      } catch (error) {
        console.error('Login failed:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Login failed'
        };
      }
    },

    logout: async () => {
      try {
        await AsyncStorage.multiRemove(['authToken', 'user']);
        return { success: true };
      } catch (error) {
        console.error('Logout failed:', error);
        return { success: false, message: 'Logout failed' };
      }
    }
  },

  // ------------Transactions------------ //
  transactions: {
    getAll: async (page = 1, limit = 50) => {
      try {
        const response = await api.get(`/transactions?page=${page}&limit=${limit}`);
        return { success: true, data: response.data.data, pagination: response.data.pagination };
      } catch (error) {
        console.error('Error loading transactions:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to load transactions'
        };
      }
    },

    create: async (transactionData) => {
      try {
        // Remove userId from request, comes from token
        const { userId, ...data } = transactionData;
        const response = await api.post('/transactions', data);
        return { success: true, data: response.data.data };
      } catch (error) {
        console.error('Error creating transaction:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || error.response?.data?.details || 'Failed to create transaction'
        };
      }
    },

    update: async (id, transactionData) => {
      try {
        const { userId, ...data } = transactionData;
        const response = await api.put(`/transactions/${id}`, data);
        return { success: true, data: response.data.data };
      } catch (error) {
        console.error('Error updating transaction:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to update transaction'
        };
      }
    },

    delete: async (id) => {
      try {
        await api.delete(`/transactions/${id}`);
        return { success: true };
      } catch (error) {
        console.error('Error deleting transaction:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to delete transaction'
        };
      }
    },

    getById: async (id) => {
      try {
        const response = await api.get(`/transactions/${id}`);
        return { success: true, data: response.data.data };
      } catch (error) {
        console.error('Error loading transaction:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to load transaction'
        };
      }
    },

    getMonthlySummary: async () => {
      try {
        const response = await api.get('/transactions/summary/monthly');
        return { success: true, data: response.data.data };
      } catch (error) {
        console.error('Error loading monthly summary:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to load summary'
        };
      }
    }
  },

  // ------------Categories------------ //
  categories: {
    getAll: async () => {
      try {
        const response = await api.get('/categories');
        return { success: true, data: response.data.data };
      } catch (error) {
        console.error('Error loading categories:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to load categories'
        };
      }
    },

    create: async (categoryData) => {
      try {
        const response = await api.post('/categories', categoryData);
        return { success: true, data: response.data.data };
      } catch (error) {
        console.error('Error creating category:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || error.response?.data?.details || 'Failed to create category'
        };
      }
    },

    update: async (id, categoryData) => {
      try {
        const response = await api.put(`/categories/${id}`, categoryData);
        return { success: true, data: response.data.data };
      } catch (error) {
        console.error('Error updating category:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to update category'
        };
      }
    },

    delete: async (id) => {
      try {
        await api.delete(`/categories/${id}`);
        return { success: true };
      } catch (error) {
        console.error('Error deleting category:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to delete category'
        };
      }
    },

    getById: async (id) => {
      try {
        const response = await api.get(`/categories/${id}`);
        return { success: true, data: response.data.data };
      } catch (error) {
        console.error('Error loading category:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to load category'
        };
      }
    },

    createBulk: async (categories) => {
      try {
        const response = await api.post('/categories/bulk', { categories });
        return { success: true, data: response.data.data };
      } catch (error) {
        console.error('Error creating bulk categories:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to create categories'
        };
      }
    }
  },

  // ------------User Profile------------ //
  user: {
    getProfile: async () => {
      try {
        const response = await api.get('/auth/profile');
        return { success: true, data: response.data.data };
      } catch (error) {
        console.error('Error loading profile:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to load profile'
        };
      }
    },

    updateProfile: async (userData) => {
      try {
        const response = await api.put('/auth/profile', userData);
        return { success: true, data: response.data.data };
      } catch (error) {
        console.error('Error updating profile:', error.response?.data || error.message);
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to update profile'
        };
      }
    }
  }
};

export default apiService;