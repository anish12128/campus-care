const { query } = require('../config/db');
const { ROLES } = require('../utils/constants');

async function getDashboardStats(user) {
  const isStudent = user.role === ROLES.STUDENT;
  const whereClause = isStudent ? 'WHERE student_id = ?' : '';
  const params = isStudent ? [user.id] : [];

  const rows = await query(
    `SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END), 0) AS pending,
      COALESCE(SUM(CASE WHEN status = 'IN_PROGRESS' THEN 1 ELSE 0 END), 0) AS in_progress,
      COALESCE(SUM(CASE WHEN status = 'RESOLVED' THEN 1 ELSE 0 END), 0) AS resolved,
      COALESCE(SUM(CASE WHEN urgency = 'HIGH' THEN 1 ELSE 0 END), 0) AS high_urgency,
      COALESCE(SUM(CASE WHEN urgency = 'HIGH' AND status != 'RESOLVED' THEN 1 ELSE 0 END), 0) AS high_urgency_unresolved,
      COALESCE(SUM(CASE WHEN status != 'RESOLVED' THEN 1 ELSE 0 END), 0) AS unresolved
     FROM complaints
     ${whereClause}`,
    params
  );

  const row = rows[0] || {};
  return {
    total: Number(row.total) || 0,
    pending: Number(row.pending) || 0,
    in_progress: Number(row.in_progress) || 0,
    resolved: Number(row.resolved) || 0,
    high_urgency: Number(row.high_urgency) || 0,
    high_urgency_unresolved: Number(row.high_urgency_unresolved) || 0,
    unresolved: Number(row.unresolved) || 0,
  };
}

module.exports = {
  getDashboardStats,
};
