const { Sequelize } = require('sequelize');

// Environment variables
const {
  DB_HOST = 'localhost',
  DB_PORT = 3306,
  DB_NAME = 'budget_buddy_dev',
  DB_USER = 'root',
  DB_PASS = '',
  NODE_ENV = 'development'
} = process.env;

// Create Sequelize instance
const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
  host: DB_HOST,
  port: parseInt(DB_PORT, 10),
  dialect: 'mysql',
  logging: NODE_ENV === 'development' ? console.log : false,
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});

// Test database connection
const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log(`✅ Connected to MySQL database: ${DB_NAME}`);
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    
    if (error.original?.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('Check your database credentials in .env file');
    } else if (error.original?.code === 'ER_BAD_DB_ERROR') {
      console.error(`Database '${DB_NAME}' does not exist. Please create it:
      mysql -u ${DB_USER} -p
      CREATE DATABASE ${DB_NAME};`);
    }
    
    throw error;
  }
};

module.exports = { sequelize, connectDB };
