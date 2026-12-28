import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { User } from '../src/models/User.js';

afterEach(() => vi.restoreAllMocks());

describe('POST /signup', () => {
  it('rejects a short password', async () => {
    const res = await request(app).post('/signup').send({ name: 'Asha', email: 'a@example.com', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('stores a hash, never the plain password', async () => {
    vi.spyOn(User, 'exists').mockResolvedValue(null);
    const create = vi.spyOn(User, 'create').mockResolvedValue({ id: 'u1' } as never);

    const res = await request(app)
      .post('/signup')
      .send({ name: 'Asha', email: 'A@Example.com', password: 'secret-pass-1' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    const saved = create.mock.calls[0][0] as unknown as { email: string; passwordHash: string };
    expect(saved.email).toBe('a@example.com');
    expect(await bcrypt.compare('secret-pass-1', saved.passwordHash)).toBe(true);
  });
});

describe('POST /login', () => {
  it('rejects an unknown email', async () => {
    vi.spyOn(User, 'findOne').mockReturnValue({ select: async () => null } as never);
    const res = await request(app).post('/login').send({ email: 'no@example.com', password: 'whatever1' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});

describe('protected route', () => {
  it('requires a token', async () => {
    const res = await request(app).get('/me');
    expect(res.body.error.code).toBe('NO_TOKEN');
  });

  it('reports an expired token', async () => {
    const token = jwt.sign({ sub: 'u1', exp: 1 }, process.env.JWT_SECRET!);
    const res = await request(app).get('/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
  });
});
