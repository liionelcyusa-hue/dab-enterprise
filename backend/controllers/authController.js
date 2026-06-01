const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');

const login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password are required.' });
  }

  try {
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE username = ?',
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const user = rows[0];
    const isValid = await bcrypt.compare(password, user.password);

    if (!isValid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    req.session.user = {
      userID: user.userID,
      username: user.username,
      role: user.role,
      fullName: user.fullName,
      email: user.email,
    };

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      user: req.session.user,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Logout failed.' });
    }
    res.clearCookie('connect.sid');
    return res.status(200).json({ success: true, message: 'Logged out successfully.' });
  });
};

const getMe = (req, res) => {
  if (req.session && req.session.user) {
    return res.status(200).json({ success: true, user: req.session.user });
  }
  return res.status(401).json({ success: false, message: 'Not authenticated.' });
};

const createUser = async (req, res) => {
  const { username, password, role, fullName, email } = req.body;

  if (!username || !password || !role || !fullName) {
    return res.status(400).json({ success: false, message: 'All fields are required.' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.execute(
      'INSERT INTO users (username, password, role, fullName, email) VALUES (?, ?, ?, ?, ?)',
      [username, hashedPassword, role, fullName, email || null]
    );

    return res.status(201).json({
      success: true,
      message: 'User created successfully.',
      userID: result.insertId,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Username already exists.' });
    }
    console.error('Create user error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getUsers = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT userID, username, role, fullName, email, createdAt FROM users ORDER BY createdAt DESC'
    );
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Get users error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const register = async (req, res) => {
  const { username, password, confirmPassword, fullName, email } = req.body;

  if (!username || !password || !fullName) {
    return res.status(400).json({ success: false, message: 'Username, password, and full name are required.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    return res.status(400).json({ success: false, message: 'Passwords do not match.' });
  }

  try {
    const [existing] = await pool.execute('SELECT userID FROM users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Username already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // First user registered automatically becomes Admin, subsequent users become Sales Staff
    const [allUsers] = await pool.execute('SELECT COUNT(*) as count FROM users');
    const role = allUsers[0].count === 0 ? 'Admin' : 'Sales Staff';

    const [result] = await pool.execute(
      'INSERT INTO users (username, password, role, fullName, email) VALUES (?, ?, ?, ?, ?)',
      [username, hashedPassword, role, fullName, email || null]
    );

    req.session.user = {
      userID: result.insertId,
      username,
      role,
      fullName,
      email: email || null,
    };

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: req.session.user,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Username already exists.' });
    }
    console.error('Register error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

module.exports = { login, logout, getMe, register, createUser, getUsers };
