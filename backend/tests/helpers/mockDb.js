const bcrypt = require('bcryptjs');
const { ROLES, STATUSES, URGENCIES } = require('../../src/utils/constants');

function createStatefulMockDb() {
  let dbHealthy = true;
  let nextUserId = 1;
  let nextComplaintId = 1;
  let nextHistoryId = 1;

  const state = {
    users: [],
    complaints: [],
    history: [],
  };

  async function seed() {
    state.users = [];
    state.complaints = [];
    state.history = [];
    nextUserId = 1;
    nextComplaintId = 1;
    nextHistoryId = 1;

    const hash = await bcrypt.hash('Campus@2026', 6);
    const seedUsers = [
      {
        name: 'Aarav Sharma',
        register_number: '22CSE041',
        department: 'Computer Science & Engineering',
        academic_year: '3rd Year',
        mobile: '9876543210',
        email: 'aarav.student@campuscare.edu',
        password_hash: hash,
        role: ROLES.STUDENT,
      },
      {
        name: 'Priya Nair',
        register_number: '22ECE019',
        department: 'Electronics & Communication',
        academic_year: '3rd Year',
        mobile: '9876543211',
        email: 'priya.student@campuscare.edu',
        password_hash: hash,
        role: ROLES.STUDENT,
      },
      {
        name: 'Rajesh Kumar',
        register_number: 'STAFF-TECH-01',
        department: 'Campus Maintenance & Engineering',
        academic_year: null,
        mobile: '9876500101',
        email: 'tech.head@campuscare.edu',
        password_hash: hash,
        role: ROLES.TECHNICIAN_HEAD,
      },
      {
        name: 'Dr. Meenakshi Iyer',
        register_number: 'STAFF-VP-01',
        department: 'Administration',
        academic_year: null,
        mobile: '9876500201',
        email: 'vice.principal@campuscare.edu',
        password_hash: hash,
        role: ROLES.VICE_PRINCIPAL,
      },
    ];

    for (const u of seedUsers) {
      state.users.push({
        id: nextUserId++,
        ...u,
        created_at: new Date(),
      });
    }

    // Seed one complaint for Priya so student isolation is immediately testable
    const priya = state.users.find((u) => u.email === 'priya.student@campuscare.edu');
    const cId = nextComplaintId++;
    state.complaints.push({
      id: cId,
      complaint_id: 'CC-2026-0001',
      student_id: priya.id,
      title: 'Water cooler leaking in ECE Block',
      category: 'Water & Plumbing',
      location: 'ECE Block Ground Floor',
      description: 'Water cooler pipe leaking near the main staircase.',
      urgency: URGENCIES.HIGH,
      status: STATUSES.PENDING,
      created_at: new Date(),
      updated_at: new Date(),
      resolved_at: null,
    });
    state.history.push({
      id: nextHistoryId++,
      complaint_id: cId,
      previous_status: null,
      new_status: STATUSES.PENDING,
      updated_by: priya.id,
      remarks: 'Complaint submitted by student.',
      created_at: new Date(),
    });
  }

  function enrichComplaint(c) {
    const student = state.users.find((u) => u.id === c.student_id) || {};
    const hist = state.history
      .filter((h) => h.complaint_id === c.id)
      .sort((a, b) => a.id - b.id);
    const latest = hist[hist.length - 1];
    const latestUpdater = latest
      ? state.users.find((u) => u.id === latest.updated_by)
      : null;

    return {
      ...c,
      student_name: student.name,
      student_register_number: student.register_number,
      student_department: student.department,
      student_academic_year: student.academic_year,
      student_mobile: student.mobile,
      student_email: student.email,
      latest_remarks: latest ? latest.remarks : null,
      last_updated_by_name: latestUpdater ? latestUpdater.name : null,
    };
  }

  async function executeQuery(sql, params = []) {
    const normalized = sql.replace(/\s+/g, ' ').trim();

    if (normalized === 'SELECT 1') {
      if (!dbHealthy) {
        throw new Error('ECONNREFUSED MySQL connection unavailable');
      }
      return [{ 1: 1 }];
    }

    // Users lookup by email
    if (normalized.includes('FROM users WHERE email = ?')) {
      return state.users.filter((u) => u.email === params[0]);
    }

    // Users lookup by id
    if (normalized.includes('FROM users WHERE id = ?')) {
      return state.users
        .filter((u) => u.id === Number(params[0]))
        .map(({ password_hash, ...safe }) => safe);
    }

    // Insert complaint
    if (normalized.startsWith('INSERT INTO complaints')) {
      const id = nextComplaintId++;
      const now = new Date();
      state.complaints.push({
        id,
        complaint_id: params[0],
        student_id: params[1],
        title: params[2],
        category: params[3],
        location: params[4],
        description: params[5],
        urgency: params[6],
        status: params[7],
        created_at: now,
        updated_at: now,
        resolved_at: null,
      });
      return { insertId: id };
    }

    // Update complaint_id after insert
    if (normalized.startsWith('UPDATE complaints SET complaint_id = ? WHERE id = ?')) {
      const target = state.complaints.find((c) => c.id === Number(params[1]));
      if (target) target.complaint_id = params[0];
      return { affectedRows: target ? 1 : 0 };
    }

    // Update complaint status
    if (normalized.startsWith('UPDATE complaints SET status = ?')) {
      const newStatus = params[0];
      const id = Number(params[1]);
      const target = state.complaints.find((c) => c.id === id);
      if (target) {
        target.status = newStatus;
        target.updated_at = new Date();
        if (normalized.includes('resolved_at = CURRENT_TIMESTAMP')) {
          target.resolved_at = new Date();
        }
      }
      return { affectedRows: target ? 1 : 0 };
    }

    // Insert status history
    if (normalized.startsWith('INSERT INTO complaint_status_history')) {
      const id = nextHistoryId++;
      state.history.push({
        id,
        complaint_id: params[0],
        previous_status: params[1],
        new_status: params[2],
        updated_by: params[3],
        remarks: params[4],
        created_at: new Date(),
      });
      return { insertId: id };
    }

    // Select history for complaint
    if (normalized.startsWith('SELECT h.id, h.complaint_id')) {
      const complaintId = Number(params[0]);
      return state.history
        .filter((h) => h.complaint_id === complaintId)
        .sort((a, b) => a.id - b.id)
        .map((h) => {
          const updater = state.users.find((u) => u.id === h.updated_by) || {};
          return {
            ...h,
            updated_by_name: updater.name,
            updated_by_role: updater.role,
          };
        });
    }

    // Lock single complaint for update or fetch single complaint
    if (
      normalized.includes('FROM complaints c') &&
      (normalized.includes('WHERE c.id = ? LIMIT 1') ||
        normalized.includes('WHERE (c.id = ? OR c.complaint_id = ?) LIMIT 1') ||
        normalized.includes('WHERE c.complaint_id = ? LIMIT 1') ||
        normalized.includes('LIMIT 1 FOR UPDATE'))
    ) {
      let matches = state.complaints;
      if (normalized.includes('WHERE c.id = ?')) {
        matches = matches.filter((c) => c.id === Number(params[0]));
      } else if (normalized.includes('(c.id = ? OR c.complaint_id = ?)')) {
        matches = matches.filter(
          (c) => c.id === Number(params[0]) || c.complaint_id === params[1]
        );
      } else if (normalized.includes('c.complaint_id = ?')) {
        matches = matches.filter((c) => c.complaint_id === params[0]);
      }
      return matches.slice(0, 1).map(enrichComplaint);
    }

    // List complaints with filters
    if (normalized.includes('FROM complaints c INNER JOIN users u')) {
      let results = state.complaints.map(enrichComplaint);
      let pIdx = 0;

      if (normalized.includes('c.student_id = ?')) {
        const studentId = Number(params[pIdx++]);
        results = results.filter((c) => c.student_id === studentId);
      }
      if (normalized.includes('c.category = ?')) {
        const category = params[pIdx++];
        results = results.filter((c) => c.category === category);
      }
      if (normalized.includes('c.status = ?')) {
        const status = params[pIdx++];
        results = results.filter((c) => c.status === status);
      }
      if (normalized.includes('c.urgency = ?')) {
        const urgency = params[pIdx++];
        results = results.filter((c) => c.urgency === urgency);
      }
      if (normalized.includes('c.complaint_id LIKE ?')) {
        const likeTerm = params[pIdx++].replace(/%/g, '').toLowerCase();
        pIdx += 3; // remaining 3 LIKE placeholders use same term
        results = results.filter(
          (c) =>
            c.complaint_id.toLowerCase().includes(likeTerm) ||
            c.title.toLowerCase().includes(likeTerm) ||
            c.location.toLowerCase().includes(likeTerm) ||
            (c.student_name || '').toLowerCase().includes(likeTerm)
        );
      }

      return results.sort((a, b) => b.id - a.id);
    }

    // Dashboard stats
    if (normalized.includes('FROM complaints') && normalized.includes('COUNT(*) AS total')) {
      let rows = state.complaints;
      if (normalized.includes('WHERE student_id = ?')) {
        rows = rows.filter((c) => c.student_id === Number(params[0]));
      }
      return [
        {
          total: rows.length,
          pending: rows.filter((c) => c.status === STATUSES.PENDING).length,
          in_progress: rows.filter((c) => c.status === STATUSES.IN_PROGRESS).length,
          resolved: rows.filter((c) => c.status === STATUSES.RESOLVED).length,
          high_urgency: rows.filter((c) => c.urgency === URGENCIES.HIGH).length,
          high_urgency_unresolved: rows.filter(
            (c) => c.urgency === URGENCIES.HIGH && c.status !== STATUSES.RESOLVED
          ).length,
          unresolved: rows.filter((c) => c.status !== STATUSES.RESOLVED).length,
        },
      ];
    }

    throw new Error(`Unhandled mock SQL query: ${normalized}`);
  }

  return {
    seed,
    setHealthy(healthy) {
      dbHealthy = healthy;
    },
    query: executeQuery,
    testConnection: async () => {
      await executeQuery('SELECT 1');
    },
    withTransaction: async (fn) => {
      const connection = {
        query: async (sql, params) => [await executeQuery(sql, params)],
      };
      return fn(connection);
    },
    closePool: async () => {},
  };
}

module.exports = { createStatefulMockDb };
