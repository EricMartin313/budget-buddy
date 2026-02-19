// backend/src/models/index.js
const { sequelize } = require('../config/database');

// Import models
const User = require('./User');
const Transaction = require('./Transaction');
const Category = require('./Category');

// Define associations
User.hasMany(Transaction, {
  foreignKey: 'userId',
  as: 'transactions',
  onDelete: 'CASCADE'
});

User.hasMany(Category, {
  foreignKey: 'userId',
  as: 'categories',
  onDelete: 'CASCADE'
});

Transaction.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user'
});

Transaction.belongsTo(Category, {
  foreignKey: 'categoryId',
  as: 'category'
});

Category.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user'
});

Category.hasMany(Transaction, {
  foreignKey: 'categoryId',
  as: 'transactions',
  onDelete: 'SET NULL'
});

// Self-referencing for subcategories
Category.hasMany(Category, {
  foreignKey: 'parentId',
  as: 'subcategories',
  onDelete: 'CASCADE'
});

Category.belongsTo(Category, {
  foreignKey: 'parentId',
  as: 'parent'
});

module.exports = {
  sequelize,
  User,
  Transaction,
  Category
};