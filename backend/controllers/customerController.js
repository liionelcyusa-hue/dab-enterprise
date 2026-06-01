const { pool } = require('../config/database');

const getCustomers = async (req, res) => {
  const { search, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  let query = 'SELECT * FROM customers WHERE 1=1';
  const params = [];

  if (search) {
    query += ' AND (firstName LIKE ? OR lastName LIKE ? OR telephone LIKE ? OR email LIKE ? OR district LIKE ?)';
    const s = `%${search}%`;
    params.push(s, s, s, s, s);
  }

  const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as total');

  try {
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0].total;

    query += ' ORDER BY createdAt DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await pool.execute(query, params);

    return res.status(200).json({
      success: true,
      data: rows,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Get customers error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getCustomerById = async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.execute('SELECT * FROM customers WHERE customerID = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Customer not found.' });
    return res.status(200).json({ success: true, data: rows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const createCustomer = async (req, res) => {
  const { firstName, lastName, telephone, email, address, district } = req.body;
  if (!firstName || !lastName) {
    return res.status(400).json({ success: false, message: 'First name and last name are required.' });
  }
  try {
    const [result] = await pool.execute(
      'INSERT INTO customers (firstName, lastName, telephone, email, address, district) VALUES (?, ?, ?, ?, ?, ?)',
      [firstName, lastName, telephone || null, email || null, address || null, district || null]
    );
    return res.status(201).json({ success: true, message: 'Customer created successfully.', customerID: result.insertId });
  } catch (error) {
    console.error('Create customer error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const updateCustomer = async (req, res) => {
  const { id } = req.params;
  const { firstName, lastName, telephone, email, address, district } = req.body;
  try {
    const [result] = await pool.execute(
      'UPDATE customers SET firstName=?, lastName=?, telephone=?, email=?, address=?, district=? WHERE customerID=?',
      [firstName, lastName, telephone || null, email || null, address || null, district || null, id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Customer not found.' });
    return res.status(200).json({ success: true, message: 'Customer updated successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const deleteCustomer = async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await pool.execute('DELETE FROM customers WHERE customerID = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Customer not found.' });
    return res.status(200).json({ success: true, message: 'Customer deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getCustomerOrders = async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.execute(
      `SELECT so.*, c.firstName, c.lastName
       FROM sales_orders so
       LEFT JOIN customers c ON so.customerID = c.customerID
       WHERE so.customerID = ?
       ORDER BY so.orderDate DESC`,
      [id]
    );
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

module.exports = { getCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer, getCustomerOrders };
