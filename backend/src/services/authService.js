const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { config } = require('../config/env');
const { AppError } = require('../middleware/errorMiddleware');

function sanitizeUser(userRow) {
  return {
    id: userRow.id,
    name: userRow.name,
    register_number: userRow.register_number,
    department: userRow.department,
    academic_year: userRow.academic_year,
    mobile: userRow.mobile,
    email: userRow.email,
    role: userRow.role,
    created_at: userRow.created_at,
  };
}

async function login({ email, password, role }) {
  const rows = await query(
    `SELECT id, name, register_number, department, academic_year, mobile, email, password_hash, role, created_at
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [email]
  );

  if (!rows || rows.length === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = rows[0];
  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (user.role !== role) {
    throw new AppError(
      'Selected role does not match this account role. Please select the correct login tab.',
      403
    );
  }

  if (!config.jwt.secret) {
    throw new AppError('Authentication secret is not configured on the server.', 500);
  }

  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
    },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );

  return {
    token,
    user: sanitizeUser(user),
  };
}

module.exports = {
  login,
  sanitizeUser,
};
