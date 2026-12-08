const {
  ROLE_LIST,
  STATUS_LIST,
  URGENCY_LIST,
  CATEGORIES,
} = require('../utils/constants');
const { AppError } = require('./errorMiddleware');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLogin(req, res, next) {
  const { email, password, role } = req.body || {};
  const errors = [];

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.push('A valid email address is required.');
  }
  if (typeof password !== 'string' || password.length === 0) {
    errors.push('Password is required.');
  }
  if (!ROLE_LIST.includes(role)) {
    errors.push(`Role must be one of: ${ROLE_LIST.join(', ')}.`);
  }

  if (errors.length > 0) {
    return next(new AppError(errors[0], 400, errors));
  }

  req.body.email = email.trim().toLowerCase();
  return next();
}

function validateCreateComplaint(req, res, next) {
  const { title, category, location, description, urgency } = req.body || {};
  const errors = [];

  if (typeof title !== 'string' || title.trim().length < 5 || title.trim().length > 200) {
    errors.push('Complaint title must be between 5 and 200 characters.');
  }
  if (!CATEGORIES.includes(category)) {
    errors.push(`Category must be one of: ${CATEGORIES.join(', ')}.`);
  }
  if (typeof location !== 'string' || location.trim().length < 2 || location.trim().length > 150) {
    errors.push('Campus location must be between 2 and 150 characters.');
  }
  if (
    typeof description !== 'string' ||
    description.trim().length < 10 ||
    description.trim().length > 3000
  ) {
    errors.push('Detailed description must be between 10 and 3000 characters.');
  }

  const normalizedUrgency = urgency === undefined ? 'MEDIUM' : urgency;
  if (!URGENCY_LIST.includes(normalizedUrgency)) {
    errors.push(`Urgency must be one of: ${URGENCY_LIST.join(', ')}.`);
  }

  if (errors.length > 0) {
    return next(new AppError(errors[0], 400, errors));
  }

  req.body.title = title.trim();
  req.body.location = location.trim();
  req.body.description = description.trim();
  req.body.urgency = normalizedUrgency;
  return next();
}

function validateStatusUpdate(req, res, next) {
  const { status, remarks } = req.body || {};
  const errors = [];

  if (!STATUS_LIST.includes(status)) {
    errors.push(`Status must be one of: ${STATUS_LIST.join(', ')}.`);
  }
  if (remarks !== undefined && remarks !== null) {
    if (typeof remarks !== 'string' || remarks.trim().length > 500) {
      errors.push('Remarks must be a string up to 500 characters.');
    }
  }

  if (errors.length > 0) {
    return next(new AppError(errors[0], 400, errors));
  }

  req.body.remarks = typeof remarks === 'string' ? remarks.trim() : '';
  return next();
}

module.exports = {
  validateLogin,
  validateCreateComplaint,
  validateStatusUpdate,
};
