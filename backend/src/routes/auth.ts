import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { signToken } from '../utils/token.js';

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));

const signupSchema = z.object({
  name: z.string('Name is required').trim().min(2, 'Name must be at least 2 characters').max(60, 'Name is too long'),
  email,
  password: z
    .string('Password is required')
    .min(8, 'Password must be at least 8 characters')
    // bcrypt ignores everything after 72 bytes.
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long'),
});

const loginSchema = z.object({
  email,
  password: z.string('Password is required').min(1, 'Password is required'),
});

// Slows down password guessing.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again in 15 minutes' } },
});

export const authRouter = Router();

authRouter.post('/signup', limiter, async (req, res) => {
  const { name, email, password } = signupSchema.parse(req.body ?? {});
  if (await User.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists', 'EMAIL_TAKEN');
  }

  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  res.status(201).json({ token: signToken(user.id), user: { id: user.id, name, email } });
});

authRouter.post('/login', limiter, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body ?? {});
  const user = await User.findOne({ email }).select('+passwordHash');

  // Same message for both cases, so nobody can discover which emails are registered.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'Incorrect email or password', 'INVALID_CREDENTIALS');
  }

  res.json({ token: signToken(user.id), user: { id: user.id, name: user.name, email } });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new AppError(401, 'This account no longer exists', 'INVALID_TOKEN');
  res.json({ user: { id: user.id, name: user.name, email: user.email } });
});
