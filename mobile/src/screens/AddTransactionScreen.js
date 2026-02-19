import React, { useState, useEffect } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
    Text,
    TextInput,
    Button,
    Card,
    ActivityIndicator,
    IconButton,
    Menu,
    Portal,
    Modal
} from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import apiService from '../services/apiService';

export default function AddTransactionScreen({ navigation, route }) {
    const { editMode = false, transaction = null } = route.params || {};

    const { user } = useAuth();
    const { theme } = useTheme();
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState([]);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showCategoryMenu, setShowCategoryMenu] = useState(false);
    const [showAddCategory, setShowAddCategory] = useState(false);

    const [addCategoryForm, setAddCategoryForm] = useState({
        name: '',
        monthlyBudget: '',
        color: '#3b82f6'
    });

    const categoryColors = [
        '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6',
        '#ef4444', '#ec4899', '#06b6d4', '#84cc16'
    ];

    const [formData, setFormData] = useState({
        description: '',
        amount: '',
        categoryId: '',
        date: new Date(),
        type: 'expense'
    });

    useEffect(() => {
        loadCategories();
    }, []);

    // Populate the form when opening in edit mode.
    // The date from the API is a YYYY-MM-DD string. We parse the components
    // directly and set the time to noon to avoid DST boundary issues on any timezone.
    useEffect(() => {
        if (editMode && transaction) {
            const [year, month, day] = transaction.date.split('-').map(Number);
            const transactionDate = new Date(year, month - 1, day, 12, 0, 0, 0);

            setFormData({
                type: transaction.amount >= 0 ? 'income' : 'expense',
                amount: Math.abs(transaction.amount).toString(),
                description: transaction.description || '',
                categoryId: transaction.categoryId || '',
                date: transactionDate,
            });
        }
    }, [editMode, transaction]);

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

    const handleAddCategory = async () => {
        if (!addCategoryForm.name.trim() || !addCategoryForm.monthlyBudget) {
            Alert.alert('Error', 'Please fill in all fields');
            return;
        }

        try {
            const newCategory = {
                name: addCategoryForm.name.trim(),
                monthlyBudget: parseFloat(addCategoryForm.monthlyBudget),
                color: addCategoryForm.color
            };

            const response = await apiService.categories.create(newCategory);

            if (response.success) {
                const createdCategory = response.data || { ...newCategory, id: Date.now().toString() };
                setCategories([...categories, createdCategory]);
                setFormData({ ...formData, categoryId: createdCategory.id });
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

    const handleSubmit = async () => {
        if (!formData.description.trim() || !formData.amount) {
            Alert.alert('Error', 'Please fill in all required fields');
            return;
        }

        try {
            setLoading(true);

            // Ensure the sign matches the transaction type regardless of what the user typed
            let finalAmount = parseFloat(formData.amount);
            if (formData.type === 'expense' && finalAmount > 0) finalAmount = -finalAmount;
            if (formData.type === 'income' && finalAmount < 0) finalAmount = Math.abs(finalAmount);

            // Build the date string from components to avoid any timezone offset being
            // applied by toISOString(), which converts to UTC and can shift the date.
            const year = formData.date.getFullYear();
            const month = formData.date.getMonth() + 1;
            const day = formData.date.getDate();
            const apiDateString = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

            const transactionData = {
                description: formData.description.trim(),
                amount: finalAmount,
                categoryId: formData.categoryId || null,
                date: apiDateString
            };

            const response = editMode && transaction
                ? await apiService.transactions.update(transaction.id, transactionData)
                : await apiService.transactions.create(transactionData);

            if (response.success) {
                navigation.goBack();
            } else {
                throw new Error(response.message || `Failed to ${editMode ? 'update' : 'create'} transaction`);
            }
        } catch (error) {
            console.error(`Error ${editMode ? 'updating' : 'creating'} transaction:`, error);
            Alert.alert('Error', `Failed to ${editMode ? 'update' : 'add'} transaction. Please try again.`);
        } finally {
            setLoading(false);
        }
    };

    // Set the time to noon so that DST transitions (which happen at midnight/2am)
    // cannot cause the selected date to roll back to the previous day.
    const onDateChange = (event, selectedDate) => {
        setShowDatePicker(false);
        if (selectedDate && event.type !== 'dismissed') {
            const correctedDate = new Date(selectedDate);
            correctedDate.setHours(12, 0, 0, 0);
            setFormData({ ...formData, date: correctedDate });
        }
    };

    const formatDate = (date) => date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

    const getSelectedCategoryName = () => {
        if (!formData.categoryId) return 'No category';
        const category = categories.find(c => c.id === formData.categoryId);
        return category ? category.name : 'No category';
    };

    return (
        <SafeAreaView style={[localStyles.container, { backgroundColor: theme.colors.screenBackground }]}>
            <View style={[localStyles.header, { backgroundColor: theme.colors.screenBackground }]}>
                <IconButton icon="arrow-left" iconColor={theme.colors.textPrimary} onPress={() => navigation.goBack()} />
                <Text style={[localStyles.headerTitle, { color: theme.colors.textPrimary }]}>
                    {editMode ? 'Edit Transaction' : 'Add Transaction'}
                </Text>
                <View style={localStyles.placeholder} />
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={localStyles.keyboardView}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
            >
                <ScrollView
                    style={localStyles.scrollView}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={localStyles.scrollContent}
                >
                    <Card style={[localStyles.card, { backgroundColor: theme.colors.surface }]}>
                        <Card.Content style={localStyles.cardContent}>

                            {/* Transaction type — switching clears the category since income has no category */}
                            <View style={localStyles.inputContainer}>
                                <Text style={[localStyles.label, { color: theme.colors.textPrimary }]}>
                                    Transaction Type
                                </Text>
                                <View style={localStyles.typeToggle}>
                                    <TouchableOpacity
                                        onPress={() => setFormData({ ...formData, type: 'expense', categoryId: '' })}
                                        style={[
                                            localStyles.typeButton,
                                            localStyles.typeButtonLeft,
                                            {
                                                backgroundColor: formData.type === 'expense' ? theme.colors.error : theme.colors.surfaceVariant,
                                                borderColor: theme.colors.outline
                                            }
                                        ]}
                                    >
                                        <Text style={[
                                            localStyles.typeButtonText,
                                            { color: formData.type === 'expense' ? 'white' : theme.colors.textPrimary }
                                        ]}>
                                            Expense
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        onPress={() => setFormData({ ...formData, type: 'income', categoryId: '' })}
                                        style={[
                                            localStyles.typeButton,
                                            localStyles.typeButtonRight,
                                            {
                                                backgroundColor: formData.type === 'income' ? theme.colors.success : theme.colors.surfaceVariant,
                                                borderColor: theme.colors.outline
                                            }
                                        ]}
                                    >
                                        <Text style={[
                                            localStyles.typeButtonText,
                                            { color: formData.type === 'income' ? 'white' : theme.colors.textPrimary }
                                        ]}>
                                            Income
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={localStyles.inputContainer}>
                                <Text style={[localStyles.label, { color: theme.colors.textPrimary }]}>Description</Text>
                                <TextInput
                                    mode="outlined"
                                    value={formData.description}
                                    onChangeText={(text) => setFormData({ ...formData, description: text })}
                                    placeholder={formData.type === 'expense' ? "What did you spend on?" : "What income did you receive?"}
                                    style={localStyles.input}
                                    outlineColor={theme.colors.outline}
                                    activeOutlineColor={theme.colors.primary}
                                    textColor={theme.colors.textPrimary}
                                    disabled={loading}
                                />
                            </View>

                            <View style={localStyles.inputContainer}>
                                <Text style={[localStyles.label, { color: theme.colors.textPrimary }]}>Amount ($)</Text>
                                <TextInput
                                    mode="outlined"
                                    value={formData.amount}
                                    onChangeText={(text) => setFormData({ ...formData, amount: text })}
                                    placeholder="0.00"
                                    keyboardType="decimal-pad"
                                    style={localStyles.input}
                                    outlineColor={theme.colors.outline}
                                    activeOutlineColor={theme.colors.primary}
                                    textColor={theme.colors.textPrimary}
                                    disabled={loading}
                                />
                            </View>

                            {/* Category is only applicable to expenses */}
                            <View style={localStyles.inputContainer}>
                                <Text style={[localStyles.label, { color: theme.colors.textPrimary }]}>Category</Text>
                                {formData.type === 'expense' ? (
                                    <Menu
                                        visible={showCategoryMenu}
                                        onDismiss={() => setShowCategoryMenu(false)}
                                        anchor={
                                            <TouchableOpacity
                                                onPress={() => setShowCategoryMenu(true)}
                                                style={[
                                                    localStyles.menuButton,
                                                    { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }
                                                ]}
                                            >
                                                <Text style={[localStyles.menuButtonText, { color: theme.colors.textPrimary }]}>
                                                    {getSelectedCategoryName()}
                                                </Text>
                                                <IconButton icon="chevron-down" size={20} iconColor={theme.colors.textSecondary} />
                                            </TouchableOpacity>
                                        }
                                        contentStyle={{ backgroundColor: theme.colors.surface }}
                                    >
                                        {categories.map((category) => (
                                            <Menu.Item
                                                key={category.id}
                                                onPress={() => {
                                                    setFormData({ ...formData, categoryId: category.id });
                                                    setShowCategoryMenu(false);
                                                }}
                                                title={category.name}
                                                titleStyle={{ color: theme.colors.textPrimary }}
                                                leadingIcon={() => (
                                                    <View style={[localStyles.categoryDot, { backgroundColor: category.color }]} />
                                                )}
                                            />
                                        ))}
                                        <Menu.Item
                                            onPress={() => { setShowCategoryMenu(false); setShowAddCategory(true); }}
                                            title="Add New Category"
                                            titleStyle={{ color: theme.colors.primary }}
                                            leadingIcon="plus"
                                        />
                                    </Menu>
                                ) : (
                                    <TouchableOpacity
                                        disabled
                                        style={[
                                            localStyles.menuButton,
                                            { backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline, opacity: 0.6 }
                                        ]}
                                    >
                                        <Text style={[localStyles.menuButtonText, { color: theme.colors.textSecondary }]}>
                                            Income doesn't need a category
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </View>

                            <View style={localStyles.inputContainer}>
                                <Text style={[localStyles.label, { color: theme.colors.textPrimary }]}>Date</Text>
                                <TouchableOpacity
                                    onPress={() => setShowDatePicker(true)}
                                    style={[localStyles.dateButton, { backgroundColor: theme.colors.surface, borderColor: theme.colors.outline }]}
                                >
                                    <IconButton icon="calendar" size={20} iconColor={theme.colors.primary} />
                                    <Text style={[localStyles.dateButtonText, { color: theme.colors.textPrimary }]}>
                                        {formatDate(formData.date)}
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            <Button
                                mode="contained"
                                onPress={handleSubmit}
                                loading={loading}
                                disabled={loading}
                                style={[localStyles.submitButton, { backgroundColor: theme.colors.primary }]}
                                contentStyle={localStyles.submitContent}
                            >
                                <Text style={localStyles.submitText}>
                                    {editMode ? 'Update Transaction' : 'Add Transaction'}
                                </Text>
                            </Button>
                        </Card.Content>
                    </Card>
                </ScrollView>
            </KeyboardAvoidingView>

            {showDatePicker && (
                <DateTimePicker
                    value={formData.date}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={onDateChange}
                    maximumDate={new Date()}
                />
            )}

            <Portal>
                <Modal
                    visible={showAddCategory}
                    onDismiss={() => setShowAddCategory(false)}
                    contentContainerStyle={[localStyles.addCategoryModal, { backgroundColor: theme.colors.surface }]}
                >
                    <View style={localStyles.modalHeader}>
                        <Text style={[localStyles.modalTitle, { color: theme.colors.textPrimary }]}>
                            Add New Category
                        </Text>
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
                                        borderWidth: addCategoryForm.color === color ? 3 : 0,
                                    }
                                ]}
                            />
                        ))}
                    </View>

                    <View style={localStyles.addCategoryActions}>
                        <Button mode="outlined" onPress={() => setShowAddCategory(false)} style={localStyles.addCategoryButton}>
                            Cancel
                        </Button>
                        <Button
                            mode="contained"
                            onPress={handleAddCategory}
                            style={[localStyles.addCategoryButton, { backgroundColor: theme.colors.primary }]}
                        >
                            Add Category
                        </Button>
                    </View>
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
    placeholder: { width: 48 },
    keyboardView: { flex: 1 },
    scrollView: { flex: 1 },
    scrollContent: { padding: 20 },
    card: {
        borderRadius: 16,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
    },
    cardContent: { padding: 24 },
    inputContainer: { marginBottom: 20 },
    label: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
    input: { backgroundColor: 'transparent' },
    typeToggle: { flexDirection: 'row', borderRadius: 12, overflow: 'hidden' },
    typeButton: { flex: 1, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', borderWidth: 1 },
    typeButtonLeft: { borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0.5 },
    typeButtonRight: { borderTopLeftRadius: 0, borderBottomLeftRadius: 0, borderLeftWidth: 0.5 },
    typeButtonText: { fontSize: 16, fontWeight: '600' },
    menuButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderRadius: 8,
        paddingLeft: 16,
        paddingRight: 8,
        minHeight: 56,
    },
    menuButtonText: { fontSize: 16, flex: 1 },
    categoryDot: { width: 12, height: 12, borderRadius: 6, marginRight: 8 },
    dateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 8,
        paddingLeft: 12,
        paddingRight: 16,
        minHeight: 56,
    },
    dateButtonText: { fontSize: 16, flex: 1, marginLeft: 8 },
    submitButton: { marginTop: 24, borderRadius: 12 },
    submitContent: { paddingVertical: 8 },
    submitText: { fontSize: 16, fontWeight: '600', color: 'white' },
    addCategoryModal: { margin: 20, borderRadius: 16, padding: 20 },
    modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
    modalTitle: { fontSize: 18, fontWeight: 'bold' },
    addCategoryInput: { marginBottom: 16 },
    colorLabel: { fontSize: 16, fontWeight: '500', marginBottom: 12 },
    colorPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
    colorButton: { width: 36, height: 36, borderRadius: 18 },
    addCategoryActions: { flexDirection: 'row', gap: 12 },
    addCategoryButton: { flex: 1 },
});