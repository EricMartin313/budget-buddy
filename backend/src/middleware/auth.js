// backend/src/middleware/auth.js
const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Authenticate JWT token
const authenticateToken = async (req, res, next) => {
    let token;

    // Check for token in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. No token provided.'
        });
    }

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Get user from token
        const user = await User.findByPk(decoded.id, {
            attributes: { exclude: ['password'] }
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Token is not valid - user not found'
            });
        }

        // Check if user is active
        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'User account has been deactivated'
            });
        }

        // Add user to request
        req.user = user;
        next();
    } catch (error) {
        console.error('Auth middleware error:', error);

        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token has expired'
            });
        }

        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token'
            });
        }

        res.status(401).json({
            success: false,
            message: 'Token is not valid'
        });
    }
};

// Check if user owns resource (for additional security)
const checkResourceOwnership = (resourceUserIdField = 'userId') => {
    return (req, res, next) => {
        // This middleware should be used after authenticateToken
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required'
            });
        }

        // Check if resource belongs to authenticated user
        // This can be used for additional checks in specific routes
        req.checkOwnership = (resource) => {
            return resource[resourceUserIdField] === req.user.id;
        };

        next();
    };
};

// Generate JWT token
const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || '24h'
    });
};

// Generate refresh token
const generateRefreshToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET + '_refresh', {
        expiresIn: '7d' // Refresh tokens last longer
    });
};

// Verify refresh token
const verifyRefreshToken = (refreshToken) => {
    try {
        return jwt.verify(refreshToken, process.env.JWT_SECRET + '_refresh');
    } catch (error) {
        throw new Error('Invalid refresh token');
    }
};

module.exports = {
    authenticateToken,
    checkResourceOwnership,
    generateToken,
    generateRefreshToken,
    verifyRefreshToken
};