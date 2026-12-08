const crypto = require('crypto');
const { query, withTransaction } = require('../config/db');
const {
  ROLES,
  STATUSES,
  CATEGORIES,
  STATUS_LIST,
  URGENCY_LIST,
  ALLOWED_TRANSITIONS_BY_ROLE,
} = require('../utils/constants');
const { AppError } = require('../middleware/errorMiddleware');

const COMPLAINT_SELECT = `
  SELECT
    c.id,
    c.complaint_id,
    c.student_id,
    c.title,
    c.category,
    c.location,
    c.description,
    c.urgency,
    c.status,
    c.created_at,
    c.updated_at,
    c.resolved_at,
    u.name AS student_name,
    u.register_number AS student_register_number,
    u.department AS student_department,
    u.academic_year AS student_academic_year,
    u.mobile AS student_mobile,
    u.email AS student_email,
    (
      SELECT h.remarks
      FROM complaint_status_history h
      WHERE h.complaint_id = c.id
      ORDER BY h.created_at DESC, h.id DESC
      LIMIT 1
    ) AS latest_remarks,
    (
      SELECT updater.name
      FROM complaint_status_history h
      INNER JOIN users updater ON h.updated_by = updater.id
      WHERE h.complaint_id = c.id
      ORDER BY h.created_at DESC, h.id DESC
      LIMIT 1
    ) AS last_updated_by_name
  FROM complaints c
  INNER JOIN users u ON c.student_id = u.id
`;

function buildIdentifierWhere(identifier) {
  const isNumericId = /^\d+$/.test(String(identifier));
  if (isNumericId) {
    return {
      clause: '(c.id = ? OR c.complaint_id = ?)',
      params: [Number(identifier), String(identifier)],
    };
  }
  return {
    clause: 'c.complaint_id = ?',
    params: [String(identifier).trim()],
  };
}

async function fetchComplaintHistory(complaintDbId, executor = { query }) {
  const sql = `
    SELECT
      h.id,
      h.complaint_id,
      h.previous_status,
      h.new_status,
      h.updated_by,
      h.remarks,
      h.created_at,
      u.name AS updated_by_name,
      u.role AS updated_by_role
    FROM complaint_status_history h
    INNER JOIN users u ON h.updated_by = u.id
    WHERE h.complaint_id = ?
    ORDER BY h.created_at ASC, h.id ASC
  `;
  if (typeof executor.query === 'function' && executor !== global) {
    const result = await executor.query(sql, [complaintDbId]);
    // pool.query wrapper returns rows directly; raw connection.query returns [rows, fields]
    return Array.isArray(result) && Array.isArray(result[0]) ? result[0] : result;
  }
  return query(sql, [complaintDbId]);
}

