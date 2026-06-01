const { pool } = require('../config/database');
const moment = require('moment');

const VAT_RATES = {
  'Electronics': 0.18,
  'Household Goods': 0.18,
  'Office Supplies': 0.18,
  'Food & Beverages': 0.00,
};

const getSalesOrders = async (req, res) => {
  const { search, status, page = 1, limit = 20, startDate, endDate } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT so.*, c.firstName, c.lastName, c.telephone as customerPhone
    FROM sales_orders so
    LEFT JOIN customers c ON so.customerID = c.customerID
    WHERE 1=1
  `;
  const params = [];

  if (search) {
    query += ' AND (c.firstName LIKE ? OR c.lastName LIKE ? OR so.orderID LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (status) { query += ' AND so.status = ?'; params.push(status); }
  if (startDate) { query += ' AND so.orderDate >= ?'; params.push(startDate); }
  if (endDate) { query += ' AND so.orderDate <= ?'; params.push(endDate); }

  const countQuery = query.replace('SELECT so.*, c.firstName, c.lastName, c.telephone as customerPhone', 'SELECT COUNT(*) as total');

  try {
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0].total;

    query += ' ORDER BY so.createdAt DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await pool.execute(query, params);

    return res.status(200).json({
      success: true,
      data: rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Get orders error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getOrderById = async (req, res) => {
  const { id } = req.params;
  try {
    const [orderRows] = await pool.execute(
      `SELECT so.*, c.firstName, c.lastName, c.telephone, c.email, c.address, c.district
       FROM sales_orders so
       LEFT JOIN customers c ON so.customerID = c.customerID
       WHERE so.orderID = ?`,
      [id]
    );
    if (orderRows.length === 0) return res.status(404).json({ success: false, message: 'Order not found.' });

    const [itemRows] = await pool.execute(
      `SELECT oi.*, p.productName, p.category
       FROM order_items oi
       LEFT JOIN products p ON oi.productID = p.productID
       WHERE oi.orderID = ?`,
      [id]
    );

    return res.status(200).json({ success: true, data: { ...orderRows[0], items: itemRows } });
  } catch (error) {
    console.error('Get order error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const createSalesOrder = async (req, res) => {
  const { customerID, orderDate, items, status = 'Pending' } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ success: false, message: 'Order must have at least one item.' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let totalAmount = 0;
    let vatAmount = 0;

    const enrichedItems = [];
    for (const item of items) {
      const [productRows] = await conn.execute(
        'SELECT * FROM products WHERE productID = ? FOR UPDATE',
        [item.productID]
      );
      if (productRows.length === 0) throw new Error(`Product ID ${item.productID} not found.`);
      const product = productRows[0];

      if (product.stockQuantity < item.quantity) {
        throw new Error(`Insufficient stock for product: ${product.productName}. Available: ${product.stockQuantity}`);
      }

      const vatRate = VAT_RATES[product.category] || 0;
      const baseAmount = product.unitPrice * item.quantity;
      const itemVat = baseAmount * vatRate;
      const subtotal = baseAmount + itemVat;

      totalAmount += subtotal;
      vatAmount += itemVat;

      enrichedItems.push({ ...item, unitPrice: product.unitPrice, vatRate, subtotal, productName: product.productName });
    }

    const [orderResult] = await conn.execute(
      'INSERT INTO sales_orders (orderDate, totalAmount, vatAmount, status, customerID) VALUES (?, ?, ?, ?, ?)',
      [orderDate || moment().format('YYYY-MM-DD'), totalAmount, vatAmount, status, customerID || null]
    );
    const orderID = orderResult.insertId;

    for (const item of enrichedItems) {
      await conn.execute(
        'INSERT INTO order_items (orderID, productID, quantity, unitPrice, vatRate, subtotal) VALUES (?, ?, ?, ?, ?, ?)',
        [orderID, item.productID, item.quantity, item.unitPrice, item.vatRate, item.subtotal]
      );

      await conn.execute(
        'UPDATE products SET stockQuantity = stockQuantity - ? WHERE productID = ?',
        [item.quantity, item.productID]
      );

      await conn.execute(
        'INSERT INTO stock_out (productID, quantityRemoved, salesOrderID, dateRemoved, removedBy) VALUES (?, ?, ?, ?, ?)',
        [item.productID, item.quantity, orderID, orderDate || moment().format('YYYY-MM-DD'), req.session.user?.fullName || 'System']
      );
    }

    await conn.commit();
    return res.status(201).json({ success: true, message: 'Sales order created successfully.', orderID });
  } catch (error) {
    await conn.rollback();
    console.error('Create order error:', error);
    return res.status(400).json({ success: false, message: error.message || 'Failed to create order.' });
  } finally {
    conn.release();
  }
};

const updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['Pending', 'Confirmed', 'Delivered', 'Cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status.' });
  }

  try {
    const [result] = await pool.execute(
      'UPDATE sales_orders SET status = ? WHERE orderID = ?',
      [status, id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Order not found.' });
    return res.status(200).json({ success: true, message: 'Order status updated.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const deleteOrder = async (req, res) => {
  const { id } = req.params;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [itemRows] = await conn.execute(
      'SELECT * FROM order_items WHERE orderID = ?', [id]
    );

    for (const item of itemRows) {
      await conn.execute(
        'UPDATE products SET stockQuantity = stockQuantity + ? WHERE productID = ?',
        [item.quantity, item.productID]
      );
    }

    await conn.execute('DELETE FROM sales_orders WHERE orderID = ?', [id]);
    await conn.commit();
    return res.status(200).json({ success: true, message: 'Order deleted and stock restored.' });
  } catch (error) {
    await conn.rollback();
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  } finally {
    conn.release();
  }
};

module.exports = { getSalesOrders, getOrderById, createSalesOrder, updateOrderStatus, deleteOrder };
