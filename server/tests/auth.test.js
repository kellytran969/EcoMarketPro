const request = require('supertest');
const { createApp } = require('../src/app');
const { register, registerAdmin } = require('./helpers');

const app = createApp();
const api = () => request(app);

describe('auth', () => {
  test('registers a user and returns a token', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Jane', email: 'jane@example.com', password: 'password123' });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('jane@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(typeof res.body.token).toBe('string');
  });

  test('rejects duplicate email', async () => {
    await register(api());
    const res = await register(api());
    expect(res.status).toBe(409);
  });

  test('rejects short password', async () => {
    const res = await register(api(), { password: 'short' });
    expect(res.status).toBe(400);
  });

  test('logs in with valid credentials', async () => {
    await register(api());
    const res = await api()
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
  });

  test('rejects wrong password', async () => {
    await register(api());
    const res = await api()
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'wrongpass1' });
    expect(res.status).toBe(401);
  });

  test('GET /me returns the current user with a valid token', async () => {
    const reg = await register(api());
    const res = await api()
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('test@example.com');
  });

  test('GET /me rejects missing token', async () => {
    const res = await api().get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('GET /me rejects garbage token', async () => {
    const res = await api()
      .get('/api/auth/me')
      .set('Authorization', 'Bearer nope');
    expect(res.status).toBe(401);
  });

  test('admin helper produces an admin token', async () => {
    const { token } = await registerAdmin();
    expect(typeof token).toBe('string');
  });
});
