const express = require('express');
const { Op } = require('sequelize');
const { authenticateToken } = require('../middleware/auth');
const { validateCategoryCreate, validateCategoryUpdate } = require('../middleware/validation');
const { Category, Transaction } = require('../models');

const router = express.Router();

// All category routes require a valid JWT
router.use(authenticateToken);

// GET /api/v1/categories
router.get('/', async (req, res) => {
    try {
        const categories = await Category.findAll({
            where: { userId: req.user.id },
            order: [['name', 'ASC']]
        });

        res.json({ success: true, data: categories });
    } catch (error) {
        console.error('Error fetching categories:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch categories',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// POST /api/v1/categories
router.post('/', validateCategoryCreate, async (req, res) => {
    try {
        // Enforce unique category names per user at the application level
        // (a DB unique constraint on [name, userId] provides a second layer)
        const existingCategory = await Category.findOne({
            where: { name: req.body.name, userId: req.user.id }
        });

        if (existingCategory) {
            return res.status(400).json({ success: false, message: 'A category with this name already exists' });
        }

        const category = await Category.create({ ...req.body, userId: req.user.id });

        res.status(201).json({ success: true, message: 'Category created successfully', data: category });
    } catch (error) {
        console.error('Error creating category:', error);

        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                details: error.errors.map(err => ({ field: err.path, message: err.message }))
            });
        }

        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ success: false, message: 'A category with this name already exists' });
        }

        res.status(500).json({
            success: false,
            message: 'Failed to create category',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// GET /api/v1/categories/:id
router.get('/:id', async (req, res) => {
    try {
        const category = await Category.findOne({
            where: { id: req.params.id, userId: req.user.id }
        });

        if (!category) {
            return res.status(404).json({ success: false, message: 'Category not found' });
        }

        res.json({ success: true, data: category });
    } catch (error) {
        console.error('Error fetching category:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch category',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// PUT /api/v1/categories/:id
router.put('/:id', validateCategoryUpdate, async (req, res) => {
    try {
        const category = await Category.findOne({
            where: { id: req.params.id, userId: req.user.id }
        });

        if (!category) {
            return res.status(404).json({ success: false, message: 'Category not found' });
        }

        // Only check for name conflicts if the name is actually being changed
        if (req.body.name && req.body.name !== category.name) {
            const nameConflict = await Category.findOne({
                where: { name: req.body.name, userId: req.user.id, id: { [Op.ne]: req.params.id } }
            });

            if (nameConflict) {
                return res.status(400).json({ success: false, message: 'A category with this name already exists' });
            }
        }

        await category.update(req.body);
        res.json({ success: true, message: 'Category updated successfully', data: category });
    } catch (error) {
        console.error('Error updating category:', error);

        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                details: error.errors.map(err => ({ field: err.path, message: err.message }))
            });
        }

        res.status(500).json({
            success: false,
            message: 'Failed to update category',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// DELETE /api/v1/categories/:id
router.delete('/:id', async (req, res) => {
    try {
        const category = await Category.findOne({
            where: { id: req.params.id, userId: req.user.id }
        });

        if (!category) {
            return res.status(404).json({ success: false, message: 'Category not found' });
        }

        // Prevent orphaning transactions — require the user to reassign or delete
        // associated transactions before the category can be removed.
        const transactionCount = await Transaction.count({ where: { categoryId: req.params.id } });

        if (transactionCount > 0) {
            return res.status(400).json({
                success: false,
                message: `Cannot delete category with ${transactionCount} associated transactions. Reassign or delete those transactions first.`
            });
        }

        await category.destroy();
        res.json({ success: true, message: 'Category deleted successfully' });
    } catch (error) {
        console.error('Error deleting category:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete category',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// POST /api/v1/categories/bulk
// Used on first login to seed a default set of categories for a new user
router.post('/bulk', async (req, res) => {
    try {
        const { categories } = req.body;

        if (!categories || !Array.isArray(categories)) {
            return res.status(400).json({ success: false, message: 'Categories array is required' });
        }

        const createdCategories = [];

        for (const categoryData of categories) {
            try {
                // Skip silently if this category name already exists for the user
                const existing = await Category.findOne({
                    where: { name: categoryData.name, userId: req.user.id }
                });

                if (!existing) {
                    const category = await Category.create({ ...categoryData, userId: req.user.id });
                    createdCategories.push(category);
                }
            } catch (error) {
                console.error(`Error creating category "${categoryData.name}":`, error);
            }
        }

        res.status(201).json({
            success: true,
            message: `Created ${createdCategories.length} categories`,
            data: createdCategories
        });
    } catch (error) {
        console.error('Error creating bulk categories:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create categories',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

module.exports = router;