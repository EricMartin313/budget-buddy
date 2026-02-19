import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Text,
  Card,
  Button,
  FAB,
  Menu,
  Avatar,
  ActivityIndicator,
  IconButton
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import apiService from '../services/apiService';

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { theme, isDarkMode, toggleDarkMode } = useTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [apiStatus, setApiStatus] = useState('checking');
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [balanceView, setBalanceView] = useState('monthly'); // 'monthly' | 'yearly' | 'alltime'

  // Safely parse any value that should be a number. The API returns amounts as
  // strings in some edge cases, so this guards all financial calculations.
  const safeNumber = (value, fallback = 0) => {
    if (typeof value === 'number' && !isNaN(value)) return value;
    if (typeof value === 'string') {
      const parsed = parseFloat(value);
      return isNaN(parsed) ? fallback : parsed;
    }
    return fallback;
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setApiStatus('checking');

      await apiService.healthCheck();
      setApiStatus('connected');

      const [categoriesRes, transactionsRes] = await Promise.all([
        apiService.categories.getAll(),
        apiService.transactions.getAll()
      ]);

      if (categoriesRes.success && transactionsRes.success) {
        setCategories(Array.isArray(categoriesRes.data) ? categoriesRes.data : []);
        setTransactions(Array.isArray(transactionsRes.data) ? transactionsRes.data : []);
      } else {
        throw new Error('Failed to load data');
      }
    } catch (error) {
      console.error('Error loading data:', error);
      setApiStatus('error');
      setCategories([]);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const handleMenuDismiss = () => setShowProfileMenu(false);
  const handleMenuPress = () => setShowProfileMenu(!showProfileMenu);

  const calculateTotalIncome = () => {
    try {
      if (!Array.isArray(transactions)) return 0;
      return transactions.reduce((sum, t) => {
        if (!t) return sum;
        const amount = safeNumber(t.amount, 0);
        return amount > 0 ? sum + amount : sum;
      }, 0);
    } catch (error) {
      console.error('Error calculating income:', error);
      return 0;
    }
  };

  const calculateTotalExpenses = () => {
    try {
      if (!Array.isArray(transactions)) return 0;
      return transactions.reduce((sum, t) => {
        if (!t) return sum;
        const amount = safeNumber(t.amount, 0);
        return amount < 0 ? sum + Math.abs(amount) : sum;
      }, 0);
    } catch (error) {
      console.error('Error calculating expenses:', error);
      return 0;
    }
  };

  // Returns income, expenses, and net balance filtered to the given time period.
  const calculateBalanceMetrics = (period = 'monthly') => {
    try {
      if (!Array.isArray(transactions)) {
        return { income: 0, expenses: 0, balance: 0, title: 'This Month' };
      }

      let filteredTransactions = transactions;
      let title = 'This Month';

      if (period === 'monthly') {
        const now = new Date();
        const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        filteredTransactions = transactions.filter(t => t.date && t.date.startsWith(currentMonthPrefix));
        title = new Date().toLocaleDateString('en-US', { month: 'long' });
      } else if (period === 'yearly') {
        const currentYear = new Date().getFullYear();
        filteredTransactions = transactions.filter(t => t.date && t.date.startsWith(`${currentYear}-`));
        title = `${currentYear}`;
      } else {
        title = 'All Time';
      }

      const income = filteredTransactions.reduce((sum, t) => {
        const amount = safeNumber(t?.amount, 0);
        return amount > 0 ? sum + amount : sum;
      }, 0);

      const expenses = filteredTransactions.reduce((sum, t) => {
        const amount = safeNumber(t?.amount, 0);
        return amount < 0 ? sum + Math.abs(amount) : sum;
      }, 0);

      return { income, expenses, balance: income - expenses, title };
    } catch (error) {
      console.error('Error calculating balance metrics:', error);
      return { income: 0, expenses: 0, balance: 0, title: 'This Month' };
    }
  };

  const calculateBudgetRemaining = () => {
    try {
      const totalBudget = categoriesWithSpending.reduce((sum, cat) => sum + safeNumber(cat.monthlyBudget || cat.budget, 0), 0);
      const totalSpent = categoriesWithSpending.reduce((sum, cat) => sum + safeNumber(cat.spent, 0), 0);
      return Math.max(0, totalBudget - totalSpent);
    } catch {
      return 0;
    }
  };

  // Cycles through monthly → yearly → all-time on each tap of the balance card
  const cycleBalanceView = () => {
    const views = ['monthly', 'yearly', 'alltime'];
    const nextIndex = (views.indexOf(balanceView) + 1) % views.length;
    setBalanceView(views[nextIndex]);
  };

  // Parse the YYYY-MM-DD date string directly instead of constructing a Date
  // object, which would apply timezone offset and could shift the displayed day.
  const formatDateSimple = (dateString) => {
    if (!dateString) return '';
    try {
      const [year, month, day] = dateString.split('-');
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${monthNames[parseInt(month) - 1]} ${parseInt(day)}`;
    } catch {
      return dateString;
    }
  };

  // Calculate how much has been spent in each category during the current month.
  // Uses string prefix matching on the date field (YYYY-MM) to avoid timezone drift.
  const calculateCategoriesWithSpending = () => {
    try {
      if (!Array.isArray(categories)) return [];

      const now = new Date();
      const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const currentMonthTransactions = Array.isArray(transactions)
        ? transactions.filter(t => t.date && t.date.startsWith(currentMonthPrefix))
        : [];

      return categories.map(category => {
        const safeBudget = safeNumber(category.monthlyBudget || category.budget || category.budgetAmount, 0);

        const spent = currentMonthTransactions.reduce((sum, t) => {
          if (!t) return sum;
          // Match by ID or name to handle mixed data sources
          const matches = t.categoryId === category.id ||
            t.categoryName === category.name ||
            String(t.categoryId) === String(category.id);
          if (!matches) return sum;
          const amount = safeNumber(t.amount, 0);
          return amount < 0 ? sum + Math.abs(amount) : sum;
        }, 0);

        return { ...category, monthlyBudget: safeBudget, budget: safeBudget, spent };
      });
    } catch (error) {
      console.error('Error calculating categories with spending:', error);
      return [];
    }
  };

  const totalIncome = calculateTotalIncome();
  const totalExpenses = calculateTotalExpenses();
  const categoriesWithSpending = calculateCategoriesWithSpending();
  const balanceMetrics = calculateBalanceMetrics(balanceView);
  const budgetRemaining = calculateBudgetRemaining();

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={[localStyles.container, { backgroundColor: theme.colors.screenBackground }]}>
        <View style={localStyles.centerContent}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[localStyles.loadingText, { color: theme.colors.textSecondary }]}>
            Loading your data...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[localStyles.container, { backgroundColor: theme.colors.screenBackground }]}>
      <View style={[localStyles.header, { backgroundColor: theme.colors.screenBackground }]}>
        <View style={localStyles.headerLeft}>
          <Avatar.Text
            size={32}
            label={user?.firstName?.charAt(0) || user?.email?.charAt(0) || 'U'}
            style={{ backgroundColor: theme.colors.primary }}
          />
          <View style={localStyles.headerText}>
            <View style={localStyles.welcomeRow}>
              <Text style={[localStyles.welcomeText, { color: theme.colors.textSecondary }]}>
                Welcome back
              </Text>
              <View style={localStyles.apiIndicator}>
                {apiStatus === 'connected' && (
                  <Ionicons name="checkmark-circle" size={16} color="#10b981" />
                )}
                {apiStatus === 'error' && (
                  <Ionicons name="alert-circle" size={16} color="#ef4444" />
                )}
              </View>
            </View>
            <Text style={[localStyles.nameText, { color: theme.colors.textPrimary }]}>
              {user?.firstName || user?.email || 'User'}
            </Text>
          </View>
        </View>

        <Menu
          visible={showProfileMenu}
          onDismiss={handleMenuDismiss}
          anchor={
            <IconButton
              icon="dots-vertical"
              iconColor={theme.colors.textPrimary}
              size={18}
              onPress={handleMenuPress}
            />
          }
          contentStyle={{ backgroundColor: theme.colors.surface }}
        >
          <Menu.Item
            leadingIcon={isDarkMode ? "white-balance-sunny" : "moon-waning-crescent"}
            onPress={() => { toggleDarkMode(); handleMenuDismiss(); }}
            title={isDarkMode ? 'Light Mode' : 'Dark Mode'}
            titleStyle={{ color: theme.colors.textPrimary }}
          />
          <Menu.Item
            leadingIcon="logout"
            onPress={() => { handleMenuDismiss(); handleLogout(); }}
            title="Logout"
            titleStyle={{ color: theme.colors.error }}
          />
        </Menu>
      </View>

      <ScrollView
        style={localStyles.scrollView}
        contentContainerStyle={localStyles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Balance card — tap to cycle between monthly, yearly, and all-time views */}
        <Card style={[localStyles.balanceCard, { backgroundColor: theme.colors.primary }]}>
          <View style={localStyles.balanceContent}>
            <TouchableOpacity onPress={cycleBalanceView} style={localStyles.balanceToggle}>
              <Text style={localStyles.balanceToggleText}>{balanceMetrics.title}</Text>
              <Text style={localStyles.balanceToggleHint}>Tap to switch</Text>
            </TouchableOpacity>

            <View style={localStyles.mainBalanceContainer}>
              <Text style={localStyles.balanceLabel}>
                {balanceView === 'monthly' ? 'Net This Month' :
                  balanceView === 'yearly' ? 'Net This Year' : 'All Time Balance'}
              </Text>
              <Text style={[
                localStyles.balanceAmountLarge,
                { color: balanceMetrics.balance >= 0 ? '#ffffff' : '#ffcccb' }
              ]}>
                {balanceMetrics.balance >= 0 ? '+' : '-'}${Math.abs(balanceMetrics.balance).toFixed(2)}
              </Text>
            </View>

            <View style={localStyles.balanceMetricsRow}>
              <View style={localStyles.balanceMetricLeft}>
                <Text style={localStyles.balanceMetricLabel}>   Income:</Text>
                <Text style={[localStyles.balanceMetricAmount, { color: '#4ade80' }]}>
                  ${balanceMetrics.income.toFixed(2)}
                </Text>
              </View>

              <View style={localStyles.balanceMetricCenter}>
                {balanceView === 'monthly' && budgetRemaining > 0 && (
                  <>
                    <Text style={localStyles.balanceMetricLabel}>  Budget Left:</Text>
                    <Text style={[localStyles.balanceMetricAmount, { color: '#a78bfa' }]}>
                      ${budgetRemaining.toFixed(2)}
                    </Text>
                  </>
                )}
              </View>

              <View style={localStyles.balanceMetricRight}>
                <Text style={localStyles.balanceMetricLabel}>  Expenses:</Text>
                <Text style={[localStyles.balanceMetricAmount, { color: '#f87171' }]}>
                  ${balanceMetrics.expenses.toFixed(2)}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Monthly budget progress bars for all categories */}
        {categoriesWithSpending.length > 0 ? (
          <Card style={[localStyles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={localStyles.cardContent}>
              <Text style={[localStyles.cardTitle, { color: theme.colors.textPrimary }]}>
                Monthly Budget Overview
              </Text>
              <Text style={[localStyles.cardSubtitle, { color: theme.colors.textSecondary }]}>
                {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </Text>

              {categoriesWithSpending.map((category) => {
                if (!category) return null;

                const budget = safeNumber(category.monthlyBudget || category.budget, 0);
                const spent = safeNumber(category.spent, 0);
                const percentage = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;

                return (
                  <View key={category.id} style={localStyles.categoryBudgetItem}>
                    <View style={localStyles.categoryBudgetHeader}>
                      <View style={localStyles.categoryBudgetLeft}>
                        <View style={[localStyles.categoryColorDot, { backgroundColor: category.color || '#94a3b8' }]} />
                        <Text style={[localStyles.categoryBudgetName, { color: theme.colors.textPrimary }]}>
                          {category.name}
                        </Text>
                      </View>
                      <Text style={[localStyles.categoryBudgetAmount, { color: theme.colors.textPrimary }]}>
                        ${spent.toFixed(2)} / ${budget.toFixed(2)}
                      </Text>
                    </View>

                    {/* Progress bar turns red when over budget */}
                    <View style={[localStyles.progressBar, { backgroundColor: theme.colors.surfaceVariant }]}>
                      <View
                        style={[
                          localStyles.progressFill,
                          {
                            width: `${Math.min(percentage, 100)}%`,
                            backgroundColor: percentage > 100 ? '#ef4444' : (category.color || '#94a3b8')
                          }
                        ]}
                      />
                    </View>

                    <Text style={[localStyles.categoryBudgetPercentage, { color: theme.colors.textSecondary }]}>
                      {percentage.toFixed(1)}% used
                      {percentage > 100 && (
                        <Text style={{ color: '#ef4444' }}> • Over budget!</Text>
                      )}
                    </Text>
                  </View>
                );
              })}
            </Card.Content>
          </Card>
        ) : (
          <Card style={[localStyles.card, { backgroundColor: theme.colors.surface }]}>
            <Card.Content style={localStyles.cardContent}>
              <View style={localStyles.emptyState}>
                <Text style={[localStyles.emptyText, { color: theme.colors.textSecondary }]}>
                  No categories yet
                </Text>
                <Text style={[localStyles.emptySubtext, { color: theme.colors.textSecondary }]}>
                  Add your first transaction to get started
                </Text>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Recent Transactions — shows 5 most recent */}
        <Card style={[localStyles.card, { backgroundColor: theme.colors.surface }]}>
          <Card.Content style={localStyles.cardContent}>
            <View style={localStyles.cardHeader}>
              <Text style={[localStyles.cardTitle, { color: theme.colors.textPrimary }]}>
                Recent Transactions
              </Text>
              <Button
                mode="text"
                onPress={() => navigation.navigate('AllTransactions')}
                textColor={theme.colors.primary}
                compact
              >
                <Text>View All</Text>
              </Button>
            </View>

            {!Array.isArray(transactions) || transactions.length === 0 ? (
              <View style={localStyles.emptyState}>
                <Text style={[localStyles.emptyText, { color: theme.colors.textSecondary }]}>
                  No transactions yet
                </Text>
                <Text style={[localStyles.emptySubtext, { color: theme.colors.textSecondary }]}>
                  Tap the + button to add your first transaction
                </Text>
              </View>
            ) : (
              transactions.slice(0, 5).map((transaction, index) => {
                if (!transaction) return null;
                const amount = safeNumber(transaction.amount, 0);
                if (amount === 0) return null;

                return (
                  <View key={transaction.id || index} style={[
                    localStyles.transactionItem,
                    index < 4 && { borderBottomColor: theme.colors.outlineVariant, borderBottomWidth: 0.5 }
                  ]}>
                    <View style={localStyles.transactionLeft}>
                      <View style={[
                        localStyles.transactionIcon,
                        { backgroundColor: amount > 0 ? theme.colors.success + '20' : theme.colors.error + '20' }
                      ]}>
                        <Text style={[
                          localStyles.transactionIconText,
                          { color: amount > 0 ? theme.colors.success : theme.colors.error }
                        ]}>
                          {amount > 0 ? '+' : '-'}
                        </Text>
                      </View>
                      <View style={localStyles.transactionDetails}>
                        <Text style={[localStyles.transactionDescription, { color: theme.colors.textPrimary }]}>
                          {transaction.description || 'No description'}
                        </Text>
                        <Text style={[localStyles.transactionMeta, { color: theme.colors.textSecondary }]}>
                          {transaction.categoryName || 'Uncategorized'} • {formatDateSimple(transaction.date)}
                        </Text>
                      </View>
                    </View>
                    <Text style={[
                      localStyles.transactionAmount,
                      { color: amount > 0 ? theme.colors.success : theme.colors.error }
                    ]}>
                      {amount > 0 ? '+' : '-'}${Math.abs(amount).toFixed(2)}
                    </Text>
                  </View>
                );
              })
            )}
          </Card.Content>
        </Card>
      </ScrollView>

      <FAB
        icon="plus"
        style={[localStyles.fab, { backgroundColor: theme.colors.primary }]}
        onPress={() => navigation.navigate('AddTransaction')}
      />
    </SafeAreaView>
  );
}

const localStyles = StyleSheet.create({
  container: { flex: 1 },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingText: { marginTop: 16, fontSize: 16 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  headerText: { marginLeft: 12, flex: 1 },
  welcomeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  welcomeText: { fontSize: 12, opacity: 0.8 },
  apiIndicator: { marginLeft: 4 },
  nameText: { fontSize: 16, fontWeight: '600' },
  scrollView: { flex: 1, paddingHorizontal: 20 },
  scrollContent: { paddingBottom: 100 },
  balanceCard: {
    marginBottom: 16,
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  balanceContent: { padding: 24 },
  balanceToggle: { alignSelf: 'center', alignItems: 'center', marginBottom: 16 },
  balanceToggleText: { color: 'rgba(255, 255, 255, 0.9)', fontSize: 16, fontWeight: '600', marginBottom: 2 },
  balanceToggleHint: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 12 },
  mainBalanceContainer: { alignItems: 'center', marginBottom: 20 },
  balanceLabel: { color: 'rgba(255, 255, 255, 0.8)', fontSize: 14, fontWeight: '500', marginBottom: 6, textAlign: 'center' },
  balanceAmountLarge: { fontSize: 36, fontWeight: 'bold', textAlign: 'center' },
  balanceMetricsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  balanceMetricLeft: { flex: 1, alignItems: 'flex-start' },
  balanceMetricCenter: { flex: 1, alignItems: 'center' },
  balanceMetricRight: { flex: 1, alignItems: 'flex-end' },
  balanceMetricLabel: { color: 'rgba(255, 255, 255, 0.7)', fontSize: 12, marginBottom: 4, textAlign: 'center' },
  balanceMetricAmount: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  card: {
    marginBottom: 16,
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardContent: { padding: 20 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  cardTitle: { fontSize: 18, fontWeight: 'bold' },
  cardSubtitle: { fontSize: 14, marginBottom: 16 },
  categoryBudgetItem: { marginBottom: 16 },
  categoryBudgetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  categoryBudgetLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  categoryColorDot: { width: 12, height: 12, borderRadius: 6, marginRight: 8 },
  categoryBudgetName: { fontSize: 16, fontWeight: '500', flex: 1 },
  categoryBudgetAmount: { fontSize: 14, fontWeight: '600' },
  progressBar: { height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  progressFill: { height: '100%', borderRadius: 3 },
  categoryBudgetPercentage: { fontSize: 12 },
  emptyState: { alignItems: 'center', paddingVertical: 20 },
  emptyText: { fontSize: 16, marginBottom: 4, fontWeight: '500' },
  emptySubtext: { fontSize: 14, textAlign: 'center' },
  transactionItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  transactionLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  transactionIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  transactionIconText: { fontSize: 18, fontWeight: 'bold' },
  transactionDetails: { flex: 1 },
  transactionDescription: { fontSize: 16, fontWeight: '500', marginBottom: 2 },
  transactionMeta: { fontSize: 12, opacity: 0.8 },
  transactionAmount: { fontSize: 16, fontWeight: '600' },
  fab: { position: 'absolute', margin: 16, right: 0, bottom: 100 },
});