const { pool } = require('../config/database');

const getProducts = async (req, res) => {
  const { search, category, page = 1, limit = 20, lowStock } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT p.*, s.supplierName
    FROM products p
    LEFT JOIN suppliers s ON p.supplierID = s.supplierID
    WHERE 1=1
  `;
  const params = [];

  if (search) {
    query += ' AND (p.productName LIKE ? OR p.category LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) {
    query += ' AND p.category = ?';
    params.push(category);
  }
  if (lowStock === 'true') {
    query += ' AND p.stockQuantity <= 10';
  }

  const countQuery = query.replace('SELECT p.*, s.supplierName', 'SELECT COUNT(*) as total');

  try {
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0].total;

    query += ' ORDER BY p.createdAt DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await pool.execute(query, params);

    return res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get products error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getProductById = async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.execute(
      'SELECT p.*, s.supplierName FROM products p LEFT JOIN suppliers s ON p.supplierID = s.supplierID WHERE p.productID = ?',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    return res.status(200).json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Get product error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const createProduct = async (req, res) => {
  const { productName, category, unitPrice, stockQuantity, supplierID } = req.body;

  if (!productName || !category || unitPrice === undefined) {
    return res.status(400).json({ success: false, message: 'Product name, category, and unit price are required.' });
  }

  try {
    const [result] = await pool.execute(
      'INSERT INTO products (productName, category, unitPrice, stockQuantity, supplierID) VALUES (?, ?, ?, ?, ?)',
      [productName, category, unitPrice, stockQuantity || 0, supplierID || null]
    );
    return res.status(201).json({ success: true, message: 'Product created successfully.', productID: result.insertId });
  } catch (error) {
    console.error('Create product error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const updateProduct = async (req, res) => {
  const { id } = req.params;
  const { productName, category, unitPrice, stockQuantity, supplierID } = req.body;

  try {
    const [result] = await pool.execute(
      'UPDATE products SET productName=?, category=?, unitPrice=?, stockQuantity=?, supplierID=? WHERE productID=?',
      [productName, category, unitPrice, stockQuantity, supplierID || null, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    return res.status(200).json({ success: true, message: 'Product updated successfully.' });
  } catch (error) {
    console.error('Update product error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const deleteProduct = async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await pool.execute('DELETE FROM products WHERE productID = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    return res.status(200).json({ success: true, message: 'Product deleted successfully.' });
  } catch (error) {
    console.error('Delete product error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
