const { pool } = require('../config/database');

const getSuppliers = async (req, res) => {
  const { search, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  let query = 'SELECT * FROM suppliers WHERE 1=1';
  const params = [];

  if (search) {
    query += ' AND (supplierName LIKE ? OR contactPerson LIKE ? OR telephone LIKE ? OR district LIKE ?)';
    const s = `%${search}%`;
    params.push(s, s, s, s);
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
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getSupplierById = async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.execute('SELECT * FROM suppliers WHERE supplierID = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Supplier not found.' });
    return res.status(200).json({ success: true, data: rows[0] });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const createSupplier = async (req, res) => {
  const { supplierName, contactPerson, telephone, email, district } = req.body;
  if (!supplierName) {
    return res.status(400).json({ success: false, message: 'Supplier name is required.' });
  }
  try {
    const [result] = await pool.execute(
      'INSERT INTO suppliers (supplierName, contactPerson, telephone, email, district) VALUES (?, ?, ?, ?, ?)',
      [supplierName, contactPerson || null, telephone || null, email || null, district || null]
    );
    return res.status(201).json({ success: true, message: 'Supplier created successfully.', supplierID: result.insertId });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const updateSupplier = async (req, res) => {
  const { id } = req.params;
  const { supplierName, contactPerson, telephone, email, district } = req.body;
  try {
    const [result] = await pool.execute(
      'UPDATE suppliers SET supplierName=?, contactPerson=?, telephone=?, email=?, district=? WHERE supplierID=?',
      [supplierName, contactPerson || null, telephone || null, email || null, district || null, id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Supplier not found.' });
    return res.status(200).json({ success: true, message: 'Supplier updated successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const deleteSupplier = async (req, res) => {
  const { id } = req.params;
  try {
    const [result] = await pool.execute('DELETE FROM suppliers WHERE supplierID = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Supplier not found.' });
    return res.status(200).json({ success: true, message: 'Supplier deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

module.exports = { getSuppliers, getSupplierById, createSupplier, updateSupplier, deleteSupplier };
