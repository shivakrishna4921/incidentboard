const request = require('supertest');
const app = require('../src/app');

describe('Auth API (/api/auth)', () => {
  const userPayload = {
    name: 'Shiva Krishna',
    email: 'shiva@friggacloud.dev',
    password: 'Password123',
  };

  it('registers a new user and returns 201 with token', async () => {
    const res = await request(app).post('/api/auth/register').send(userPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(userPayload.email);
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('returns 409 on duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send(userPayload);
    const res = await request(app).post('/api/auth/register').send(userPayload);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 when password is shorter than 6 characters', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...userPayload, password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 401 when logging in with wrong password', async () => {
    await request(app).post('/api/auth/register').send(userPayload);
    const res = await request(app).post('/api/auth/login').send({
      email: userPayload.email,
      password: 'WrongPassword',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns 401 on GET /api/auth/me without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
