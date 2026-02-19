import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Dimensions, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
    Text,
    Card,
    Title,
    Button,
    ActivityIndicator,
    Portal,
    Modal,
    TextInput,
    IconButton,
    Divider,
    Chip
} from 'react-native-paper';
import { PieChart, BarChart } from 'react-native-chart-kit';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import apiService from '../services/apiService';

const screenWidth = Dimensions.get('window').width;

export default function AnalyticsScreen({ navigation, route }) {
    const { user } = useAuth();
    const { theme, isDarkMode } = useTheme();
    const [loading, setLoading] = useState(true);
    const [transactions, setTransactions] = useState([]);
    const [categories, setCategories] = useState([]);
    const [monthlyData, setMonthlyData] = useState([]);

    // Toggle between current month and all-time views on the pie chart
    const [timePeriod, setTimePeriod] = useState('total'); // 'month' | 'total'

    // Demo mode is activated from the Dashboard when the user has no real data yet
    const showTutorialData = route?.params?.showTutorialData || false;

    const [showEditCategories, setShowEditCategories] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [showAddCategory, setShowAddCategory] = useState(false);

    const [editForm, setEditForm] = useState({ name: '', monthlyBudget: '', color: '#3b82f6' });
    const [addCategoryForm, setAddCategoryForm] = useState({ name: '', monthlyBudget: '', color: '#3b82f6' });

    const categoryColors = [
        '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6',
        '#ef4444', '#ec4899', '#06b6d4', '#84cc16'
    ];

    // Sample data used in demo mode to illustrate the analytics UI before a user has transactions
    const tutorialData = {
        categories: [
            { id: 'tutorial-1', name: 'Food & Dining', monthlyBudget: 500, budget: 500, color: '#10b981', spent: 324.50 },
            { id: 'tutorial-2', name: 'Transportation', monthlyBudget: 300, budget: 300, color: '#f59e0b', spent: 89.25 },
            { id: 'tutorial-3', name: 'Shopping', monthlyBudget: 200, budget: 200, color: '#8b5cf6', spent: 156.80 },
            { id: 'tutorial-4', name: 'Entertainment', monthlyBudget: 150, budget: 150, color: '#ec4899', spent: 78.40 },
        ],
        transactions: [
            { id: 'tutorial-1', description: 'Starbucks Coffee', amount: -4.50, date: '2024-02-11', categoryName: 'Food & Dining' },
            { id: 'tutorial-2', description: 'Grocery Store', amount: -85.30, date: '2024-02-10', categoryName: 'Food & Dining' },
            { id: 'tutorial-3', description: 'Gas Station', amount: -45.00, date: '2024-02-10', categoryName: 'Transportation' },
            { id: 'tutorial-4', description: 'Monthly Salary', amount: 3500.00, date: '2024-02-01', categoryName: null },
            { id: 'tutorial-5', description: 'Netflix Subscription', amount: -15.99, date: '2024-02-01', categoryName: 'Entertainment' },
            { id: 'tutorial-6', description: 'Freelance Work', amount: 1200.00, date: '2024-02-05', categoryName: null },
            { id: 'tutorial-7', description: 'Amazon Purchase', amount: -67.99, date: '2024-02-09', categoryName: 'Shopping' },
            { id: 'tutorial-8', description: 'Movie Tickets', amount: -28.50, date: '2024-02-08', categoryName: 'Entertainment' },
        ]
    };

    useEffect(() => {
        loadData();
    }, [showTutorialData]);

    const loadData = async () => {
        try {
            setLoading(true);

            if (showTutorialData) {
                loadTutorialData();
            } else {
                const [transactionsRes, categoriesRes] = await Promise.all([
                    apiService.transactions.getAll(),
                    apiService.categories.getAll()
                ]);

                if (transactionsRes.success && categoriesRes.success) {
                    const realTransactions = transactionsRes.data || [];
                    const realCategories = categoriesRes.data || [];
                    setTransactions(realTransactions);
                    setCategories(realCategories);
                    processMonthlyData(realTransactions);
                } else {
                    setTransactions([]);
                    setCategories([]);
                    setMonthlyData([]);
                }
            }
        } catch (error) {
            console.error('Error loading analytics data:', error);
            if (showTutorialData) {
                loadTutorialData();
            } else {
                setTransactions([]);
                setCategories([]);
                setMonthlyData([]);
            }
        } finally {
            setLoading(false);
        }
    };

    const loadTutorialData = () => {
        setCategories(tutorialData.categories);
        setTransactions(tutorialData.transactions);
        processMonthlyData(tutorialData.transactions);
        setLoading(false);
    };

    // Build a rolling 6-month expense total for the bar chart.
    // Only negative amounts (expenses) are counted.
    const processMonthlyData = (transactionData) => {
        const monthlySpending = {};
        const now = new Date();

        for (let i = 5; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            monthlySpending[monthKey] = 0;
        }

        transactionData.forEach(transaction => {
            const amount = parseFloat(transaction.amount);
            if (!isNaN(amount) && amount < 0) {
                const date = new Date(transaction.date);
                const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                if (monthlySpending.hasOwnProperty(monthKey)) {
                    monthlySpending[monthKey] += Math.abs(amount);
                }
            }
        });

        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const chartData = Object.entries(monthlySpending).map(([month, amount]) => {
            const [, monthNum] = month.split('-');
            return { month: monthNames[parseInt(monthNum) - 1], amount: Math.round(amount) };
        });

        setMonthlyData(chartData);
    };

    // Aggregate expenses by category for the pie chart.
    // The `population` field name is required by react-native-chart-kit's PieChart API.
    const getSpendingByCategory = () => {
        const categorySpending = {};
        let totalSpending = 0;

        const filteredTransactions = timePeriod === 'month'
            ? transactions.filter(transaction => {
                const transactionDate = new Date(transaction.date);
                const now = new Date();
                return transactionDate.getMonth() === now.getMonth() &&
                    transactionDate.getFullYear() === now.getFullYear();
            })
            : transactions;

        filteredTransactions.forEach(transaction => {
            const amount = parseFloat(transaction.amount);
            if (!isNaN(amount) && amount < 0) {
                const expenseAmount = Math.abs(amount);
                totalSpending += expenseAmount;

                const categoryName = transaction.categoryName || 'Uncategorized';
                const category = categories.find(c => c.name === categoryName);
                const color = category?.color || '#94a3b8';

                if (!categorySpending[categoryName]) {
                    categorySpending[categoryName] = { amount: 0, color, count: 0 };
                }
                categorySpending[categoryName].amount += expenseAmount;
                categorySpending[categoryName].count += 1;
            }
        });

        const pieData = Object.entries(categorySpending)
            .map(([name, data]) => ({
                name,
                population: Math.round(data.amount),
                color: data.color,
                legendFontColor: theme.colors.textPrimary,
                legendFontSize: 14,
            }))
            .sort((a, b) => b.population - a.population);

        return { pieData, totalSpending };
    };

    // Calculate both monthly and all-time income/expense totals in one pass
    const calculateSummary = () => {
        const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
        let totalIncome = 0, totalExpenses = 0, monthlyIncome = 0, monthlyExpenses = 0;

        transactions.forEach(transaction => {
            const transactionDate = new Date(transaction.date);
            const amount = parseFloat(transaction.amount);

            if (!isNaN(amount)) {
                if (amount > 0) {
                    totalIncome += amount;
                    if (transactionDate >= firstDayOfMonth) monthlyIncome += amount;
                } else {
                    totalExpenses += Math.abs(amount);
                    if (transactionDate >= firstDayOfMonth) monthlyExpenses += Math.abs(amount);
                }
            }
        });

        return {
            totalIncome: Math.round(totalIncome),
            totalExpenses: Math.round(totalExpenses),
            monthlyIncome: Math.round(monthlyIncome),
            monthlyExpenses: Math.round(monthlyExpenses),
            netIncome: Math.round(totalIncome - totalExpenses),
            monthlyNet: Math.round(monthlyIncome - monthlyExpenses)
        };
    };

    const handleAddNewCategory = async () => {
        if (showTutorialData) {
            Alert.alert('Demo Mode', 'Category creation is not available in demo mode. Switch to real data mode in Dashboard to add categories.');
            return;
        }

        if (!addCategoryForm.name.trim() || !addCategoryForm.monthlyBudget) {
            Alert.alert('Missing Information', 'Please fill in all fields');
            return;
        }

        try {
            const categoryData = {
                name: addCategoryForm.name.trim(),
                monthlyBudget: parseFloat(addCategoryForm.monthlyBudget),
                color: addCategoryForm.color
            };

            const response = await apiService.categories.create(categoryData);

            if (response.success) {
                await loadData();
                setAddCategoryForm({ name: '', monthlyBudget: '', color: '#3b82f6' });
                setShowAddCategory(false);
                Alert.alert('Success', 'Category added successfully!');
            } else {
                throw new Error(response.message || 'Failed to create category');
            }
        } catch (error) {
            console.error('Error creating category:', error);
            Alert.alert('Error', 'Failed to create category. Please try again.');
        }
    };

    const handleEditCategory = (category) => {
        if (showTutorialData) {
            Alert.alert('Demo Mode', 'Category editing is not available in demo mode.');
            return;
        }
        setEditingCategory(category);
        setEditForm({
            name: category.name,
            monthlyBudget: category.monthlyBudget.toString(),
            color: category.color
        });
    };

    const handleUpdateCategory = async () => {
        try {
            const response = await apiService.categories.update(editingCategory.id, {
                name: editForm.name,
                monthlyBudget: parseFloat(editForm.monthlyBudget),
                color: editForm.color
            });

            if (response.success) {
                await loadData();
                setEditingCategory(null);
                setEditForm({ name: '', monthlyBudget: '', color: '#3b82f6' });
            }
        } catch (error) {
            console.error('Error updating category:', error);
        }
    };

    const handleDeleteCategory = async (categoryId) => {
        if (showTutorialData) {
            Alert.alert('Demo Mode', 'Category deletion is not available in demo mode.');
            return;
        }

        // Mirror the backend constraint — block deletion if transactions exist,
        // and offer a shortcut to navigate there to reassign them.
        const hasTransactions = transactions.some(t => t.categoryId === categoryId);

        if (hasTransactions) {
            Alert.alert(
                'Cannot Delete Category',
                'This category has associated transactions. Reassign or delete those transactions first.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    {
                        text: 'View Transactions',
                        onPress: () => { setShowEditCategories(false); navigation.navigate('AllTransactions'); }
                    }
                ]
            );
            return;
        }

        Alert.alert(
            'Delete Category',
            `Are you sure you want to delete "${categories.find(c => c.id === categoryId)?.name}"? This action cannot be undone.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const response = await apiService.categories.delete(categoryId);
                            if (response.success) await loadData();
                        } catch (error) {
                            console.error('Error deleting category:', error);
                        }
                    }
                }
            ]
        );
    };

    const { pieData, totalSpending } = getSpendingByCategory();
    const summary = calculateSummary();

    const chartConfig = {
        backgroundGradientFrom: theme.colors.surface,
        backgroundGradientTo: theme.colors.surface,
        color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
        strokeWidth: 2,
        barPercentage: 0.7,
        useShadowColorFromDataset: false,
        decimalPlaces: 0,
        propsForLabels: { fontSize: 12, fill: theme.colors.textPrimary }
    };

    if (loading) {
        return (
            <SafeAreaView style={[localStyles.container, { backgroundColor: theme.colors.screenBackground }]}>
                <View style={localStyles.centerContent}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                    <Text style={[localStyles.loadingText, { color: theme.colors.textSecondary }]}>
                        Loading analytics...
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={[localStyles.container, { backgroundColor: theme.colors.screenBackground }]}>
            <View style={[localStyles.header, { backgroundColor: theme.colors.screenBackground }]}>
                <IconButton icon="arrow-left" iconColor={theme.colors.textPrimary} onPress={() => navigation.goBack()} />
                <Text style={[localStyles.headerTitle, { color: theme.colors.textPrimary }]}>Analytics</Text>
                {showTutorialData ? (
                    <Chip
                        mode="flat"
                        icon="school"
                        style={[localStyles.demoChip, { backgroundColor: '#ddd6fe' }]}
                        textStyle={{ color: '#7c3aed', fontSize: 10 }}
                        compact
                    >
                        <Text>Demo</Text>
                    </Chip>
                ) : (
                    <View style={localStyles.placeholder} />
                )}
            </View>

            <ScrollView style={localStyles.scrollView} showsVerticalScrollIndicator={false}>
                {transactions.length === 0 ? (
                    <Card style={[localStyles.card, { backgroundColor: theme.colors.surface }]}>
                        <Card.Content style={localStyles.emptyState}>
                            <Text style={[localStyles.emptyText, { color: theme.colors.textPrimary }]}>
                                {showTutorialData ? 'No demo transaction data available' : 'No transaction data available'}
                            </Text>
                            <Text style={[localStyles.emptySubtext, { color: theme.colors.textSecondary }]}>
                                {showTutorialData
                                    ? 'Switch to real data mode to see your actual analytics'
                                    : 'Add some transactions to see your spending analytics'
                                }
                            </Text>
                            <Button mode="contained" onPress={() => navigation.navigate('AddTransaction')} style={localStyles.emptyButton}>
                                <Text style={{ color: 'white' }}>Add Transaction</Text>
                            </Button>
                        </Card.Content>
                    </Card>
                ) : (
                    <>
                        {/* Summary cards — monthly and all-time at a glance */}
                        <View style={localStyles.summaryContainer}>
                            <Card style={[localStyles.summaryCard, { backgroundColor: theme.colors.surface }]}>
                                <Card.Content style={localStyles.summaryContent}>
                                    <Text style={[localStyles.summaryLabel, { color: theme.colors.textSecondary }]}>This Month</Text>
                                    <Text style={[localStyles.summaryAmount, { color: summary.monthlyNet >= 0 ? theme.colors.success : theme.colors.error }]}>
                                        ${summary.monthlyNet >= 0 ? '+' : ''}{summary.monthlyNet}
                                    </Text>
                                    <Text style={[localStyles.summarySubtext, { color: theme.colors.textSecondary }]}>
                                        ${summary.monthlyIncome} in - ${summary.monthlyExpenses} out
                                    </Text>
                                </Card.Content>
                            </Card>

                            <Card style={[localStyles.summaryCard, { backgroundColor: theme.colors.surface }]}>
                                <Card.Content style={localStyles.summaryContent}>
                                    <Text style={[localStyles.summaryLabel, { color: theme.colors.textSecondary }]}>Total Balance</Text>
                                    <Text style={[localStyles.summaryAmount, { color: summary.netIncome >= 0 ? theme.colors.success : theme.colors.error }]}>
                                        ${summary.netIncome >= 0 ? '+' : ''}{summary.netIncome}
                                    </Text>
                                    <Text style={[localStyles.summarySubtext, { color: theme.colors.textSecondary }]}>
                                        ${summary.totalIncome} in - ${summary.totalExpenses} out
                                    </Text>
                                </Card.Content>
                            </Card>
                        </View>

                        {pieData.length > 0 && (
                            <Card style={[localStyles.card, { backgroundColor: theme.colors.surface }]}>
                                <Card.Content style={localStyles.cardContent}>
                                    <View style={localStyles.cardHeader}>
                                        <Text style={[localStyles.cardTitle, { color: theme.colors.textPrimary }]}>
                                            Spending by Category
                                        </Text>
                                        <IconButton
                                            icon="pencil"
                                            iconColor={showTutorialData ? theme.colors.outline : theme.colors.primary}
                                            size={20}
                                            onPress={() => setShowEditCategories(true)}
                                            style={localStyles.editButton}
                                        />
                                    </View>

                                    {/* Custom toggle instead of a SegmentedButtons component to avoid
                                        opacity animation issues on some Android versions */}
                                    <View style={[localStyles.customToggle, { backgroundColor: theme.colors.surfaceVariant }]}>
                                        {[['month', 'This Month'], ['total', 'All Time']].map(([value, label]) => (
                                            <TouchableOpacity
                                                key={value}
                                                onPress={() => setTimePeriod(value)}
                                                style={[
                                                    localStyles.toggleButton,
                                                    timePeriod === value && { backgroundColor: theme.colors.primary }
                                                ]}
                                            >
                                                <Text style={[
                                                    localStyles.toggleText,
                                                    { color: timePeriod === value ? 'white' : theme.colors.textPrimary }
                                                ]}>
                                                    {label}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>

                                    <View style={localStyles.pieChartWrapper}>
                                        <PieChart
                                            data={pieData}
                                            width={screenWidth - 40}
                                            height={220}
                                            chartConfig={chartConfig}
                                            accessor="population"
                                            backgroundColor="transparent"
                                            paddingLeft="0"
                                            center={[(screenWidth - 40) / 2 - 80, 0]}
                                            absolute
                                            hasLegend={false}
                                        />
                                    </View>

                                    <View style={localStyles.legendContainer}>
                                        {pieData.map((item, index) => {
                                            const percentage = totalSpending > 0 ? ((item.population / totalSpending) * 100) : 0;
                                            return (
                                                <View key={index} style={localStyles.legendItem}>
                                                    <View style={localStyles.legendLeft}>
                                                        <View style={[localStyles.legendDot, { backgroundColor: item.color }]} />
                                                        <Text style={[localStyles.legendText, { color: theme.colors.textPrimary }]}>
                                                            {item.name}
                                                        </Text>
                                                    </View>
                                                    <View style={localStyles.legendRight}>
                                                        <Text style={[localStyles.legendAmount, { color: theme.colors.textPrimary }]}>
                                                            ${item.population}
                                                        </Text>
                                                        <Text style={[localStyles.legendPercent, { color: theme.colors.textSecondary }]}>
                                                            {percentage.toFixed(1)}%
                                                        </Text>
                                                    </View>
                                                </View>
                                            );
                                        })}
                                    </View>
                                </Card.Content>
                            </Card>
                        )}

                        {monthlyData.some(d => d.amount > 0) && (
                            <Card style={[localStyles.card, { backgroundColor: theme.colors.surface }]}>
                                <Card.Content style={localStyles.cardContent}>
                                    <Text style={[localStyles.cardTitle, { color: theme.colors.textPrimary }]}>
                                        Monthly Spending Trend
                                    </Text>
                                    <Text style={[localStyles.cardSubtitle, { color: theme.colors.textSecondary }]}>
                                        Last 6 months
                                    </Text>
                                    <BarChart
                                        data={{
                                            labels: monthlyData.map(d => d.month),
                                            datasets: [{ data: monthlyData.map(d => d.amount) }]
                                        }}
                                        width={screenWidth - 80}
                                        height={220}
                                        chartConfig={chartConfig}
                                        style={localStyles.chart}
                                        showValuesOnTopOfBars={true}
                                        fromZero={true}
                                    />
                                </Card.Content>
                            </Card>
                        )}
                    </>
                )}
            </ScrollView>

            {/* Manage Categories modal */}
            <Portal>
                <Modal
                    visible={showEditCategories}
                    onDismiss={() => setShowEditCategories(false)}
                    contentContainerStyle={[localStyles.fixedModal, { backgroundColor: theme.colors.surface }]}
                >
                    <View style={localStyles.modalHeader}>
                        <Text style={[localStyles.modalTitle, { color: theme.colors.textPrimary }]}>
                            {showTutorialData ? 'Demo Categories (Read Only)' : 'Manage Categories'}
                        </Text>
                        <IconButton icon="close" onPress={() => setShowEditCategories(false)} iconColor={theme.colors.textPrimary} />
                    </View>

                    {!showTutorialData && (
                        <Button
                            mode="contained"
                            onPress={() => { setShowEditCategories(false); setShowAddCategory(true); }}
                            style={[localStyles.addButton, { backgroundColor: theme.colors.primary }]}
                            icon="plus"
                        >
                            <Text style={{ color: 'white' }}>Add New Category</Text>
                        </Button>
                    )}

                    <ScrollView style={localStyles.fixedScrollView} showsVerticalScrollIndicator={true}>
                        {categories.map((category, index) => {
                            const hasTransactions = transactions.some(t => t.categoryId === category.id);
                            return (
                                <View key={category.id}>
                                    <View style={localStyles.categoryRow}>
                                        <View style={localStyles.categoryInfo}>
                                            <View style={[localStyles.categoryColorDot, { backgroundColor: category.color }]} />
                                            <View style={localStyles.categoryDetails}>
                                                <Text style={[localStyles.categoryRowName, { color: theme.colors.textPrimary }]}>
                                                    {category.name}
                                                </Text>
                                                <Text style={[localStyles.categoryRowBudget, { color: theme.colors.textSecondary }]}>
                                                    ${category.monthlyBudget}/month
                                                    {hasTransactions && <Text style={{ color: theme.colors.primary }}> • Has transactions</Text>}
                                                    {showTutorialData && <Text style={{ color: theme.colors.outline }}> • Demo data</Text>}
                                                </Text>
                                            </View>
                                        </View>
                                        <View style={localStyles.categoryActions}>
                                            <IconButton
                                                icon="pencil"
                                                size={18}
                                                onPress={() => handleEditCategory(category)}
                                                iconColor={showTutorialData ? theme.colors.outline : theme.colors.primary}
                                            />
                                            <IconButton
                                                icon="delete"
                                                size={18}
                                                onPress={() => handleDeleteCategory(category.id)}
                                                iconColor={showTutorialData || hasTransactions ? theme.colors.outline : theme.colors.error}
                                            />
                                        </View>
                                    </View>
                                    {index < categories.length - 1 && (
                                        <Divider style={[localStyles.categoryDivider, { backgroundColor: theme.colors.outline }]} />
                                    )}
                                </View>
                            );
                        })}
                        <View style={localStyles.bottomSpacer} />
                    </ScrollView>
                </Modal>
            </Portal>

            {/* Add Category modal */}
            <Portal>
                <Modal
                    visible={showAddCategory}
                    onDismiss={() => setShowAddCategory(false)}
                    contentContainerStyle={[localStyles.addCategoryModal, { backgroundColor: theme.colors.surface }]}
                >
                    <View style={localStyles.modalHeader}>
                        <Text style={[localStyles.modalTitle, { color: theme.colors.textPrimary }]}>Add New Category</Text>
                        <IconButton icon="close" onPress={() => setShowAddCategory(false)} iconColor={theme.colors.textPrimary} />
                    </View>

                    <TextInput
                        mode="outlined"
                        label="Category Name"
                        value={addCategoryForm.name}
                        onChangeText={(text) => setAddCategoryForm({ ...addCategoryForm, name: text })}
                        style={localStyles.addCategoryInput}
                        placeholder="e.g., Healthcare"
                        activeOutlineColor={theme.colors.primary}
                    />
                    <TextInput
                        mode="outlined"
                        label="Monthly Budget"
                        value={addCategoryForm.monthlyBudget}
                        onChangeText={(text) => setAddCategoryForm({ ...addCategoryForm, monthlyBudget: text })}
                        keyboardType="decimal-pad"
                        style={localStyles.addCategoryInput}
                        placeholder="e.g., 500.00"
                        activeOutlineColor={theme.colors.primary}
                    />

                    <Text style={[localStyles.colorLabel, { color: theme.colors.textPrimary }]}>Color</Text>
                    <View style={localStyles.colorPicker}>
                        {categoryColors.map(color => (
                            <TouchableOpacity
                                key={color}
                                onPress={() => setAddCategoryForm({ ...addCategoryForm, color })}
                                style={[
                                    localStyles.colorButton,
                                    {
                                        backgroundColor: color,
                                        borderColor: addCategoryForm.color === color ? theme.colors.textPrimary : 'transparent',
                                        borderWidth: addCategoryForm.color === color ? 3 : 0
                                    }
                                ]}
                            />
                        ))}
                    </View>

                    <View style={localStyles.addCategoryActions}>
                        <Button mode="outlined" onPress={() => setShowAddCategory(false)} style={localStyles.addCategoryButton} textColor={theme.colors.textPrimary}>
                            <Text>Cancel</Text>
                        </Button>
                        <Button mode="contained" onPress={handleAddNewCategory} style={[localStyles.addCategoryButton, { backgroundColor: theme.colors.primary }]}>
                            <Text style={{ color: 'white' }}>Add Category</Text>
                        </Button>
                    </View>
                </Modal>
            </Portal>

            {/* Edit single Category modal */}
            <Portal>
                <Modal
                    visible={!!editingCategory}
                    onDismiss={() => setEditingCategory(null)}
                    contentContainerStyle={[localStyles.editModal, { backgroundColor: theme.colors.surface }]}
                >
                    {editingCategory && (
                        <>
                            <Text style={[localStyles.modalTitle, { color: theme.colors.textPrimary }]}>
                                Edit {editingCategory.name}
                            </Text>

                            <TextInput
                                mode="outlined"
                                label="Category Name"
                                value={editForm.name}
                                onChangeText={(text) => setEditForm({ ...editForm, name: text })}
                                style={localStyles.editInput}
                                activeOutlineColor={theme.colors.primary}
                            />
                            <TextInput
                                mode="outlined"
                                label="Monthly Budget"
                                value={editForm.monthlyBudget}
                                onChangeText={(text) => setEditForm({ ...editForm, monthlyBudget: text })}
                                keyboardType="decimal-pad"
                                style={localStyles.editInput}
                                activeOutlineColor={theme.colors.primary}
                            />

                            <Text style={[localStyles.colorLabel, { color: theme.colors.textPrimary }]}>Color</Text>
                            <View style={localStyles.colorPicker}>
                                {categoryColors.map(color => (
                                    <TouchableOpacity
                                        key={color}
                                        onPress={() => setEditForm({ ...editForm, color })}
                                        style={[
                                            localStyles.colorButton,
                                            {
                                                backgroundColor: color,
                                                borderColor: editForm.color === color ? theme.colors.textPrimary : 'transparent',
                                                borderWidth: editForm.color === color ? 3 : 0
                                            }
                                        ]}
                                    />
                                ))}
                            </View>

                            <View style={localStyles.editActions}>
                                <Button mode="outlined" onPress={() => setEditingCategory(null)} style={localStyles.editButton} textColor={theme.colors.textPrimary}>
                                    <Text>Cancel</Text>
                                </Button>
                                <Button mode="contained" onPress={handleUpdateCategory} style={[localStyles.editButton, { backgroundColor: theme.colors.primary }]}>
                                    <Text style={{ color: 'white' }}>Save Changes</Text>
                                </Button>
                            </View>
                        </>
                    )}
                </Modal>
            </Portal>
        </SafeAreaView>
    );
}

const localStyles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    headerTitle: { fontSize: 20, fontWeight: 'bold' },
    demoChip: { height: 24 },
    placeholder: { width: 48 },
    scrollView: { flex: 1, paddingHorizontal: 20 },
    centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    loadingText: { marginTop: 16, fontSize: 16 },
    card: {
        marginBottom: 20,
        borderRadius: 16,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    cardContent: { padding: 20 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
    cardTitle: { fontSize: 18, fontWeight: '600' },
    cardSubtitle: { fontSize: 14, marginBottom: 16 },
    editButton: { margin: 0 },
    customToggle: { flexDirection: 'row', borderRadius: 8, padding: 4, marginBottom: 16 },
    toggleButton: { flex: 1, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 6, alignItems: 'center' },
    toggleText: { fontSize: 14, fontWeight: '500' },
    summaryContainer: { flexDirection: 'row', gap: 12, marginBottom: 20 },
    summaryCard: { flex: 1, borderRadius: 12, elevation: 2 },
    summaryContent: { alignItems: 'center', padding: 16 },
    summaryLabel: { fontSize: 13, marginBottom: 4, fontWeight: '500' },
    summaryAmount: { fontSize: 22, fontWeight: 'bold', marginBottom: 4 },
    summarySubtext: { fontSize: 11, textAlign: 'center' },
    pieChartWrapper: { alignItems: 'center', justifyContent: 'center', marginBottom: 16, width: '100%', overflow: 'hidden' },
    legendContainer: { marginTop: 8 },
    legendItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, paddingHorizontal: 4 },
    legendLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    legendDot: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
    legendText: { fontSize: 14, flex: 1, fontWeight: '500' },
    legendRight: { alignItems: 'flex-end' },
    legendAmount: { fontSize: 14, fontWeight: '600' },
    legendPercent: { fontSize: 12 },
    chart: { marginVertical: 8, borderRadius: 16 },
    emptyState: { alignItems: 'center', paddingVertical: 40 },
    emptyText: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
    emptySubtext: { fontSize: 14, marginBottom: 16, textAlign: 'center' },
    emptyButton: { marginTop: 8, borderRadius: 12 },
    fixedModal: { margin: 20, borderRadius: 16, padding: 20, height: '70%' },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    modalTitle: { fontSize: 18, fontWeight: 'bold' },
    addButton: { marginBottom: 16, borderRadius: 8 },
    fixedScrollView: { flex: 1 },
    categoryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 4 },
    categoryDivider: { marginVertical: 4, height: 1 },
    categoryInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    categoryColorDot: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
    categoryDetails: { flex: 1 },
    categoryRowName: { fontSize: 15, fontWeight: '500' },
    categoryRowBudget: { fontSize: 12, marginTop: 2 },
    categoryActions: { flexDirection: 'row' },
    bottomSpacer: { height: 20 },
    addCategoryModal: { margin: 20, borderRadius: 16, padding: 20 },
    addCategoryInput: { marginBottom: 16 },
    colorLabel: { fontSize: 16, fontWeight: '500', marginBottom: 12 },
    colorPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
    colorButton: { width: 36, height: 36, borderRadius: 18 },
    addCategoryActions: { flexDirection: 'row', gap: 12 },
    addCategoryButton: { flex: 1 },
    editModal: { margin: 20, borderRadius: 16, padding: 20 },
    editInput: { marginBottom: 16 },
    editActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
});