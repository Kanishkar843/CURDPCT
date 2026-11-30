import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { User } from './models/User.js';

const issuer = 'taskwell';
const audience = 'taskwell-web';
const dummyHash = await bcrypt.hash('unused-timing-comparison-password', 12);
const credentials = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    password: z
      .string()
      .min(12)
      .refine(
        (value) => Buffer.byteLength(value, 'utf8') <= 72,
        'Password must be at most 72 UTF-8 bytes.',
      ),
  })
  .strict();

export function authRouter(config) {
  const router = Router();
  router.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 30,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Too many authentication attempts. Try again in 15 minutes.' },
    }),
  );
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  for (const action of ['register', 'login']) {
    router.post(`/${action}`, async (req, res) => {
      const parsed = credentials.safeParse(req.body);
      if (!parsed.success)
        return res
          .status(400)
          .json({
            error:
              'Enter a valid email and a password of at least 12 characters (maximum 72 UTF-8 bytes).',
          });
      const { email, password } = parsed.data;
      let user;
      if (action === 'register') {
        const passwordHash = await bcrypt.hash(password, 12);
        user = await User.create({ email, passwordHash });
      } else {
        user = await User.findOne({ email }).select('+passwordHash');
        const valid = await bcrypt.compare(password, user?.passwordHash || dummyHash);
        if (!user || !valid)
          return res.status(401).json({ error: 'Email or password is incorrect.' });
      }
      const token = jwt.sign({}, config.jwtSecret, {
        subject: user.id,
        expiresIn: '1h',
        algorithm: 'HS256',
        issuer,
        audience,
      });
      res
        .status(action === 'register' ? 201 : 200)
        .json({ token, user: { id: user.id, email: user.email } });
    });
  }
  return router;
}

export function requireAuth(config) {
  return (req, res, next) => {
    const header = req.get('Authorization');
    if (!header?.startsWith('Bearer '))
      return res.status(401).json({ error: 'Please log in to continue.' });
    try {
      const payload = jwt.verify(header.slice(7), config.jwtSecret, {
        algorithms: ['HS256'],
        issuer,
        audience,
      });
      if (typeof payload.sub !== 'string' || !/^[a-f0-9]{24}$/i.test(payload.sub))
        throw new Error('Invalid subject');
      req.user = { id: payload.sub };
      res.set('Cache-Control', 'no-store');
      next();
    } catch {
      res.status(401).json({ error: 'Your session expired. Please log in again.' });
    }
  };
}
