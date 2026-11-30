import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

export function readConfig(env = process.env) {
  if (!env.MONGO_URI) throw new Error('MONGO_URI is required. See server/.env.example.');
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32 || env.JWT_SECRET.startsWith('replace-')) {
    throw new Error('JWT_SECRET must be a generated secret of at least 32 characters.');
  }
  const port = Number(env.PORT || 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('PORT must be between 1 and 65535.');
  return {
    mongoUri: env.MONGO_URI,
    jwtSecret: env.JWT_SECRET,
    port,
    production: env.NODE_ENV === 'production',
    trustProxy: env.TRUST_PROXY === '1',
  };
}
