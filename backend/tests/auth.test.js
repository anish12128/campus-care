const { resetAndSeedTestDb, teardownTestDb } = require('./helpers/testDbControl');
const request = require('supertest');
const app = require('../src/app');
const { ROLES } = require('../src/utils/constants');

describe('Authentication & Role Enforcement API', () => {
  beforeEach(async () => {
    await resetAndSeedTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  test('Student can log in with matching role and receives sanitized user without password_hash', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'aarav.student@campuscare.edu',
      password: 'Campus@2026',
      role: ROLES.STUDENT,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('aarav.student@campuscare.edu');
    expect(res.body.data.user.role).toBe(ROLES.STUDENT);
    expect(res.body.data.user.password_hash).toBeUndefined();
    expect(res.headers['set-cookie']).toBeDefined();
  });

  test('Technician Head and Vice Principal can log in with their respective roles', async () => {
    const techRes = await request(app).post('/api/auth/login').send({
      email: 'tech.head@campuscare.edu',
      password: 'Campus@2026',
      role: ROLES.TECHNICIAN_HEAD,
    });
    expect(techRes.status).toBe(200);
    expect(techRes.body.data.user.role).toBe(ROLES.TECHNICIAN_HEAD);

    const vpRes = await request(app).post('/api/auth/login').send({
      email: 'vice.principal@campuscare.edu',
      password: 'Campus@2026',
      role: ROLES.VICE_PRINCIPAL,
    });
    expect(vpRes.status).toBe(200);
    expect(vpRes.body.data.user.role).toBe(ROLES.VICE_PRINCIPAL);
  });

  test('Login rejects when selected role does not match account role', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'aarav.student@campuscare.edu',
      password: 'Campus@2026',
      role: ROLES.VICE_PRINCIPAL,
    });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/role/i);
  });

  test('Login rejects wrong password or unknown email with 401', async () => {
    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'aarav.student@campuscare.edu',
      password: 'WrongPassword123',
      role: ROLES.STUDENT,
    });
    expect(wrongPass.status).toBe(401);

    const unknownUser = await request(app).post('/api/auth/login').send({
      email: 'nobody@campuscare.edu',
      password: 'Campus@2026',
      role: ROLES.STUDENT,
    });
    expect(unknownUser.status).toBe(401);
  });

  test('Login validates email format and supported roles', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: '',
      role: 'ADMIN',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/auth/me returns current user with valid token and 401 without token', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'aarav.student@campuscare.edu',
      password: 'Campus@2026',
      role: ROLES.STUDENT,
    });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.data.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('aarav.student@campuscare.edu');
    expect(meRes.body.data.user.password_hash).toBeUndefined();
  });

  test('POST /api/auth/logout clears session cookie', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
