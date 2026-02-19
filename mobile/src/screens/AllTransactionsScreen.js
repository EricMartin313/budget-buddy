import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, Alert, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
    Text,
    Card,
    Title,
    Button,
    ActivityIndicator,
    Menu,
    Divider,
    FAB,
    Searchbar,
    IconButton
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import apiService from '../services/apiService';
import { theme, styles } from '../theme/theme';

export default function AllTransactionsScreen({ navigation }) {
    const { user } = useAuth();

    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [transactions, setTransactions] = useState([]);
    const [filteredTransactions, setFilteredTransactions] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [showMenu, setShowMenu] = useState({});
    const [categories, setCategories] = useState([]);

    // Fallback data shown when the API is unreachable (e.g. first run, no network).
    // Tutorial IDs are prefixed with 'tut' so delete operations know not to call the API.
    const tutorialTransactions = [
        { id: 'tut1', description: 'Grocery Store', amount: -85.40, date: '2026-02-03', categoryName: 'Food' },
        { id: 'tut2', description: 'Salary Deposit', amount: 2250.00, date: '2026-02-01', categoryName: 'Income' },
        { id: 'tut3', description: 'Gas Station', amount: -45.20, date: '2026-01-31', categoryName: 'Transportation' },
        { id: 'tut4', description: 'Coffee Shop', amount: -12.75, date: '2026-01-30', categoryName: 'Food' },
        { id: 'tut5', description: 'Netflix Subscription', amount: -15.99, date: '2026-01-29', categoryName: 'Entertainment' },
        { id: 'tut6', description: 'Rent Payment', amount: -850.00, date: '2026-01-28', categoryName: 'Housing' },
        { id: 'tut7', description: 'Freelance Work', amount: 500.00, date: '2026-01-27', categoryName: 'Income' },
        { id: 'tut8', description: 'Uber Ride', amount: -25.30, date: '2026-01-26', categoryName: 'Transportation' },
        { id: 'tut9', description: 'Restaurant Dinner', amount: -67.89, date: '2026-01-25', categoryName: 'Food' },
        { id: 'tut10', description: 'Electric Bill', amount: -89.45, date: '2026-01-24', categoryName: 'Bills' },
    ];

    useEffect(() => {
        loadTransactions();
        loadCategories();
    }, []);

    // Re-filter whenever the search query or the underlying transaction list changes
    useEffect(() => {
        if (searchQuery) {
            const filtered = transactions.filter(transaction =>
                transaction.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (transaction.categoryName && transaction.categoryName.toLowerCase().includes(searchQuery.toLowerCase()))
            );
            setFilteredTransactions(filtered);
        } else {
            setFilteredTransactions(transactions);
        }
    }, [searchQuery, transactions]);

    const loadTransactions = async () => {
        try {
            setLoading(true);
            const response = await apiService.transactions.getAll();

            if (response.success && response.data) {
                setTransactions(response.data);
            } else {
                setTransactions(tutorialTransactions);
            }
        } catch (error) {
            console.error('Error loading transactions:', error);
            setTransactions(tutorialTransactions);
        } finally {
            setLoading(false);
        }
    };

    const loadCategories = async () => {
        try {
            const response = await apiService.categories.getAll();
            if (response.success) {
                setCategories(response.data || []);
            }
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    };

    const handleDeleteTransaction = async (transaction) => {
        Alert.alert(
            'Delete Transaction',
            `Are you sure you want to delete "${transaction.description}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        // Tutorial transactions only exist in local state — no API call needed
                        if (transaction.id.startsWith('tut')) {
                            setTransactions(prev => prev.filter(t => t.id !== transaction.id));
                            return;
                        }

                        try {
                            await apiService.transactions.delete(transaction.id);
                            setTransactions(prev => prev.filter(t => t.id !== transaction.id));
                            setShowMenu({});
                        } catch (error) {
                            console.error('Error deleting transaction:', error);
                            Alert.alert('Error', 'Failed to delete transaction. Please try again.');
                        }
                    }
                }
            ]
        );
    };

    const handleEditTransaction = (transaction) => {
        setShowMenu({});
        navigation.navigate('AddTransaction', { editMode: true, transaction });
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await loadTransactions();
        await loadCategories();
        setRefreshing(false);
    };

    const formatCurrency = (amount) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

    // Parse the YYYY-MM-DD string directly to avoid timezone offset shifting the
    // displayed day. Uses string comparison for Today/Yesterday rather than Date arithmetic.
    const formatDate = (dateString) => {
        if (!dateString) return '';

        try {
            const [year, month, day] = dateString.split('-').map(Number);
            const today = new Date();
            const pad = (n) => String(n).padStart(2, '0');

            const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = `${yesterday.getFullYear()}-${pad(yesterday.getMonth() + 1)}-${pad(yesterday.getDate())}`;

            if (dateString === todayStr) return 'Today';
            if (dateString === yesterdayStr) return 'Yesterday';

            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            return year === today.getFullYear()
                ? `${monthNames[month - 1]} ${day}`
                : `${monthNames[month - 1]} ${day}, ${year}`;
        } catch (error) {
            console.error('Error formatting date:', dateString, error);
            return dateString;
        }
    };

    const groupTransactionsByDate = (transactions) => {
        const groups = {};
        transactions.forEach(transaction => {
            const date = formatDate(transaction.date);
            if (!groups[date]) groups[date] = [];
            groups[date].push(transaction);
        });
        return groups;
    };

    const transactionGroups = groupTransactionsByDate(filteredTransactions);

    return (
        <SafeAreaView style={localStyles.container} edges={['top']}>
            <View style={localStyles.header}>
                <IconButton icon="arrow-left" size={24} onPress={() => navigation.goBack()} />
                <Title style={localStyles.title}>All Transactions</Title>
                <IconButton icon="plus" size={24} onPress={() => navigation.navigate('AddTransaction')} />
            </View>

            <View style={localStyles.searchContainer}>
                <Searchbar
                    placeholder="Search transactions..."
                    onChangeText={setSearchQuery}
                    value={searchQuery}
                    style={localStyles.searchbar}
                />
            </View>

            {loading ? (
                <View style={localStyles.loadingContainer}>
                    <ActivityIndicator size="large" />
                    <Text style={localStyles.loadingText}>Loading transactions...</Text>
                </View>
            ) : (
                <ScrollView
                    style={localStyles.scrollContainer}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                >
                    {Object.keys(transactionGroups).length === 0 ? (
                        <Card style={localStyles.emptyCard}>
                            <Card.Content>
                                <View style={localStyles.emptyContainer}>
                                    <Text style={localStyles.emptyText}>No transactions found</Text>
                                    <Button
                                        mode="contained"
                                        icon="plus"
                                        onPress={() => navigation.navigate('AddTransaction')}
                                        style={localStyles.emptyButton}
                                    >
                                        Add First Transaction
                                    </Button>
                                </View>
                            </Card.Content>
                        </Card>
                    ) : (
                        Object.keys(transactionGroups)
                            .sort((a, b) => {
                                // Pin Today and Yesterday to the top, then sort remaining dates descending
                                if (a === 'Today') return -1;
                                if (b === 'Today') return 1;
                                if (a === 'Yesterday') return -1;
                                if (b === 'Yesterday') return 1;
                                return new Date(b) - new Date(a);
                            })
                            .map(date => (
                                <View key={date} style={localStyles.dateGroup}>
                                    <Text style={localStyles.dateHeader}>{date}</Text>
                                    <Card style={localStyles.transactionsCard}>
                                        <Card.Content style={localStyles.cardContent}>
                                            {transactionGroups[date].map((transaction, index) => (
                                                <View key={transaction.id}>
                                                    <View style={localStyles.transactionItem}>
                                                        <TouchableOpacity
                                                            style={localStyles.transactionInfo}
                                                            onPress={() => handleEditTransaction(transaction)}
                                                        >
                                                            <Text style={localStyles.transactionDescription}>
                                                                {transaction.description}
                                                            </Text>
                                                            <Text style={localStyles.transactionCategory}>
                                                                {transaction.categoryName || 'Uncategorized'}
                                                            </Text>
                                                        </TouchableOpacity>

                                                        <View style={localStyles.transactionRight}>
                                                            <Text style={[
                                                                localStyles.transactionAmount,
                                                                { color: transaction.amount > 0 ? theme.colors.success : theme.colors.error }
                                                            ]}>
                                                                {transaction.amount > 0 ? '+' : ''}{formatCurrency(Math.abs(transaction.amount))}
                                                            </Text>

                                                            <Menu
                                                                visible={showMenu[transaction.id]}
                                                                onDismiss={() => setShowMenu(prev => ({ ...prev, [transaction.id]: false }))}
                                                                anchor={
                                                                    <IconButton
                                                                        icon="dots-vertical"
                                                                        size={20}
                                                                        onPress={() => setShowMenu(prev => ({ ...prev, [transaction.id]: true }))}
                                                                    />
                                                                }
                                                            >
                                                                <Menu.Item onPress={() => handleEditTransaction(transaction)} title="Edit" leadingIcon="pencil" />
                                                                <Menu.Item onPress={() => handleDeleteTransaction(transaction)} title="Delete" leadingIcon="delete" />
                                                            </Menu>
                                                        </View>
                                                    </View>
                                                    {index < transactionGroups[date].length - 1 && (
                                                        <Divider style={localStyles.divider} />
                                                    )}
                                                </View>
                                            ))}
                                        </Card.Content>
                                    </Card>
                                </View>
                            ))
                    )}
                </ScrollView>
            )}

            <FAB
                style={localStyles.fab}
                icon="plus"
                onPress={() => navigation.navigate('AddTransaction')}
            />
        </SafeAreaView>
    );
}

const localStyles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 8,
        paddingVertical: 8,
        backgroundColor: 'white',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    title: { fontSize: 20, fontWeight: 'bold' },
    searchContainer: { padding: 16, backgroundColor: 'white' },
    searchbar: { elevation: 0, backgroundColor: '#f5f5f5' },
    loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
    loadingText: { marginTop: 10, color: theme.colors.onSurface },
    scrollContainer: { flex: 1 },
    dateGroup: { marginBottom: 16 },
    dateHeader: {
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.colors.primary,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    transactionsCard: { marginHorizontal: 16, marginTop: 0 },
    cardContent: { paddingVertical: 8 },
    transactionItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
    transactionInfo: { flex: 1, paddingRight: 16 },
    transactionDescription: { fontSize: 16, fontWeight: '500', lineHeight: 20, color: theme.colors.onSurface },
    transactionCategory: { fontSize: 12, color: theme.colors.onSurface, opacity: 0.7, marginTop: 4, lineHeight: 16 },
    transactionRight: { alignItems: 'flex-end', flexDirection: 'row', alignItems: 'center' },
    transactionAmount: { fontSize: 16, fontWeight: '600', lineHeight: 20, marginRight: 8 },
    divider: { marginVertical: 4 },
    emptyCard: { margin: 16, marginTop: 32 },
    emptyContainer: { alignItems: 'center', paddingVertical: 40 },
    emptyText: { fontSize: 16, color: theme.colors.onSurface, marginBottom: 20, textAlign: 'center' },
    emptyButton: { marginTop: 10 },
    fab: { position: 'absolute', margin: 16, right: 0, bottom: 0, backgroundColor: theme.colors.primary },
});