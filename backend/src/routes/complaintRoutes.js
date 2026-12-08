const express = require('express');
const complaintController = require('../controllers/complaintController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');
const {
  validateCreateComplaint,
  validateStatusUpdate,
} = require('../middleware/validateMiddleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(authenticate);

// Only students can submit new complaints
router.post(
  '/',
  authorizeRoles(ROLES.STUDENT),
  validateCreateComplaint,
  complaintController.createComplaint
);

// Students see own complaints; Technician Head & Vice Principal see all (enforced in service)
router.get(
  '/',
  authorizeRoles(ROLES.STUDENT, ROLES.TECHNICIAN_HEAD, ROLES.VICE_PRINCIPAL),
  complaintController.getComplaints
);

// Students can only access own complaints; Technician Head & Vice Principal can access any
router.get(
  '/:id',
  authorizeRoles(ROLES.STUDENT, ROLES.TECHNICIAN_HEAD, ROLES.VICE_PRINCIPAL),
  complaintController.getComplaintById
);

// Only Technician Head and Vice Principal can update complaint status
router.patch(
  '/:id/status',
  authorizeRoles(ROLES.TECHNICIAN_HEAD, ROLES.VICE_PRINCIPAL),
  validateStatusUpdate,
  complaintController.updateComplaintStatus
);

module.exports = router;
