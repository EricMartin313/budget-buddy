// backend/src/models/Category.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Category = sequelize.define('Category', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },

    name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
            notEmpty: {
                msg: 'Category name is required'
            },
            len: {
                args: [1, 100],
                msg: 'Category name must be between 1 and 100 characters'
            }
        }
    },

    monthlyBudget: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0,
        allowNull: false,
        validate: {
            // min: {
            // args: 0,
            // msg: 'Monthly budget must be 0 or greater'
            // }
        }
    },

    color: {
        type: DataTypes.STRING(7),
        defaultValue: '#3b82f6',
        allowNull: false,
        validate: {
            is: {
                args: /^#[0-9A-Fa-f]{6}$/,
                msg: 'Color must be a valid hex color (e.g., #3b82f6)'
            }
        }
    },

    icon: {
        type: DataTypes.STRING(50),
        defaultValue: 'folder',
        allowNull: false,
        validate: {
            len: {
                args: [1, 50],
                msg: 'Icon name must be between 1 and 50 characters'
            }
        }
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

    parentId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
            model: 'Categories',
            key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
    }
}, {
    tableName: 'categories',
    timestamps: true,
    indexes: [
        {
            fields: ['userId']
        },
        {
            fields: ['parentId']
        },
        {
            fields: ['userId', 'name'],
            unique: true
        }
    ]
});

module.exports = Category;