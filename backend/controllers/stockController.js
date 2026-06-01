const { pool } = require('../config/database');
const moment = require('moment');

// Stock In
const getStockIn = async (req, res) => {
  const { page = 1, limit = 20, startDate, endDate, productID } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT si.*, p.productName, p.category, s.supplierName
    FROM stock_in si
    LEFT JOIN products p ON si.productID = p.productID
    LEFT JOIN suppliers s ON si.supplierID = s.supplierID
    WHERE 1=1
  `;
  const params = [];

  if (productID) { query += ' AND si.productID = ?'; params.push(productID); }
  if (startDate) { query += ' AND si.dateReceived >= ?'; params.push(startDate); }
  if (endDate) { query += ' AND si.dateReceived <= ?'; params.push(endDate); }

  const countQuery = query.replace('SELECT si.*, p.productName, p.category, s.supplierName', 'SELECT COUNT(*) as total');

  try {
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0].total;

    query += ' ORDER BY si.createdAt DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await pool.execute(query, params);
    return res.status(200).json({
      success: true, data: rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const createStockIn = async (req, res) => {
  const { productID, quantityAdded, supplierID, dateReceived, notes } = req.body;

  if (!productID || !quantityAdded || quantityAdded <= 0) {
    return res.status(400).json({ success: false, message: 'Product and quantity are required.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.execute(
      'INSERT INTO stock_in (productID, quantityAdded, supplierID, dateReceived, receivedBy, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [productID, quantityAdded, supplierID || null,
       dateReceived || moment().format('YYYY-MM-DD'),
       req.session.user?.fullName || 'System', notes || null]
    );

    await conn.execute(
      'UPDATE products SET stockQuantity = stockQuantity + ? WHERE productID = ?',
      [quantityAdded, productID]
    );

    await conn.commit();
    return res.status(201).json({ success: true, message: 'Stock added successfully.', stockInID: result.insertId });
  } catch (error) {
    await conn.rollback();
    console.error('Stock in error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  } finally {
    conn.release();
  }
};

// Stock Out
const getStockOut = async (req, res) => {
  const { page = 1, limit = 20, startDate, endDate, productID } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT so.*, p.productName, p.category, ord.orderID as relatedOrder
    FROM stock_out so
    LEFT JOIN products p ON so.productID = p.productID
    LEFT JOIN sales_orders ord ON so.salesOrderID = ord.orderID
    WHERE 1=1
  `;
  const params = [];

  if (productID) { query += ' AND so.productID = ?'; params.push(productID); }
  if (startDate) { query += ' AND so.dateRemoved >= ?'; params.push(startDate); }
  if (endDate) { query += ' AND so.dateRemoved <= ?'; params.push(endDate); }

  const countQuery = query.replace('SELECT so.*, p.productName, p.category, ord.orderID as relatedOrder', 'SELECT COUNT(*) as total');

  try {
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0].total;

    query += ' ORDER BY so.createdAt DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await pool.execute(query, params);
    return res.status(200).json({
      success: true, data: rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// Summary
const getStockSummary = async (req, res) => {
  try {
    const [inSummary] = await pool.execute(
      'SELECT SUM(quantityAdded) as totalIn, COUNT(*) as transactions FROM stock_in'
    );
    const [outSummary] = await pool.execute(
      'SELECT SUM(quantityRemoved) as totalOut, COUNT(*) as transactions FROM stock_out'
    );
    const [lowStock] = await pool.execute(
      'SELECT * FROM products WHERE stockQuantity <= 10 ORDER BY stockQuantity ASC'
    );
    return res.status(200).json({
      success: true,
      data: {
        totalStockIn: inSummary[0].totalIn || 0,
        stockInTransactions: inSummary[0].transactions || 0,
        totalStockOut: outSummary[0].totalOut || 0,
        stockOutTransactions: outSummary[0].transactions || 0,
        lowStockProducts: lowStock,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

module.exports = { getStockIn, createStockIn, getStockOut, getStockSummary };
