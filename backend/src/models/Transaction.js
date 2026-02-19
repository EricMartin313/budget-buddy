// backend/src/models/Transaction.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Transaction = sequelize.define('Transaction', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },

    description: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'Description is required'
            },
            len: {
                args: [1, 255],
                msg: 'Description must be between 1 and 255 characters'
            }
        }
    },

    amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: {
            isDecimal: {
                msg: 'Amount must be a valid decimal number'
            },
            notNull: {
                msg: 'Amount is required'
            }
        }
    },

    date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        validate: {
            isDate: {
                msg: 'Date must be a valid date'
            }
        }
    },

    paymentMethod: {
        type: DataTypes.ENUM('cash', 'credit_card', 'debit_card', 'bank_transfer', 'digital_wallet', 'check', 'other'),
        defaultValue: 'other',
        allowNull: false
    },

    tags: {
        type: DataTypes.JSON,
        defaultValue: [],
        allowNull: true
    },

    notes: {
        type: DataTypes.TEXT,
        allowNull: true
    },

    userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'Users',
            key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
    },

    categoryId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
            model: 'Categories',
            key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
    }
}, {
    tableName: 'transactions',
    timestamps: true,
    indexes: [
        {
            fields: ['userId']
        },
        {
            fields: ['categoryId']
        },
        {
            fields: ['date']
        },
        {
            fields: ['userId', 'date']
        }
    ]
});

module.exports = Transaction;