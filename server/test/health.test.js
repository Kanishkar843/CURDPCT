import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { readConfig } from '../src/config.js';

const app = createApp({ jwtSecret: 'test-only-secret-'.repeat(4) });
test('health reports an unavailable database honestly', async () => {
  const response = await request(app).get('/api/health').expect(503);
  assert.equal(response.body.status, 'unavailable');
});
test('unknown API endpoints return JSON', async () => {
  const response = await request(app).get('/api/missing').expect(404);
  assert.equal(typeof response.body.error, 'string');
});
test('configuration rejects missing or placeholder secrets', () => {
  assert.throws(() => readConfig({}), /MONGO_URI/);
  assert.throws(
    () => readConfig({ MONGO_URI: 'mongodb://localhost/test', JWT_SECRET: 'replace-secret' }),
    /JWT_SECRET/,
  );
});
