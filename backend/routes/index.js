const express = require('express');
const router = express.Router();
const { isAuthenticated, isAdmin, isAdminOrManager } = require('../middleware/auth');

const { login, logout, getMe, register, createUser, getUsers } = require('../controllers/authController');
const { getProducts, getProductById, createProduct, updateProduct, deleteProduct } = require('../controllers/productController');
const { getCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer, getCustomerOrders } = require('../controllers/customerController');
const { getSuppliers, getSupplierById, createSupplier, updateSupplier, deleteSupplier } = require('../controllers/supplierController');
const { getSalesOrders, getOrderById, createSalesOrder, updateOrderStatus, deleteOrder } = require('../controllers/salesController');
const { getStockIn, createStockIn, getStockOut, getStockSummary } = require('../controllers/stockController');
const { getDashboardStats } = require('../controllers/dashboardController');
const {
  getMonthlySalesReport, getMonthlyRevenueReport, getInventoryReport,
  getStockInReport, getStockOutReport, getCustomerPurchaseReport, getSupplierDeliveryReport,
} = require('../controllers/reportController');

// Auth routes
router.post('/auth/login', login);
router.post('/auth/register', register);
router.post('/auth/logout', logout);
router.get('/auth/me', getMe);
router.post('/auth/users', isAuthenticated, isAdmin, createUser);
router.get('/auth/users', isAuthenticated, isAdmin, getUsers);

// Dashboard
router.get('/dashboard', isAuthenticated, getDashboardStats);

// Products
router.get('/products', isAuthenticated, getProducts);
router.get('/products/:id', isAuthenticated, getProductById);
router.post('/products', isAuthenticated, isAdminOrManager, createProduct);
router.put('/products/:id', isAuthenticated, isAdminOrManager, updateProduct);
router.delete('/products/:id', isAuthenticated, isAdmin, deleteProduct);

// Customers
router.get('/customers', isAuthenticated, getCustomers);
router.get('/customers/:id', isAuthenticated, getCustomerById);
router.get('/customers/:id/orders', isAuthenticated, getCustomerOrders);
router.post('/customers', isAuthenticated, createCustomer);
router.put('/customers/:id', isAuthenticated, updateCustomer);
router.delete('/customers/:id', isAuthenticated, isAdminOrManager, deleteCustomer);

// Suppliers
router.get('/suppliers', isAuthenticated, getSuppliers);
router.get('/suppliers/:id', isAuthenticated, getSupplierById);
router.post('/suppliers', isAuthenticated, isAdminOrManager, createSupplier);
router.put('/suppliers/:id', isAuthenticated, isAdminOrManager, updateSupplier);
router.delete('/suppliers/:id', isAuthenticated, isAdmin, deleteSupplier);

// Sales Orders
router.get('/sales', isAuthenticated, getSalesOrders);
router.get('/sales/:id', isAuthenticated, getOrderById);
router.post('/sales', isAuthenticated, createSalesOrder);
router.put('/sales/:id/status', isAuthenticated, isAdminOrManager, updateOrderStatus);
router.delete('/sales/:id', isAuthenticated, isAdmin, deleteOrder);

// Stock
router.get('/stock/summary', isAuthenticated, getStockSummary);
router.get('/stock/in', isAuthenticated, getStockIn);
router.post('/stock/in', isAuthenticated, isAdminOrManager, createStockIn);
router.get('/stock/out', isAuthenticated, getStockOut);

// Reports
router.get('/reports/sales', isAuthenticated, isAdminOrManager, getMonthlySalesReport);
router.get('/reports/revenue', isAuthenticated, isAdminOrManager, getMonthlyRevenueReport);
router.get('/reports/inventory', isAuthenticated, isAdminOrManager, getInventoryReport);
router.get('/reports/stock-in', isAuthenticated, isAdminOrManager, getStockInReport);
router.get('/reports/stock-out', isAuthenticated, isAdminOrManager, getStockOutReport);
router.get('/reports/customers', isAuthenticated, isAdminOrManager, getCustomerPurchaseReport);
router.get('/reports/suppliers', isAuthenticated, isAdminOrManager, getSupplierDeliveryReport);

module.exports = router;
