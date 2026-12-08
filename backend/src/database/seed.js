const bcrypt = require('bcryptjs');
const { pool, closePool } = require('../config/db');
const { ROLES, STATUSES, URGENCIES } = require('../utils/constants');

const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'Campus@2026';

const DEMO_USERS = [
  {
    name: 'Aarav Sharma',
    register_number: '22CSE041',
    department: 'Computer Science & Engineering',
    academic_year: '3rd Year',
    mobile: '9876543210',
    email: 'aarav.student@campuscare.edu',
    role: ROLES.STUDENT,
  },
  {
    name: 'Priya Nair',
    register_number: '22ECE019',
    department: 'Electronics & Communication',
    academic_year: '3rd Year',
    mobile: '9876543211',
    email: 'priya.student@campuscare.edu',
    role: ROLES.STUDENT,
  },
  {
    name: 'Rajesh Kumar',
    register_number: 'STAFF-TECH-01',
    department: 'Campus Maintenance & Engineering',
    academic_year: null,
    mobile: '9876500101',
    email: 'tech.head@campuscare.edu',
    role: ROLES.TECHNICIAN_HEAD,
  },
  {
    name: 'Dr. Meenakshi Iyer',
    register_number: 'STAFF-VP-01',
    department: 'Administration',
    academic_year: null,
    mobile: '9876500201',
    email: 'vice.principal@campuscare.edu',
    role: ROLES.VICE_PRINCIPAL,
  },
];

async function seedDatabase() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const user of DEMO_USERS) {
    await pool.query(
      `INSERT INTO users
        (name, register_number, department, academic_year, mobile, email, password_hash, role)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        department = VALUES(department),
        academic_year = VALUES(academic_year),
        mobile = VALUES(mobile),
        password_hash = VALUES(password_hash),
        role = VALUES(role)`,
      [
        user.name,
        user.register_number,
        user.department,
        user.academic_year,
        user.mobile,
        user.email,
        passwordHash,
        user.role,
      ]
    );
  }

  const [existingComplaints] = await pool.query('SELECT COUNT(*) AS count FROM complaints');
  if (existingComplaints[0].count === 0) {
    const [users] = await pool.query('SELECT id, email FROM users');
    const userByEmail = Object.fromEntries(users.map((u) => [u.email, u.id]));

    const aaravId = userByEmail['aarav.student@campuscare.edu'];
    const priyaId = userByEmail['priya.student@campuscare.edu'];
    const techHeadId = userByEmail['tech.head@campuscare.edu'];

    const sampleComplaints = [
      {
        complaint_id: 'CC-2026-0001',
        student_id: aaravId,
        title: 'Flickering tube lights and power socket spark in Room 304',
        category: 'Electricity',
        location: 'Academic Block B - Room 304',
        description:
          'Two ceiling tube lights keep flickering continuously and the projector wall socket emits mild sparks when switched on.',
        urgency: URGENCIES.HIGH,
        status: STATUSES.PENDING,
        remarks: 'Complaint submitted by student.',
      },
      {
        complaint_id: 'CC-2026-0002',
        student_id: priyaId,
        title: 'Water cooler leaking near ECE Department corridor',
        category: 'Water & Plumbing',
        location: 'ECE Block - Ground Floor Corridor',
        description:
          'The drinking water dispenser pipe is leaking steadily, causing slippery floor conditions near the staircase.',
        urgency: URGENCIES.MEDIUM,
        status: STATUSES.IN_PROGRESS,
        remarks: 'Technician assigned to replace inlet valve.',
      },
      {
        complaint_id: 'CC-2026-0003',
        student_id: aaravId,
        title: 'Broken laboratory chair and loose bench clamp in Lab 2',
        category: 'Laboratory',
        location: 'CS Computing Lab 2 - Workstations 14-16',
        description:
          'One ergonomic stool backrest is detached and two power strip clamps beneath the desk are loose.',
        urgency: URGENCIES.LOW,
        status: STATUSES.RESOLVED,
        remarks: 'Chair replaced and power strip clamps secured.',
      },
    ];

    for (const item of sampleComplaints) {
      const resolvedAt = item.status === STATUSES.RESOLVED ? new Date() : null;
      const [res] = await pool.query(
        `INSERT INTO complaints
          (complaint_id, student_id, title, category, location, description, urgency, status, resolved_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.complaint_id,
          item.student_id,
          item.title,
          item.category,
          item.location,
          item.description,
          item.urgency,
          item.status,
          resolvedAt,
        ]
      );

      const complaintDbId = res.insertId;
      await pool.query(
        `INSERT INTO complaint_status_history
          (complaint_id, previous_status, new_status, updated_by, remarks)
         VALUES (?, ?, ?, ?, ?)`,
        [complaintDbId, null, STATUSES.PENDING, item.student_id, 'Complaint submitted by student.']
      );

      if (item.status === STATUSES.IN_PROGRESS || item.status === STATUSES.RESOLVED) {
        await pool.query(
          `INSERT INTO complaint_status_history
            (complaint_id, previous_status, new_status, updated_by, remarks)
           VALUES (?, ?, ?, ?, ?)`,
          [
            complaintDbId,
            STATUSES.PENDING,
            STATUSES.IN_PROGRESS,
            techHeadId,
            item.status === STATUSES.IN_PROGRESS
              ? item.remarks
              : 'Complaint accepted and inspection started.',
          ]
        );
      }

      if (item.status === STATUSES.RESOLVED) {
        await pool.query(
          `INSERT INTO complaint_status_history
            (complaint_id, previous_status, new_status, updated_by, remarks)
           VALUES (?, ?, ?, ?, ?)`,
          [complaintDbId, STATUSES.IN_PROGRESS, STATUSES.RESOLVED, techHeadId, item.remarks]
        );
      }
    }
  }

  console.log('[CampusCare] Demo users and sample complaints seeded successfully.');
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      await closePool();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[CampusCare] Seed error:', err.message);
      await closePool();
      process.exit(1);
    });
}

module.exports = {
  seedDatabase,
  DEMO_USERS,
};
