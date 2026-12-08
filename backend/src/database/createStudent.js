const bcrypt = require('bcryptjs');
const { pool, closePool } = require('../config/db');
const { ROLES } = require('../utils/constants');

function parseArgs(argv) {
  const args = {};
  for (const token of argv) {
    if (token.startsWith('--')) {
      const [key, ...rest] = token.slice(2).split('=');
      args[key] = rest.join('=');
    }
  }
  return args;
}

async function createStudent() {
  const args = parseArgs(process.argv.slice(2));

  const name = args.name;
  const registerNumber = args.register;
  const department = args.department || 'Computer Science & Engineering';
  const academicYear = args.year || '2nd Year';
  const mobile = args.mobile || '9876500000';
  const email = args.email ? args.email.trim().toLowerCase() : null;
  const password = args.password;

  if (!name || !registerNumber || !email || !password) {
    console.error(
      'Usage: npm run create-student -- --name="Student Name" --register="23CSE001" --email="student@campuscare.edu" --password="Password@123" [--department="CSE"] [--year="2nd Year"] [--mobile="9876543210"]'
    );
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await pool.query(
    `INSERT INTO users
      (name, register_number, department, academic_year, mobile, email, password_hash, role)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, registerNumber, department, academicYear, mobile, email, passwordHash, ROLES.STUDENT]
  );

  console.log(`[CampusCare] Created student account: ${name} (${email})`);
}

createStudent()
  .then(async () => {
    await closePool();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[CampusCare] Failed to create student:', err.message);
    await closePool();
    process.exit(1);
  });
