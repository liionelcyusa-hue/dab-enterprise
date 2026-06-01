const { pool } = require('../config/database');
const moment = require('moment');

const getDashboardStats = async (req, res) => {
  try {
    const [[products]] = await pool.execute('SELECT COUNT(*) as total FROM products');
    const [[customers]] = await pool.execute('SELECT COUNT(*) as total FROM customers');
    const [[suppliers]] = await pool.execute('SELECT COUNT(*) as total FROM suppliers');
    const [[orders]] = await pool.execute('SELECT COUNT(*) as total FROM sales_orders');

    const currentMonth = moment().format('YYYY-MM');
    const [[monthlyRevenue]] = await pool.execute(
      `SELECT COALESCE(SUM(totalAmount), 0) as revenue
       FROM sales_orders
       WHERE DATE_FORMAT(orderDate, '%Y-%m') = ? AND status != 'Cancelled'`,
      [currentMonth]
    );

    const [[stockIn]] = await pool.execute(
      `SELECT COALESCE(SUM(quantityAdded), 0) as total FROM stock_in WHERE DATE_FORMAT(dateReceived, '%Y-%m') = ?`,
      [currentMonth]
    );
    const [[stockOut]] = await pool.execute(
      `SELECT COALESCE(SUM(quantityRemoved), 0) as total FROM stock_out WHERE DATE_FORMAT(dateRemoved, '%Y-%m') = ?`,
      [currentMonth]
    );

    const [lowStock] = await pool.execute(
      'SELECT * FROM products WHERE stockQuantity <= 10 ORDER BY stockQuantity ASC LIMIT 10'
    );

    const [recentOrders] = await pool.execute(
      `SELECT so.*, c.firstName, c.lastName
       FROM sales_orders so
       LEFT JOIN customers c ON so.customerID = c.customerID
       ORDER BY so.createdAt DESC LIMIT 10`
    );

    // Monthly revenue for last 6 months
    const [monthlyData] = await pool.execute(
      `SELECT DATE_FORMAT(orderDate, '%Y-%m') as month,
              COALESCE(SUM(totalAmount), 0) as revenue,
              COUNT(*) as orderCount
       FROM sales_orders
       WHERE orderDate >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
         AND status != 'Cancelled'
       GROUP BY DATE_FORMAT(orderDate, '%Y-%m')
       ORDER BY month ASC`
    );

    // Stock movement for last 6 months
    const [stockInMonthly] = await pool.execute(
      `SELECT DATE_FORMAT(dateReceived, '%Y-%m') as month,
              SUM(quantityAdded) as total
       FROM stock_in
       WHERE dateReceived >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY DATE_FORMAT(dateReceived, '%Y-%m')
       ORDER BY month ASC`
    );

    const [stockOutMonthly] = await pool.execute(
      `SELECT DATE_FORMAT(dateRemoved, '%Y-%m') as month,
              SUM(quantityRemoved) as total
       FROM stock_out
       WHERE dateRemoved >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY DATE_FORMAT(dateRemoved, '%Y-%m')
       ORDER BY month ASC`
    );

    return res.status(200).json({
      success: true,
      data: {
        totalProducts: products.total,
        totalCustomers: customers.total,
        totalSuppliers: suppliers.total,
        totalOrders: orders.total,
        monthlyRevenue: monthlyRevenue.revenue,
        monthlyStockIn: stockIn.total,
        monthlyStockOut: stockOut.total,
        lowStockAlerts: lowStock,
        recentOrders,
        monthlyData,
        stockInMonthly,
        stockOutMonthly,
      },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

module.exports = { getDashboardStats };
