import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import jwt from 'jsonwebtoken';

const config = { jwtSecret: 'only-for-tests-'.repeat(4) };
const app = createApp(config);
let mongo;
const password = 'a-long-test-password';
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init();
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

test('register, normalize email, hash password, login and reject invalid credentials', async () => {
  const registered = await request(app)
    .post('/api/auth/register')
    .send({ email: ' Owner@Example.com ', password })
    .expect(201);
  assert.equal(registered.body.user.email, 'owner@example.com');
  assert.equal(typeof registered.body.token, 'string');
  assert.equal(registered.body.user.passwordHash, undefined);
  const user = await User.findOne({ email: 'owner@example.com' }).select('+passwordHash');
  assert.notEqual(user.passwordHash, password);
  assert.equal(await bcrypt.compare(password, user.passwordHash), true);
  await request(app)
    .post('/api/auth/register')
    .send({ email: 'owner@example.com', password })
    .expect(409);
  await request(app)
    .post('/api/auth/login')
    .send({ email: 'owner@example.com', password })
    .expect(200);
  await request(app)
    .post('/api/auth/login')
    .send({ email: 'owner@example.com', password: 'wrong-long-password' })
    .expect(401);
  await request(app)
    .post('/api/auth/register')
    .send({ email: 'invalid', password: 'short' })
    .expect(400);
  await request(app).get('/api/health').expect(200);
});

test('task CRUD enforces authentication, ownership and validation', async () => {
  const signup = async (email) =>
    (await request(app).post('/api/auth/register').send({ email, password }).expect(201)).body
      .token;
  const owner = await signup('tasks@example.com');
  const outsider = await signup('outsider@example.com');
  const auth = (token) => ({ Authorization: `Bearer ${token}` });
  await request(app).get('/api/tasks').expect(401);
  await request(app).get('/api/tasks').set(auth('invalid')).expect(401);
  await request(app).post('/api/tasks').set(auth(owner)).send({ title: '   ' }).expect(400);
  await request(app)
    .post('/api/tasks')
    .set(auth(owner))
    .send({ title: 'Test', owner: '000000000000000000000000' })
    .expect(400);
  await request(app)
    .post('/api/tasks')
    .set(auth(owner))
    .send({ title: 'Test', dueDate: '2026-02-30' })
    .expect(400);
  const created = await request(app)
    .post('/api/tasks')
    .set(auth(owner))
    .send({ title: 'Ship project', description: 'Test it first', dueDate: '2026-12-20' })
    .expect(201);
  const id = created.body.task._id;
  assert.equal((await request(app).get('/api/tasks').set(auth(owner))).body.tasks.length, 1);
  assert.deepEqual((await request(app).get('/api/tasks').set(auth(outsider))).body.tasks, []);
  await request(app)
    .put(`/api/tasks/${id}`)
    .set(auth(outsider))
    .send({ title: 'Stolen' })
    .expect(404);
  await request(app).delete(`/api/tasks/${id}`).set(auth(outsider)).expect(404);
  const updated = await request(app)
    .put(`/api/tasks/${id}`)
    .set(auth(owner))
    .send({ title: 'Shipped', status: 'done', dueDate: null })
    .expect(200);
  assert.equal(updated.body.task.status, 'done');
  assert.equal(updated.body.task.dueDate, null);
  await request(app).delete('/api/tasks/not-an-id').set(auth(owner)).expect(400);
  await request(app).delete(`/api/tasks/${id}`).set(auth(owner)).expect(204);
  await request(app).delete(`/api/tasks/${id}`).set(auth(owner)).expect(404);
  assert.deepEqual((await request(app).get('/api/tasks').set(auth(owner))).body.tasks, []);
});

test('rejects expired and incorrectly scoped JWTs', async () => {
  for (const options of [
    { expiresIn: -1, audience: 'taskwell-web' },
    { expiresIn: '1h', audience: 'other-app' },
  ]) {
    const token = jwt.sign({}, config.jwtSecret, {
      subject: '000000000000000000000001',
      issuer: 'taskwell',
      ...options,
    });
    await request(app).get('/api/tasks').set('Authorization', `Bearer ${token}`).expect(401);
    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Unauthorized' })
      .expect(401);
  }
});

test('rejects malformed, oversized and unsafe credential payloads', async () => {
  await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{bad')
    .expect(400);
  await request(app)
    .post('/api/auth/register')
    .send({ email: 'large@example.com', password: 'a'.repeat(20000) })
    .expect(413);
  await request(app)
    .post('/api/auth/register')
    .send({ email: 'bytes@example.com', password: '💡'.repeat(20) })
    .expect(400);
  await request(app)
    .post('/api/auth/login')
    .send({ email: { $ne: null }, password })
    .expect(400);
  const wrong = await request(app)
    .post('/api/auth/login')
    .send({ email: 'owner@example.com', password: 'incorrect-password' })
    .expect(401);
  const unknown = await request(app)
    .post('/api/auth/login')
    .send({ email: 'unknown@example.com', password })
    .expect(401);
  assert.equal(wrong.body.error, unknown.body.error);
});

test('rate limits authentication attempts with a JSON response', async () => {
  const limited = createApp(config);
  for (let index = 0; index < 30; index++)
    await request(limited).post('/api/auth/login').send({}).expect(400);
  const response = await request(limited).post('/api/auth/login').send({}).expect(429);
  assert.match(response.body.error, /Too many/);
});
