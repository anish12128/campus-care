const {
  useRealDb,
  resetAndSeedTestDb,
  setDbHealthy,
  teardownTestDb,
} = require('./helpers/testDbControl');
const request = require('supertest');
const app = require('../src/app');

describe('Backend Health Check API', () => {
  beforeAll(async () => {
    await resetAndSeedTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  test('GET /api/health returns 200 OK when database is connected', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('OK');
    expect(res.body.database).toBe('connected');
    expect(res.body.timestamp).toBeDefined();
  });

  if (!useRealDb) {
    test('GET /api/health returns 503 when database connection fails', async () => {
      setDbHealthy(false);
      const res = await request(app).get('/api/health');

      expect(res.status).toBe(503);
      expect(res.body.success).toBe(false);
      expect(res.body.status).toBe('DEGRADED');
      expect(res.body.database).toBe('disconnected');
      setDbHealthy(true);
    });
  }

  test('Unknown routes return 404 JSON response', async () => {
    const res = await request(app).get('/api/non-existent-route');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
