// backend/src/middleware/notFound.js

// 404 handler for routes that don't exist
const notFound = (req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Route ${req.originalUrl} not found`,
        availableEndpoints: {
            health: 'GET /health',
            auth: {
                register: 'POST /api/v1/auth/register',
                login: 'POST /api/v1/auth/login',
                me: 'GET /api/v1/auth/me',
                logout: 'POST /api/v1/auth/logout',
                refresh: 'POST /api/v1/auth/refresh'
            },
            transactions: {
                getAll: 'GET /api/v1/transactions',
                create: 'POST /api/v1/transactions',
                getById: 'GET /api/v1/transactions/:id',
                update: 'PUT /api/v1/transactions/:id',
                delete: 'DELETE /api/v1/transactions/:id'
            },
            categories: {
                getAll: 'GET /api/v1/categories',
                create: 'POST /api/v1/categories',
                getById: 'GET /api/v1/categories/:id',
                update: 'PUT /api/v1/categories/:id',
                delete: 'DELETE /api/v1/categories/:id'
            }
        }
    });
};

module.exports = notFound;