const express = require('express');
const { Op } = require('sequelize');
const { authenticateToken } = require('../middleware/auth');
const { validateTransactionCreate, validateTransactionUpdate, validatePagination } = require('../middleware/validation');
const { Transaction, Category } = require('../models');

const router = express.Router();

// All transaction routes require a valid JWT
router.use(authenticateToken);

// GET /api/v1/transactions
router.get('/', validatePagination, async (req, res) => {
    try {
        const { page, limit } = req.query;
        const offset = (page - 1) * limit;

        const { count, rows: transactions } = await Transaction.findAndCountAll({
            where: { userId: req.user.id },
            include: [{
                model: Category,
                as: 'category',
                attributes: ['id', 'name', 'color', 'icon'],
                required: false  // LEFT JOIN — keep transactions that have no category
            }],
            order: [['date', 'DESC'], ['createdAt', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        // Flatten categoryName onto each transaction for easier frontend consumption
        const transactionsWithCategoryName = transactions.map(transaction => {
            const data = transaction.toJSON();
            data.categoryName = transaction.category ? transaction.category.name : null;
            return data;
        });

        res.json({
            success: true,
            data: transactionsWithCategoryName,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: count,
                totalPages: Math.ceil(count / limit)
            }
        });
    } catch (error) {
        console.error('Error fetching transactions:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch transactions',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// POST /api/v1/transactions
router.post('/', validateTransactionCreate, async (req, res) => {
    try {
        // userId always comes from the verified JWT, not the request body,
        // so a user cannot create transactions on behalf of another user.
        const transactionData = { ...req.body, userId: req.user.id };

        // Verify the category belongs to this user before associating it
        if (transactionData.categoryId) {
            const category = await Category.findOne({
                where: { id: transactionData.categoryId, userId: req.user.id }
            });

            if (!category) {
                return res.status(400).json({
                    success: false,
                    message: 'Category not found or does not belong to user'
                });
            }
        }

        const transaction = await Transaction.create(transactionData);

        // Re-fetch with category info so the response matches the GET shape
        const createdTransaction = await Transaction.findByPk(transaction.id, {
            include: [{
                model: Category,
                as: 'category',
                attributes: ['id', 'name', 'color', 'icon'],
                required: false
            }]
        });

        const result = createdTransaction.toJSON();
        result.categoryName = createdTransaction.category ? createdTransaction.category.name : null;

        res.status(201).json({ success: true, message: 'Transaction created successfully', data: result });
    } catch (error) {
        console.error('Error creating transaction:', error);

        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                details: error.errors.map(err => ({ field: err.path, message: err.message }))
            });
        }

        res.status(500).json({
            success: false,
            message: 'Failed to create transaction',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// GET /api/v1/transactions/:id
router.get('/:id', async (req, res) => {
    try {
        const transaction = await Transaction.findOne({
            where: { id: req.params.id, userId: req.user.id },
            include: [{
                model: Category,
                as: 'category',
                attributes: ['id', 'name', 'color', 'icon'],
                required: false
            }]
        });

        if (!transaction) {
            return res.status(404).json({ success: false, message: 'Transaction not found' });
        }

        const result = transaction.toJSON();
        result.categoryName = transaction.category ? transaction.category.name : null;

        res.json({ success: true, data: result });
    } catch (error) {
        console.error('Error fetching transaction:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch transaction',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// PUT /api/v1/transactions/:id
router.put('/:id', validateTransactionUpdate, async (req, res) => {
    try {
        const transaction = await Transaction.findOne({
            where: { id: req.params.id, userId: req.user.id }
        });

        if (!transaction) {
            return res.status(404).json({ success: false, message: 'Transaction not found' });
        }

        if (req.body.categoryId) {
            const category = await Category.findOne({
                where: { id: req.body.categoryId, userId: req.user.id }
            });

            if (!category) {
                return res.status(400).json({
                    success: false,
                    message: 'Category not found or does not belong to user'
                });
            }
        }

        await transaction.update(req.body);

        const updatedTransaction = await Transaction.findByPk(transaction.id, {
            include: [{
                model: Category,
                as: 'category',
                attributes: ['id', 'name', 'color', 'icon'],
                required: false
            }]
        });

        const result = updatedTransaction.toJSON();
        result.categoryName = updatedTransaction.category ? updatedTransaction.category.name : null;

        res.json({ success: true, message: 'Transaction updated successfully', data: result });
    } catch (error) {
        console.error('Error updating transaction:', error);

        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                details: error.errors.map(err => ({ field: err.path, message: err.message }))
            });
        }

        res.status(500).json({
            success: false,
            message: 'Failed to update transaction',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// DELETE /api/v1/transactions/:id
router.delete('/:id', async (req, res) => {
    try {
        const transaction = await Transaction.findOne({
            where: { id: req.params.id, userId: req.user.id }
        });

        if (!transaction) {
            return res.status(404).json({ success: false, message: 'Transaction not found' });
        }

        await transaction.destroy();
        res.json({ success: true, message: 'Transaction deleted successfully' });
    } catch (error) {
        console.error('Error deleting transaction:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete transaction',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// GET /api/v1/transactions/summary/monthly
router.get('/summary/monthly', async (req, res) => {
    try {
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const startOfNextMonth = new Date(startOfMonth);
        startOfNextMonth.setMonth(startOfNextMonth.getMonth() + 1);

        const transactions = await Transaction.findAll({
            where: {
                userId: req.user.id,
                date: { [Op.gte]: startOfMonth, [Op.lt]: startOfNextMonth }
            },
            include: [{
                model: Category,
                as: 'category',
                attributes: ['id', 'name', 'color'],
                required: false
            }]
        });

        const summary = {
            totalIncome: 0,
            totalExpenses: 0,
            categoryBreakdown: {},
            transactionCount: transactions.length
        };

        transactions.forEach(transaction => {
            if (transaction.amount > 0) {
                summary.totalIncome += transaction.amount;
            } else {
                summary.totalExpenses += Math.abs(transaction.amount);

                // Group expenses by category for the breakdown chart
                const categoryName = transaction.category ? transaction.category.name : 'Uncategorized';
                if (!summary.categoryBreakdown[categoryName]) {
                    summary.categoryBreakdown[categoryName] = {
                        amount: 0,
                        color: transaction.category?.color || '#gray',
                        count: 0
                    };
                }
                summary.categoryBreakdown[categoryName].amount += Math.abs(transaction.amount);
                summary.categoryBreakdown[categoryName].count += 1;
            }
        });

        summary.netIncome = summary.totalIncome - summary.totalExpenses;

        res.json({ success: true, data: summary });
    } catch (error) {
        console.error('Error fetching monthly summary:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch monthly summary',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

module.exports = router;