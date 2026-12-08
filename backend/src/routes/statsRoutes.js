const express = require('express');
const statsController = require('../controllers/statsController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.get(
  '/dashboard',
  authenticate,
  authorizeRoles(ROLES.STUDENT, ROLES.TECHNICIAN_HEAD, ROLES.VICE_PRINCIPAL),
  statsController.getDashboardStats
);

module.exports = router;
