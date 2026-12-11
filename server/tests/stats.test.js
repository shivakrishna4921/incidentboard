const request = require('supertest');
const app = require('../src/app');

describe('Stats API (/api/stats)', () => {
  it('returns accurate severity and status counts', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Stats User',
      email: 'stats@test.com',
      password: 'Password123',
    });
    const token = reg.body.token;

    const samples = [
      {
        title: 'DB CPU high',
        description: '95% CPU',
        service: 'postgres',
        severity: 'Critical',
        status: 'Open',
      },
      {
        title: 'Cache miss',
        description: 'Redis eviction',
        service: 'redis',
        severity: 'High',
        status: 'Investigating',
      },
      {
        title: 'Webhook delay',
        description: 'Queue lag',
        service: 'worker',
        severity: 'Critical',
        status: 'Resolved',
      },
    ];

    for (const item of samples) {
      await request(app)
        .post('/api/incidents')
        .set('Authorization', `Bearer ${token}`)
        .send(item);
    }

    const res = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.stats.total).toBe(3);
    expect(res.body.stats.bySeverity.Critical).toBe(2);
    expect(res.body.stats.bySeverity.High).toBe(1);
    expect(res.body.stats.byStatus.Open).toBe(1);
    expect(res.body.stats.byStatus.Investigating).toBe(1);
    expect(res.body.stats.byStatus.Resolved).toBe(1);
    expect(res.body.stats.recent).toHaveLength(3);
  });
});
