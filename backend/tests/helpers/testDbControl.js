const { createStatefulMockDb } = require('./mockDb');

const useRealDb = process.env.RUN_REAL_DB_TESTS === 'true';

let mockDb = null;

if (!useRealDb) {
  mockDb = createStatefulMockDb();
  jest.doMock('../../src/config/db', () => ({
    pool: {},
    query: mockDb.query,
    withTransaction: mockDb.withTransaction,
    testConnection: mockDb.testConnection,
    closePool: mockDb.closePool,
  }));
}

async function resetAndSeedTestDb() {
  if (!useRealDb) {
    mockDb.setHealthy(true);
    await mockDb.seed();
    return;
  }

  const { pool } = require('../../src/config/db');
  const { seedDatabase } = require('../../src/database/seed');
  await pool.query('SET FOREIGN_KEY_CHECKS = 0');
  await pool.query('TRUNCATE TABLE complaint_status_history');
  await pool.query('TRUNCATE TABLE complaints');
  await pool.query('TRUNCATE TABLE users');
  await pool.query('SET FOREIGN_KEY_CHECKS = 1');
  await seedDatabase();
}

function setDbHealthy(healthy) {
  if (!useRealDb && mockDb) {
    mockDb.setHealthy(healthy);
  }
}

async function teardownTestDb() {
  if (useRealDb) {
    const { closePool } = require('../../src/config/db');
    await closePool();
  }
}

module.exports = {
  useRealDb,
  resetAndSeedTestDb,
  setDbHealthy,
  teardownTestDb,
};
