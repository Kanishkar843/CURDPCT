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
