async function register(app, overrides = {}) {
  const res = await app
    .post('/api/auth/register')
    .send({
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
      ...overrides,
    });
  return res;
}

async function registerAdmin() {
  const User = require('../src/models/User');
  const user = new User({
    name: 'Admin',
    email: 'admin@example.com',
    role: 'admin',
  });
  await user.setPassword('password123');
  await user.save();
  const { signToken } = require('../src/utils/jwt');
  return { user, token: signToken(user) };
}

module.exports = { register, registerAdmin };
