import { jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';

const TEST_SECRET = 'test-jwt-secret-key';
const TEST_USER_ID = '507f1f77bcf86cd799439011';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = TEST_SECRET;

const { app } = await import('../src/server.js');
const User = (await import('../src/models/User.js')).default;
const Incident = (await import('../src/models/Incident.js')).default;
const Runbook = (await import('../src/models/Runbook.js')).default;

const makeAuthHeader = () =>
  `Bearer ${jwt.sign({ id: TEST_USER_ID }, process.env.JWT_SECRET)}`;

const makeIncidentDoc = (overrides = {}) => {
  const doc = {
    _id: '507f1f77bcf86cd799439101',
    title: 'Sample Incident',
    description: '',
    service: 'core-api',
    severity: 'medium',
    status: 'open',
    runbook: null,
    resolutionNotes: '',
    resolvedAt: null,
    createdBy: TEST_USER_ID,
    createdAt: new Date('2026-12-19T10:00:00.000Z'),
    updatedAt: new Date('2026-12-19T10:00:00.000Z'),
    ...overrides,
  };
  doc.populate = jest.fn().mockResolvedValue(doc);
  doc.save = jest.fn().mockResolvedValue(doc);
  return doc;
};

const makeRunbookDoc = (overrides = {}) => {
  const doc = {
    _id: '507f1f77bcf86cd799439201',
    title: 'Sample Runbook',
    service: 'core-api',
    category: 'General',
    tags: [],
    content: '## Steps\n1. Check logs',
    createdBy: TEST_USER_ID,
    createdAt: new Date('2026-12-19T10:00:00.000Z'),
    updatedAt: new Date('2026-12-19T10:00:00.000Z'),
    ...overrides,
  };
  doc.populate = jest.fn().mockResolvedValue(doc);
  doc.save = jest.fn().mockResolvedValue(doc);
  return doc;
};

const mockAuthenticatedUser = () => {
  jest.spyOn(User, 'findById').mockReturnValue({
    select: jest.fn().mockResolvedValue({
      _id: TEST_USER_ID,
      name: 'Test Engineer',
      email: 'test@example.com',
      role: 'admin',
    }),
  });
};

describe('Incident & Runbook Tracker API', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = TEST_SECRET;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.env = { ...originalEnv };
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = TEST_SECRET;
  });

  test('GET /api/health returns 200 { status: "ok", timestamp }', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(typeof res.body.timestamp).toBe('string');
  });

  describe('Auth guard', () => {
    test('protected routes return 401 when Bearer token is missing or invalid', async () => {
      const missingInc = await request(app).get('/api/incidents');
      const missingRb = await request(app).get('/api/runbooks');
      const invalidInc = await request(app)
        .get('/api/incidents')
        .set('Authorization', 'Bearer not-a-real-jwt');

      expect(missingInc.status).toBe(401);
      expect(missingRb.status).toBe(401);
      expect(invalidInc.status).toBe(401);
    });
  });

  describe('Zod validation & normalization', () => {
    beforeEach(() => {
      mockAuthenticatedUser();
    });

    test('POST /api/incidents missing title returns 400 with structured errors', async () => {
      const res = await request(app)
        .post('/api/incidents')
        .set('Authorization', makeAuthHeader())
        .send({ severity: 'high' });

      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Validation failed');
      expect(Array.isArray(res.body.errors)).toBe(true);
      expect(res.body.errors.some((e) => e.path === 'title')).toBe(true);
    });

    test('POST /api/incidents trims title and maps runbook: "" to null', async () => {
      let capturedPayload;
      jest.spyOn(Incident, 'create').mockImplementation(async (data) => {
        capturedPayload = data;
        return makeIncidentDoc(data);
      });

      const res = await request(app)
        .post('/api/incidents')
        .set('Authorization', makeAuthHeader())
        .send({ title: '  Outage  ', runbook: '' });

      expect(res.status).toBe(201);
      expect(capturedPayload.title).toBe('Outage');
      expect(capturedPayload.runbook).toBeNull();
      expect(res.body.title).toBe('Outage');
      expect(res.body.runbook).toBeNull();
    });

    test('POST /api/runbooks trims and deduplicates tags case-insensitively', async () => {
      let capturedPayload;
      jest.spyOn(Runbook, 'create').mockImplementation(async (data) => {
        capturedPayload = data;
        return makeRunbookDoc(data);
      });

      const res = await request(app)
        .post('/api/runbooks')
        .set('Authorization', makeAuthHeader())
        .send({
          title: 'DB Pool Recovery',
          service: 'payments-db',
          tags: ['Postgres', 'postgres', '  db  ', ''],
          content: '## Mitigation\n1. Restart pooler',
        });

      expect(res.status).toBe(201);
      expect(capturedPayload.tags).toEqual(['Postgres', 'db']);
      expect(res.body.tags).toEqual(['Postgres', 'db']);
    });
  });

  describe('Partial PUT & ObjectId validation', () => {
    beforeEach(() => {
      mockAuthenticatedUser();
    });

    test('PUT /api/incidents/:id allows partial status update and rejects invalid status', async () => {
      const doc = makeIncidentDoc({ status: 'open' });
      jest.spyOn(Incident, 'findById').mockResolvedValue(doc);

      const okRes = await request(app)
        .put(`/api/incidents/${doc._id}`)
        .set('Authorization', makeAuthHeader())
        .send({ status: 'investigating' });

      expect(okRes.status).toBe(200);
      expect(okRes.body.status).toBe('investigating');

      const badRes = await request(app)
        .put(`/api/incidents/${doc._id}`)
        .set('Authorization', makeAuthHeader())
        .send({ status: 'broken' });

      expect(badRes.status).toBe(400);
      expect(badRes.body.message).toBe('Validation failed');
    });

    test('GET and PUT /api/incidents/invalid-id return 400', async () => {
      const getRes = await request(app)
        .get('/api/incidents/invalid-id')
        .set('Authorization', makeAuthHeader());

      const putRes = await request(app)
        .put('/api/incidents/invalid-id')
        .set('Authorization', makeAuthHeader())
        .send({ status: 'broken' });

      expect(getRes.status).toBe(400);
      expect(getRes.body.message).toBe('Invalid ObjectId format');
      expect(putRes.status).toBe(400);
      expect(putRes.body.message).toBe('Invalid ObjectId format');
    });
  });

  describe('Regex escaping on ?search=', () => {
    beforeEach(() => {
      mockAuthenticatedUser();
    });

    test('GET /api/incidents and /api/runbooks handle regex metacharacters safely', async () => {
      const incChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue([]),
      };
      const rbChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockResolvedValue([]),
      };
      const incFindSpy = jest.spyOn(Incident, 'find').mockReturnValue(incChain);
      const rbFindSpy = jest.spyOn(Runbook, 'find').mockReturnValue(rbChain);

      const query = encodeURIComponent('[invalid(regex');
      const incRes = await request(app)
        .get(`/api/incidents?search=${query}`)
        .set('Authorization', makeAuthHeader());
      const rbRes = await request(app)
        .get(`/api/runbooks?search=${query}`)
        .set('Authorization', makeAuthHeader());

      expect(incRes.status).toBe(200);
      expect(rbRes.status).toBe(200);
      expect(incFindSpy.mock.calls[0][0].$or[0].title).toBeInstanceOf(RegExp);
      expect(rbFindSpy.mock.calls[0][0].$or[0].title).toBeInstanceOf(RegExp);
    });
  });

  describe('Runbook delete cleanup', () => {
    beforeEach(() => {
      mockAuthenticatedUser();
    });

    test('DELETE /api/runbooks/:id clears linked incident runbook refs', async () => {
      const rbId = '507f1f77bcf86cd799439201';
      jest.spyOn(Runbook, 'findByIdAndDelete').mockResolvedValue(makeRunbookDoc({ _id: rbId }));
      const updateManySpy = jest
        .spyOn(Incident, 'updateMany')
        .mockResolvedValue({ acknowledged: true, modifiedCount: 1 });

      const res = await request(app)
        .delete(`/api/runbooks/${rbId}`)
        .set('Authorization', makeAuthHeader());

      expect(res.status).toBe(200);
      expect(updateManySpy).toHaveBeenCalledWith({ runbook: rbId }, { $set: { runbook: null } });
    });

    test('DELETE /api/runbooks/:id returns 404 when runbook does not exist', async () => {
      jest.spyOn(Runbook, 'findByIdAndDelete').mockResolvedValue(null);
      const updateManySpy = jest.spyOn(Incident, 'updateMany').mockResolvedValue({});

      const res = await request(app)
        .delete('/api/runbooks/000000000000000000000000')
        .set('Authorization', makeAuthHeader());

      expect(res.status).toBe(404);
      expect(updateManySpy).not.toHaveBeenCalled();
    });
  });

  describe('resolvedAt lifecycle', () => {
    beforeEach(() => {
      mockAuthenticatedUser();
    });

    test('create resolved sets resolvedAt; create open sets resolvedAt to null', async () => {
      jest.spyOn(Incident, 'create').mockImplementation(async (data) => makeIncidentDoc(data));

      const resolvedRes = await request(app)
        .post('/api/incidents')
        .set('Authorization', makeAuthHeader())
        .send({ title: 'Fixed issue', status: 'resolved' });

      const openRes = await request(app)
        .post('/api/incidents')
        .set('Authorization', makeAuthHeader())
        .send({ title: 'Open issue', status: 'open' });

      expect(resolvedRes.status).toBe(201);
      expect(resolvedRes.body.resolvedAt).not.toBeNull();
      expect(openRes.status).toBe(201);
      expect(openRes.body.resolvedAt).toBeNull();
    });

    test('open -> resolved sets timestamp, edit while resolved preserves it, resolved -> open clears it', async () => {
      const doc = makeIncidentDoc({ status: 'open', resolvedAt: null });
      jest.spyOn(Incident, 'findById').mockResolvedValue(doc);

      const toResolved = await request(app)
        .put(`/api/incidents/${doc._id}`)
        .set('Authorization', makeAuthHeader())
        .send({ status: 'resolved' });

      expect(toResolved.status).toBe(200);
      expect(toResolved.body.resolvedAt).not.toBeNull();
      const capturedTimestamp = toResolved.body.resolvedAt;

      const editTitle = await request(app)
        .put(`/api/incidents/${doc._id}`)
        .set('Authorization', makeAuthHeader())
        .send({ title: 'Renamed while resolved' });

      expect(editTitle.status).toBe(200);
      expect(editTitle.body.resolvedAt).toBe(capturedTimestamp);

      const reopen = await request(app)
        .put(`/api/incidents/${doc._id}`)
        .set('Authorization', makeAuthHeader())
        .send({ status: 'open' });

      expect(reopen.status).toBe(200);
      expect(reopen.body.resolvedAt).toBeNull();
    });
  });

  describe('GET /api/incidents/stats', () => {
    beforeEach(() => {
      mockAuthenticatedUser();
    });

    test('returns zeroed buckets, openCritical: 0, and avgMttrMinutes: null on empty DB', async () => {
      jest.spyOn(Incident, 'aggregate').mockResolvedValue([
        { total: [], byStatus: [], bySeverity: [], openCritical: [], mttr: [] },
      ]);

      const res = await request(app)
        .get('/api/incidents/stats')
        .set('Authorization', makeAuthHeader());

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        total: 0,
        openCritical: 0,
        byStatus: { open: 0, investigating: 0, mitigated: 0, resolved: 0 },
        bySeverity: { low: 0, medium: 0, high: 0, critical: 0 },
        avgMttrMinutes: null,
      });
    });

    test('computes openCritical excluding resolved criticals and rounds avgMttrMinutes', async () => {
      let capturedPipeline;
      jest.spyOn(Incident, 'aggregate').mockImplementation(async (pipeline) => {
        capturedPipeline = pipeline;
        return [
          {
            total: [{ count: 5 }],
            openCritical: [{ count: 2 }],
            byStatus: [
              { _id: 'open', count: 2 },
              { _id: 'investigating', count: 1 },
              { _id: 'resolved', count: 2 },
            ],
            bySeverity: [
              { _id: 'critical', count: 3 },
              { _id: 'high', count: 2 },
            ],
            mttr: [{ _id: null, avgDurationMs: 92.6 * 60000 }],
          },
        ];
      });

      const res = await request(app)
        .get('/api/incidents/stats')
        .set('Authorization', makeAuthHeader());

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(5);
      expect(res.body.openCritical).toBe(2);
      expect(res.body.byStatus).toEqual({
        open: 2,
        investigating: 1,
        mitigated: 0,
        resolved: 2,
      });
      expect(res.body.bySeverity).toEqual({
        low: 0,
        medium: 0,
        high: 2,
        critical: 3,
      });
      expect(res.body.avgMttrMinutes).toBe(93);
      expect(capturedPipeline[0].$facet.openCritical[0].$match).toEqual({
        severity: 'critical',
        status: { $ne: 'resolved' },
      });
    });
  });

  describe('Centralized error handler', () => {
    test('unmatched route returns JSON 404 with stack in non-prod and omits stack in production', async () => {
      const devRes = await request(app).get('/api/does-not-exist');
      expect(devRes.status).toBe(404);
      expect(devRes.body.message).toContain('Route not found');
      expect(typeof devRes.body.stack).toBe('string');

      process.env.NODE_ENV = 'production';
      const prodRes = await request(app).get('/api/does-not-exist');
      expect(prodRes.status).toBe(404);
      expect(prodRes.body.message).toContain('Route not found');
      expect(prodRes.body).not.toHaveProperty('stack');
    });
  });
});
