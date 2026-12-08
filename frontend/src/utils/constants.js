export const ROLES = {
  STUDENT: 'STUDENT',
  TECHNICIAN_HEAD: 'TECHNICIAN_HEAD',
  VICE_PRINCIPAL: 'VICE_PRINCIPAL',
};

export const ROLE_LABELS = {
  [ROLES.STUDENT]: 'Student',
  [ROLES.TECHNICIAN_HEAD]: 'Technician Head',
  [ROLES.VICE_PRINCIPAL]: 'Vice Principal',
};

export const ROLE_DASHBOARD_PATHS = {
  [ROLES.STUDENT]: '/student',
  [ROLES.TECHNICIAN_HEAD]: '/technician',
  [ROLES.VICE_PRINCIPAL]: '/vice-principal',
};

export const CATEGORIES = [
  'Electricity',
  'Water & Plumbing',
  'College Transport',
  'Food & Canteen',
  'Classroom',
  'Washroom & Sanitation',
  'Laboratory',
  'General Maintenance',
];

export const STATUSES = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
};

export const STATUS_LABELS = {
  [STATUSES.PENDING]: 'Pending',
  [STATUSES.IN_PROGRESS]: 'In Progress',
  [STATUSES.RESOLVED]: 'Resolved',
};

export const URGENCIES = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
];

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
