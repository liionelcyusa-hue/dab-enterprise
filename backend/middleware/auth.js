const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.user) {
    return next();
  }
  return res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
};

const isAdmin = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === 'Admin') {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied. Admin role required.' });
};

const isAdminOrManager = (req, res, next) => {
  if (req.session && req.session.user &&
    (req.session.user.role === 'Admin' || req.session.user.role === 'Manager')) {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied. Admin or Manager role required.' });
};

module.exports = { isAuthenticated, isAdmin, isAdminOrManager };
