// src/middleware/validation.js - FIXED VERSION
const Joi = require('joi');

// Transaction validation schemas
const transactionCreateSchema = Joi.object({
    description: Joi.string().trim().min(1).max(255).required().messages({
        'string.empty': 'Description is required',
        'string.min': 'Description cannot be empty',
        'string.max': 'Description cannot exceed 255 characters'
    }),

    amount: Joi.number().required().messages({
        'number.base': 'Amount must be a number',
        'any.required': 'Amount is required'
    }),

    date: Joi.date().iso().required().messages({
        'date.base': 'Date must be a valid date',
        'date.format': 'Date must be in ISO format (YYYY-MM-DD)',
        'any.required': 'Date is required'
    }),

    // Make categoryId optional and allow null
    categoryId: Joi.string().uuid().allow(null).optional().messages({
        'string.uuid': 'Category ID must be a valid UUID'
    }),

    // Make these optional with defaults
    paymentMethod: Joi.string().valid(
        'cash', 'credit_card', 'debit_card', 'bank_transfer',
        'digital_wallet', 'check', 'other'
    ).default('other').optional(),

    tags: Joi.array().items(Joi.string()).allow(null).optional(),
    notes: Joi.string().max(1000).allow('').allow(null).optional(),

    // Don't allow userId in request body - it comes from auth token
    userId: Joi.forbidden().messages({
        'any.unknown': 'User ID should not be provided in request body'
    })
});

const transactionUpdateSchema = Joi.object({
    description: Joi.string().trim().min(1).max(255).optional(),
    amount: Joi.number().optional(),
    date: Joi.date().iso().optional(),
    categoryId: Joi.string().uuid().allow(null).optional(),
    paymentMethod: Joi.string().valid(
        'cash', 'credit_card', 'debit_card', 'bank_transfer',
        'digital_wallet', 'check', 'other'
    ).optional(),
    tags: Joi.array().items(Joi.string()).allow(null).optional(),
    notes: Joi.string().max(1000).allow('').allow(null).optional(),
    userId: Joi.forbidden()
});

// Category validation schemas
const categoryCreateSchema = Joi.object({
    name: Joi.string().trim().min(1).max(100).required().messages({
        'string.empty': 'Category name is required',
        'string.min': 'Category name cannot be empty',
        'string.max': 'Category name cannot exceed 100 characters'
    }),

    monthlyBudget: Joi.number().min(0).required().messages({
        'number.base': 'Monthly budget must be a number',
        'number.min': 'Monthly budget cannot be negative',
        'any.required': 'Monthly budget is required'
    }),

    color: Joi.string().pattern(/^#[0-9A-F]{6}$/i).default('#3b82f6').messages({
        'string.pattern.base': 'Color must be a valid hex color (e.g., #3b82f6)'
    }),

    icon: Joi.string().max(50).default('folder').optional(),
    parentId: Joi.string().uuid().allow(null).optional(),
    userId: Joi.forbidden()
});

const categoryUpdateSchema = Joi.object({
    name: Joi.string().trim().min(1).max(100).optional(),
    monthlyBudget: Joi.number().min(0).optional(),
    color: Joi.string().pattern(/^#[0-9A-F]{6}$/i).optional(),
    icon: Joi.string().max(50).optional(),
    parentId: Joi.string().uuid().allow(null).optional(),
    userId: Joi.forbidden()
});

// User validation schemas  
const userRegisterSchema = Joi.object({
    firstName: Joi.string().trim().min(1).max(50).required(),
    lastName: Joi.string().trim().min(1).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required()
});

const userLoginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
});

const userUpdateSchema = Joi.object({
    firstName: Joi.string().trim().min(1).max(50).optional(),
    lastName: Joi.string().trim().min(1).max(50).optional(),
    email: Joi.string().email().optional()
});

const passwordChangeSchema = Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).required()
});

// Pagination schema
const paginationSchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(50)
});

// Validation middleware factory
const validate = (schema, source = 'body') => {
    return (req, res, next) => {
        const data = source === 'query' ? req.query : req.body;

        const { error, value } = schema.validate(data, {
            abortEarly: false,
            stripUnknown: true,
            allowUnknown: false
        });

        if (error) {
            const details = error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message
            }));

            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                details: details
            });
        }

        // Replace the request data with validated data
        if (source === 'query') {
            req.query = value;
        } else {
            req.body = value;
        }

        next();
    };
};

// Export validation middleware functions
module.exports = {
    // Transaction validation
    validateTransactionCreate: validate(transactionCreateSchema),
    validateTransactionUpdate: validate(transactionUpdateSchema),

    // Category validation  
    validateCategoryCreate: validate(categoryCreateSchema),
    validateCategoryUpdate: validate(categoryUpdateSchema),

    // User validation
    validateUserRegister: validate(userRegisterSchema),
    validateUserLogin: validate(userLoginSchema),
    validateUserUpdate: validate(userUpdateSchema),
    validatePasswordChange: validate(passwordChangeSchema),

    // Pagination
    validatePagination: validate(paginationSchema, 'query'),

    // Schemas (for testing)
    schemas: {
        transactionCreate: transactionCreateSchema,
        transactionUpdate: transactionUpdateSchema,
        categoryCreate: categoryCreateSchema,
        categoryUpdate: categoryUpdateSchema,
        userRegister: userRegisterSchema,
        userLogin: userLoginSchema,
        userUpdate: userUpdateSchema,
        passwordChange: passwordChangeSchema,
        pagination: paginationSchema
    }
};