async function createComplaint(studentId, { title, category, location, description, urgency }) {
  return withTransaction(async (connection) => {
    const tempComplaintId = `TMP-${crypto.randomUUID().slice(0, 18)}`;

    const [insertResult] = await connection.query(
      `INSERT INTO complaints
        (complaint_id, student_id, title, category, location, description, urgency, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tempComplaintId,
        studentId,
        title,
        category,
        location,
        description,
        urgency,
        STATUSES.PENDING,
      ]
    );

    const dbId = insertResult.insertId;
    const year = new Date().getFullYear();
    const formattedComplaintId = `CC-${year}-${String(dbId).padStart(4, '0')}`;

    await connection.query(
      'UPDATE complaints SET complaint_id = ? WHERE id = ?',
      [formattedComplaintId, dbId]
    );

    await connection.query(
      `INSERT INTO complaint_status_history
        (complaint_id, previous_status, new_status, updated_by, remarks)
       VALUES (?, ?, ?, ?, ?)`,
      [
        dbId,
        null,
        STATUSES.PENDING,
        studentId,
        'Complaint submitted by student.',
      ]
    );

    const [rows] = await connection.query(
      `${COMPLAINT_SELECT} WHERE c.id = ? LIMIT 1`,
      [dbId]
    );
    const [history] = await connection.query(
      `SELECT
        h.id, h.complaint_id, h.previous_status, h.new_status, h.updated_by, h.remarks, h.created_at,
        u.name AS updated_by_name, u.role AS updated_by_role
       FROM complaint_status_history h
       INNER JOIN users u ON h.updated_by = u.id
       WHERE h.complaint_id = ?
       ORDER BY h.created_at ASC, h.id ASC`,
      [dbId]
    );

    return {
      ...rows[0],
      history,
    };
  });
}

async function getComplaints(user, filters = {}) {
  const conditions = [];
  const params = [];

  if (user.role === ROLES.STUDENT) {
    conditions.push('c.student_id = ?');
    params.push(user.id);
  }

  if (filters.category && filters.category !== 'ALL') {
    if (!CATEGORIES.includes(filters.category)) {
      throw new AppError('Invalid category filter.', 400);
    }
    conditions.push('c.category = ?');
    params.push(filters.category);
  }

  if (filters.status && filters.status !== 'ALL') {
    if (!STATUS_LIST.includes(filters.status)) {
      throw new AppError('Invalid status filter.', 400);
    }
    conditions.push('c.status = ?');
    params.push(filters.status);
  }

  if (filters.urgency && filters.urgency !== 'ALL') {
    if (!URGENCY_LIST.includes(filters.urgency)) {
      throw new AppError('Invalid urgency filter.', 400);
    }
    conditions.push('c.urgency = ?');
    params.push(filters.urgency);
  }

  if (filters.search && typeof filters.search === 'string' && filters.search.trim()) {
    const term = `%${filters.search.trim()}%`;
    conditions.push(
      '(c.complaint_id LIKE ? OR c.title LIKE ? OR c.location LIKE ? OR u.name LIKE ?)'
    );
    params.push(term, term, term, term);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `${COMPLAINT_SELECT} ${whereClause} ORDER BY c.created_at DESC, c.id DESC`;

  return query(sql, params);
}

async function getComplaintById(user, identifier) {
  const { clause, params } = buildIdentifierWhere(identifier);
  const rows = await query(`${COMPLAINT_SELECT} WHERE ${clause} LIMIT 1`, params);

  if (!rows || rows.length === 0) {
    throw new AppError('Complaint not found.', 404);
  }

  const complaint = rows[0];

  if (user.role === ROLES.STUDENT && complaint.student_id !== user.id) {
    throw new AppError('You do not have permission to access this complaint.', 403);
  }

  const history = await fetchComplaintHistory(complaint.id);

  return {
    ...complaint,
    history,
  };
}

async function updateComplaintStatus(user, identifier, { status: newStatus, remarks }) {
  if (user.role !== ROLES.TECHNICIAN_HEAD && user.role !== ROLES.VICE_PRINCIPAL) {
    throw new AppError('Only Technician Head or Vice Principal can update complaint status.', 403);
  }

  return withTransaction(async (connection) => {
    const { clause, params } = buildIdentifierWhere(identifier);
    const [existingRows] = await connection.query(
      `SELECT c.id, c.complaint_id, c.status FROM complaints c WHERE ${clause} LIMIT 1 FOR UPDATE`,
      params
    );

    if (!existingRows || existingRows.length === 0) {
      throw new AppError('Complaint not found.', 404);
    }

    const existing = existingRows[0];
    if (existing.status === newStatus) {
      throw new AppError(`Complaint is already marked as ${newStatus}.`, 400);
    }

    const allowedNext = ALLOWED_TRANSITIONS_BY_ROLE[user.role]?.[existing.status] || [];
    if (!allowedNext.includes(newStatus)) {
      throw new AppError(
        `Invalid status transition from ${existing.status} to ${newStatus} for ${user.role}.`,
        400
      );
    }

    if (newStatus === STATUSES.RESOLVED) {
      await connection.query(
        'UPDATE complaints SET status = ?, resolved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newStatus, existing.id]
      );
    } else {
      await connection.query(
        'UPDATE complaints SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [newStatus, existing.id]
      );
    }

    const defaultRemark =
      newStatus === STATUSES.IN_PROGRESS
        ? `Complaint accepted and marked In Progress by ${user.name}.`
        : `Complaint marked Resolved by ${user.name}.`;

    await connection.query(
      `INSERT INTO complaint_status_history
        (complaint_id, previous_status, new_status, updated_by, remarks)
       VALUES (?, ?, ?, ?, ?)`,
      [existing.id, existing.status, newStatus, user.id, remarks || defaultRemark]
    );

    const [updatedRows] = await connection.query(
      `${COMPLAINT_SELECT} WHERE c.id = ? LIMIT 1`,
      [existing.id]
    );
    const [history] = await connection.query(
      `SELECT
        h.id, h.complaint_id, h.previous_status, h.new_status, h.updated_by, h.remarks, h.created_at,
        u.name AS updated_by_name, u.role AS updated_by_role
       FROM complaint_status_history h
       INNER JOIN users u ON h.updated_by = u.id
       WHERE h.complaint_id = ?
       ORDER BY h.created_at ASC, h.id ASC`,
      [existing.id]
    );

    return {
      ...updatedRows[0],
      history,
    };
  });
}

module.exports = {
  createComplaint,
  getComplaints,
  getComplaintById,
  updateComplaintStatus,
};
