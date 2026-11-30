import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';

const config = { jwtSecret: 'only-for-tests-'.repeat(4) };
const app = createApp(config);
let mongo;
const password = 'a-long-test-password';
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.init();
});
after(async () => { await mongoose.disconnect(); await mongo?.stop(); });

test('register, normalize email, hash password, login and reject invalid credentials', async () => {
  const registered = await request(app).post('/api/auth/register').send({ email: ' Owner@Example.com ', password }).expect(201);
  assert.equal(registered.body.user.email, 'owner@example.com');
  assert.equal(typeof registered.body.token, 'string');
  assert.equal(registered.body.user.passwordHash, undefined);
  const user = await User.findOne({ email: 'owner@example.com' }).select('+passwordHash');
  assert.notEqual(user.passwordHash, password);
  assert.equal(await bcrypt.compare(password, user.passwordHash), true);
  await request(app).post('/api/auth/register').send({ email: 'owner@example.com', password }).expect(409);
  await request(app).post('/api/auth/login').send({ email: 'owner@example.com', password }).expect(200);
  await request(app).post('/api/auth/login').send({ email: 'owner@example.com', password: 'wrong-long-password' }).expect(401);
  await request(app).post('/api/auth/register').send({ email: 'invalid', password: 'short' }).expect(400);
  await request(app).get('/api/health').expect(200);
});

test('task CRUD enforces authentication, ownership and validation', async () => {
  const signup = async email => (await request(app).post('/api/auth/register').send({ email, password }).expect(201)).body.token;
  const owner = await signup('tasks@example.com');
  const outsider = await signup('outsider@example.com');
  const auth = token => ({ Authorization: `Bearer ${token}` });
  await request(app).get('/api/tasks').expect(401);
  await request(app).get('/api/tasks').set(auth('invalid')).expect(401);
  await request(app).post('/api/tasks').set(auth(owner)).send({ title: '   ' }).expect(400);
  await request(app).post('/api/tasks').set(auth(owner)).send({ title: 'Test', owner: '000000000000000000000000' }).expect(400);
  await request(app).post('/api/tasks').set(auth(owner)).send({ title: 'Test', dueDate: '2026-02-30' }).expect(400);
  const created = await request(app).post('/api/tasks').set(auth(owner)).send({ title: 'Ship project', description: 'Test it first', dueDate: '2026-12-20' }).expect(201);
  const id = created.body.task._id;
  assert.equal((await request(app).get('/api/tasks').set(auth(owner))).body.tasks.length, 1);
  assert.deepEqual((await request(app).get('/api/tasks').set(auth(outsider))).body.tasks, []);
  await request(app).put(`/api/tasks/${id}`).set(auth(outsider)).send({ title: 'Stolen' }).expect(404);
  await request(app).delete(`/api/tasks/${id}`).set(auth(outsider)).expect(404);
  const updated = await request(app).put(`/api/tasks/${id}`).set(auth(owner)).send({ title: 'Shipped', status: 'done', dueDate: null }).expect(200);
  assert.equal(updated.body.task.status, 'done');
  assert.equal(updated.body.task.dueDate, null);
  await request(app).delete('/api/tasks/not-an-id').set(auth(owner)).expect(400);
  await request(app).delete(`/api/tasks/${id}`).set(auth(owner)).expect(204);
  await request(app).delete(`/api/tasks/${id}`).set(auth(owner)).expect(404);
  assert.deepEqual((await request(app).get('/api/tasks').set(auth(owner))).body.tasks, []);
});
