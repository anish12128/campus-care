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

    const aaravInitialRes = await request(app)
      .get('/api/stats/dashboard')
      .set('Authorization', `Bearer ${aaravToken}`);
    expect(aaravInitialRes.status).toBe(200);

    const vpInitialRes = await request(app)
      .get('/api/stats/dashboard')
      .set('Authorization', `Bearer ${vpToken}`);
    expect(vpInitialRes.status).toBe(200);

    const aaravBase = aaravInitialRes.body.data.stats;
    const vpBase = vpInitialRes.body.data.stats;
    expect(aaravBase.total).toBeLessThan(vpBase.total);

    // Aarav submits 1 HIGH urgency complaint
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
    expect(createRes.status).toBe(201);
    const createdId = createRes.body.data.complaint.complaint_id;

    const aaravAfterSubmit = await request(app)
      .get('/api/stats/dashboard')
      .set('Authorization', `Bearer ${aaravToken}`);
    expect(aaravAfterSubmit.body.data.stats).toMatchObject({
      total: aaravBase.total + 1,
      pending: aaravBase.pending + 1,
      in_progress: aaravBase.in_progress,
      resolved: aaravBase.resolved,
    });

    // Resolve it via VP
    const resolveRes = await request(app)
      .patch(`/api/complaints/${createdId}/status`)
      .set('Authorization', `Bearer ${vpToken}`)
      .send({ status: STATUSES.RESOLVED });
    expect(resolveRes.status).toBe(200);

    const aaravStats = await request(app)
      .get('/api/stats/dashboard')
      .set('Authorization', `Bearer ${aaravToken}`);
    expect(aaravStats.body.data.stats).toMatchObject({
      total: aaravBase.total + 1,
      pending: aaravBase.pending,
      in_progress: aaravBase.in_progress,
      resolved: aaravBase.resolved + 1,
    });

    const vpStats = await request(app)
      .get('/api/stats/dashboard')
      .set('Authorization', `Bearer ${vpToken}`);
    expect(vpStats.body.data.stats).toMatchObject({
      total: vpBase.total + 1,
      pending: vpBase.pending,
      in_progress: vpBase.in_progress,
      resolved: vpBase.resolved + 1,
      high_urgency: vpBase.high_urgency + 1,
    });
  });
});
