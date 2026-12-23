const AppError = require('../utils/AppError');

// 'superadmin' is an old spelling that may still exist in stored accounts.
const SUPER_ADMIN_ROLES = ['super admin', 'superadmin'];
const ADMIN_ROLES = ['admin', ...SUPER_ADMIN_ROLES];

const requireRole = (roles, message) => (req, res, next) => {
  if (!req.user) throw new AppError(401, 'NO_TOKEN', 'Please sign in to continue.');
  if (!roles.includes(req.user.role)) throw new AppError(403, 'FORBIDDEN', message);
  next();
};

module.exports = {
  ADMIN_ROLES,
  SUPER_ADMIN_ROLES,
  requireAdmin: requireRole(ADMIN_ROLES, 'Only admins can do that.'),
  requireSuperAdmin: requireRole(SUPER_ADMIN_ROLES, 'Only super admins can do that.'),
};
