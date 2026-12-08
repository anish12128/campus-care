const ROLES = Object.freeze({
  STUDENT: 'STUDENT',
  TECHNICIAN_HEAD: 'TECHNICIAN_HEAD',
  VICE_PRINCIPAL: 'VICE_PRINCIPAL',
});

const ROLE_LIST = Object.freeze(Object.values(ROLES));

const STATUSES = Object.freeze({
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
});

const STATUS_LIST = Object.freeze(Object.values(STATUSES));

const URGENCIES = Object.freeze({
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
});

const URGENCY_LIST = Object.freeze(Object.values(URGENCIES));

const CATEGORIES = Object.freeze([
  'Electricity',
  'Water & Plumbing',
  'College Transport',
  'Food & Canteen',
  'Classroom',
  'Washroom & Sanitation',
  'Laboratory',
  'General Maintenance',
]);

const ALLOWED_TRANSITIONS_BY_ROLE = Object.freeze({
  [ROLES.TECHNICIAN_HEAD]: {
    [STATUSES.PENDING]: [STATUSES.IN_PROGRESS],
    [STATUSES.IN_PROGRESS]: [STATUSES.RESOLVED],
    [STATUSES.RESOLVED]: [],
  },
  [ROLES.VICE_PRINCIPAL]: {
    [STATUSES.PENDING]: [STATUSES.IN_PROGRESS, STATUSES.RESOLVED],
    [STATUSES.IN_PROGRESS]: [STATUSES.RESOLVED],
    [STATUSES.RESOLVED]: [],
  },
});

module.exports = {
  ROLES,
  ROLE_LIST,
  STATUSES,
  STATUS_LIST,
  URGENCIES,
  URGENCY_LIST,
  CATEGORIES,
  ALLOWED_TRANSITIONS_BY_ROLE,
};
