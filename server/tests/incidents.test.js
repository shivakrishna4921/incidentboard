const request = require('supertest');
const app = require('../src/app');
const Comment = require('../src/models/Comment');

const registerUser = async (name, email) => {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
  });
  return { token: res.body.token, user: res.body.user };
};

describe('Incidents & Comments API (/api/incidents)', () => {
  it('creates an incident, logs activity, filters, and enforces ownership', async () => {
    const owner = await registerUser('Owner One', 'owner@test.com');
    const other = await registerUser('Other Two', 'other@test.com');

    const createRes = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        title: 'API Gateway 502 spike',
        description: 'Upstream timeout on auth cluster',
        service: 'api-gateway',
        severity: 'Critical',
      });

    expect(createRes.status).toBe(201);
    const incidentId = createRes.body.incident._id;

    const badCreate = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ description: 'No title', service: 'db' });
    expect(badCreate.status).toBe(400);

    const listRes = await request(app)
      .get('/api/incidents?severity=Critical&page=1&limit=5')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.items).toHaveLength(1);
    expect(listRes.body.total).toBe(1);

    const forbiddenRes = await request(app)
      .put(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${other.token}`)
      .send({ status: 'Investigating' });
    expect(forbiddenRes.status).toBe(403);

    const commentRes = await request(app)
      .post(`/api/incidents/${incidentId}/comments`)
      .set('Authorization', `Bearer ${other.token}`)
      .send({ body: 'Checking pod logs now' });
    expect(commentRes.status).toBe(201);

    const detailRes = await request(app)
      .get(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.comments).toHaveLength(1);
    expect(detailRes.body.timeline).toHaveLength(2);

    const delRes = await request(app)
      .delete(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(delRes.status).toBe(200);

    const remainingComments = await Comment.countDocuments({
      incident: incidentId,
    });
    expect(remainingComments).toBe(0);
  });

  it('returns 400 for malformed ObjectId and 404 for missing incident comment', async () => {
    const user = await registerUser('Tester', 'tester@test.com');

    const badIdRes = await request(app)
      .get('/api/incidents/not-a-valid-object-id')
      .set('Authorization', `Bearer ${user.token}`);
    expect(badIdRes.status).toBe(400);

    const missingRes = await request(app)
      .post('/api/incidents/507f1f77bcf86cd799439011/comments')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ body: 'Hello?' });
    expect(missingRes.status).toBe(404);
  });
});
