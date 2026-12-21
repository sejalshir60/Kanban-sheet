process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';

const mongoose = require('mongoose');

let mongod;

// Uses TEST_MONGO_URI if you have a local MongoDB, otherwise an in-memory server.
exports.connect = async () => {
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
  }
  await mongoose.connect(uri);
};

exports.clear = async () => {
  for (const collection of Object.values(mongoose.connection.collections)) {
    await collection.deleteMany({});
  }
};

exports.close = async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
};

// Registers a user through the real API and returns { token, user }
exports.registerUser = async (request, app, overrides = {}) => {
  const body = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'secret123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  return { token: res.body.token, user: res.body.user };
};
