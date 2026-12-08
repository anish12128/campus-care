const { resetAndSeedTestDb, teardownTestDb } = require('./helpers/testDbControl');
const request = require('supertest');
const app = require('../src/app');
const { ROLES, STATUSES } = require('../src/utils/constants');

async function loginAs(email, role) {
  const res = await request(app).post('/api/auth/login').send({
    email,
    password: 'Campus@2026',
    role,
  });
  return res.body.data.token;
}

describe('Dashboard Statistics API', () => {
  beforeEach(async () => {
    await resetAndSeedTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  test('Student stats reflect only their own complaints while management sees campus-wide counts', async () => {
    const aaravToken = await loginAs('aarav.student@campuscare.edu', ROLES.STUDENT);
    const vpToken = await loginAs('vice.principal@campuscare.edu', ROLES.VICE_PRINCIPAL);

    // Seed has 1 HIGH PENDING complaint belonging to Priya. Aarav has 0 initially.
    const aaravInitial = await request(app)
      .get('/api/stats/dashboard')
      .set('Authorization', `Bearer ${aaravToken}`);
    expect(aaravInitial.status).toBe(200);
    expect(aaravInitial.body.data.stats.total).toBe(0);

    // Aarav submits 1 complaint
    const createRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${aaravToken}`)
      .send({
        title: 'Broken projector cable in Lecture Hall 1',
        category: 'Classroom',
        location: 'Lecture Hall 1',
        description: 'HDMI port on podium does not transmit video signal.',
        urgency: 'HIGH',
      });
    const createdId = createRes.body.data.complaint.complaint_id;

    // Resolve it via VP
    await request(app)
      .patch(`/api/complaints/${createdId}/status`)
      .set('Authorization', `Bearer ${vpToken}`)
      .send({ status: STATUSES.RESOLVED });

    const aaravStats = await request(app)
      .get('/api/stats/dashboard')
      .set('Authorization', `Bearer ${aaravToken}`);
    expect(aaravStats.body.data.stats).toMatchObject({
      total: 1,
      pending: 0,
      in_progress: 0,
      resolved: 1,
    });

    const vpStats = await request(app)
      .get('/api/stats/dashboard')
      .set('Authorization', `Bearer ${vpToken}`);
    expect(vpStats.body.data.stats).toMatchObject({
      total: 2,
      pending: 1,
      in_progress: 0,
      resolved: 1,
      high_urgency: 2,
    });
  });
});
