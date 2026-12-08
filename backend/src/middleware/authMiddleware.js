const jwt = require('jsonwebtoken');
const { config } = require('../config/env');
const { query } = require('../config/db');
const { AppError } = require('./errorMiddleware');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies[config.jwt.cookieName]) {
    return req.cookies[config.jwt.cookieName];
  }
  return null;
}

async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    if (!config.jwt.secret) {
      throw new AppError('Server authentication is not configured.', 500);
    }

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwt.secret);
    } catch {
      throw new AppError('Invalid or expired session. Please log in again.', 401);
    }

    const users = await query(
      `SELECT id, name, register_number, department, academic_year, mobile, email, role, created_at
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [decoded.sub]
    );

    if (!users || users.length === 0) {
      throw new AppError('Authenticated user account no longer exists.', 401);
    }

    req.user = users[0];
    next();
  } catch (error) {
    next(error);
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action.', 403)
      );
    }
    return next();
  };
}

module.exports = {
  authenticate,
  authorizeRoles,
  extractToken,
};
