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

describe('Complaints End-to-End Workflow & Authorization API', () => {
  let aaravToken;
  let priyaToken;
  let techToken;
  let vpToken;

  beforeEach(async () => {
    await resetAndSeedTestDb();
    aaravToken = await loginAs('aarav.student@campuscare.edu', ROLES.STUDENT);
    priyaToken = await loginAs('priya.student@campuscare.edu', ROLES.STUDENT);
    techToken = await loginAs('tech.head@campuscare.edu', ROLES.TECHNICIAN_HEAD);
    vpToken = await loginAs('vice.principal@campuscare.edu', ROLES.VICE_PRINCIPAL);
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  test('Unauthenticated users cannot access complaints', async () => {
    const listRes = await request(app).get('/api/complaints');
    expect(listRes.status).toBe(401);

    const createRes = await request(app).post('/api/complaints').send({
      title: 'Test issue',
      category: 'Electricity',
      location: 'Room 101',
      description: 'Light not working in classroom.',
      urgency: 'HIGH',
    });
    expect(createRes.status).toBe(401);
  });

  test('Student submits complaint -> generates unique ID -> PENDING -> visible to Technician Head & Vice Principal -> resolved -> student sees update', async () => {
    // 1. Student submits electricity complaint
    const createRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${aaravToken}`)
      .send({
        title: 'Classroom 204 ceiling fan and light tripping circuit',
        category: 'Electricity',
        location: 'Academic Block A - Room 204',
        description: 'Whenever the main fan switch is turned on, the MCB trips immediately.',
        urgency: 'HIGH',
      });

    expect(createRes.status).toBe(201);
    const created = createRes.body.data.complaint;
    expect(created.complaint_id).toMatch(/^CC-\d{4}-\d{4}$/);
    expect(created.status).toBe(STATUSES.PENDING);
    expect(created.history).toHaveLength(1);

    // 2. Technician Head sees the complaint
    const techListRes = await request(app)
      .get('/api/complaints')
      .set('Authorization', `Bearer ${techToken}`);
    expect(techListRes.status).toBe(200);
    expect(
      techListRes.body.data.complaints.some((c) => c.complaint_id === created.complaint_id)
    ).toBe(true);

    // 3. Vice Principal searches by complaint ID and sees it
    const vpSearchRes = await request(app)
      .get(`/api/complaints?search=${created.complaint_id}`)
      .set('Authorization', `Bearer ${vpToken}`);
    expect(vpSearchRes.status).toBe(200);
    expect(vpSearchRes.body.data.complaints).toHaveLength(1);
    expect(vpSearchRes.body.data.complaints[0].title).toBe(created.title);

    // 4. Technician Head accepts / marks In Progress
    const inProgressRes = await request(app)
      .patch(`/api/complaints/${created.complaint_id}/status`)
      .set('Authorization', `Bearer ${techToken}`)
      .send({
        status: STATUSES.IN_PROGRESS,
        remarks: 'Electrician dispatched to inspect Room 204 MCB.',
      });
    expect(inProgressRes.status).toBe(200);
    expect(inProgressRes.body.data.complaint.status).toBe(STATUSES.IN_PROGRESS);

    // 5. Technician Head marks Resolved
    const resolvedRes = await request(app)
      .patch(`/api/complaints/${created.complaint_id}/status`)
      .set('Authorization', `Bearer ${techToken}`)
      .send({
        status: STATUSES.RESOLVED,
        remarks: 'Replaced faulty capacitor and MCB.',
      });
    expect(resolvedRes.status).toBe(200);
    expect(resolvedRes.body.data.complaint.status).toBe(STATUSES.RESOLVED);
    expect(resolvedRes.body.data.complaint.resolved_at).not.toBeNull();
    expect(resolvedRes.body.data.complaint.history).toHaveLength(3);

    // 6. Student sees updated RESOLVED status and latest remarks
    const studentDetailRes = await request(app)
      .get(`/api/complaints/${created.complaint_id}`)
      .set('Authorization', `Bearer ${aaravToken}`);
    expect(studentDetailRes.status).toBe(200);
    expect(studentDetailRes.body.data.complaint.status).toBe(STATUSES.RESOLVED);
    expect(studentDetailRes.body.data.complaint.latest_remarks).toBe(
      'Replaced faulty capacitor and MCB.'
    );
  });

  test('Student cannot access another student complaint or update complaint status', async () => {
    // Priya submits her own complaint; Aarav should NOT see it in list or by ID
    const priyaCreateRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${priyaToken}`)
      .send({
        title: 'ECE lab projector bulb dim and flickering',
        category: 'Laboratory',
        location: 'ECE Lab 1',
        description: 'Projector display in ECE Lab 1 flickers intermittently.',
        urgency: 'MEDIUM',
      });
    expect(priyaCreateRes.status).toBe(201);
    const priyaComplaintId = priyaCreateRes.body.data.complaint.complaint_id;

    const aaravListRes = await request(app)
      .get('/api/complaints')
      .set('Authorization', `Bearer ${aaravToken}`);
    expect(aaravListRes.status).toBe(200);
    expect(
      aaravListRes.body.data.complaints.some((c) => c.complaint_id === priyaComplaintId)
    ).toBe(false);

    const aaravDetailRes = await request(app)
      .get(`/api/complaints/${priyaComplaintId}`)
      .set('Authorization', `Bearer ${aaravToken}`);
    expect(aaravDetailRes.status).toBe(403);

    // Student cannot update status
    const priyaUpdateRes = await request(app)
      .patch(`/api/complaints/${priyaComplaintId}/status`)
      .set('Authorization', `Bearer ${priyaToken}`)
      .send({ status: STATUSES.RESOLVED });
    expect(priyaUpdateRes.status).toBe(403);
  });

  test('Non-student roles cannot submit student complaints', async () => {
    const techCreate = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${techToken}`)
      .send({
        title: 'Test complaint by tech head',
        category: 'Electricity',
        location: 'Room 101',
        description: 'Should be forbidden for technician head.',
        urgency: 'LOW',
      });
    expect(techCreate.status).toBe(403);

    const vpCreate = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${vpToken}`)
      .send({
        title: 'Test complaint by VP',
        category: 'Electricity',
        location: 'Room 101',
        description: 'Should be forbidden for vice principal.',
        urgency: 'LOW',
      });
    expect(vpCreate.status).toBe(403);
  });

  test('Invalid complaint payload and invalid status transitions are rejected', async () => {
    const invalidPayload = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${aaravToken}`)
      .send({
        title: 'Bad',
        category: 'InvalidCategory',
        location: 'A',
        description: 'Too short',
        urgency: 'CRITICAL',
      });
    expect(invalidPayload.status).toBe(400);

    const createPendingRes = await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${aaravToken}`)
      .send({
        title: 'Main gate street light not turning on',
        category: 'Electricity',
        location: 'Campus Main Gate',
        description: 'Street light pole near main gate remains off at night.',
        urgency: 'HIGH',
      });
    expect(createPendingRes.status).toBe(201);
    const pendingId = createPendingRes.body.data.complaint.complaint_id;

    // Technician Head cannot jump directly from PENDING -> RESOLVED
    const skipStep = await request(app)
      .patch(`/api/complaints/${pendingId}/status`)
      .set('Authorization', `Bearer ${techToken}`)
      .send({ status: STATUSES.RESOLVED });
    expect(skipStep.status).toBe(400);

    // Vice Principal marks complaint resolved
    const vpResolve = await request(app)
      .patch(`/api/complaints/${pendingId}/status`)
      .set('Authorization', `Bearer ${vpToken}`)
      .send({
        status: STATUSES.RESOLVED,
        remarks: 'Emergency repair completed immediately.',
      });
    expect(vpResolve.status).toBe(200);
    expect(vpResolve.body.data.complaint.status).toBe(STATUSES.RESOLVED);

    // Cannot revert RESOLVED -> PENDING
    const revertRes = await request(app)
      .patch(`/api/complaints/${pendingId}/status`)
      .set('Authorization', `Bearer ${vpToken}`)
      .send({ status: STATUSES.PENDING });
    expect(revertRes.status).toBe(400);
  });

  test('Vice Principal can filter complaints by category and status', async () => {
    await request(app)
      .post('/api/complaints')
      .set('Authorization', `Bearer ${aaravToken}`)
      .send({
        title: 'Canteen water filter not working',
        category: 'Food & Canteen',
        location: 'Main Canteen',
        description: 'Drinking water tap next to billing counter has no flow.',
        urgency: 'MEDIUM',
      });

    const filteredRes = await request(app)
      .get('/api/complaints?category=Food%20%26%20Canteen&status=PENDING')
      .set('Authorization', `Bearer ${vpToken}`);

    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.data.complaints).toHaveLength(1);
    expect(filteredRes.body.data.complaints[0].category).toBe('Food & Canteen');
  });
});
