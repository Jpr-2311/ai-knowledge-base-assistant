import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { signToken } from '../src/utils/token.js';

const auth = `Bearer ${signToken('507f1f77bcf86cd799439011')}`;

describe('badly formed requests are client errors, not server errors', () => {
  it('rejects an oversized JSON body with 413', async () => {
    const res = await request(app).post('/login').send({ email: 'a@b.co', password: 'x'.repeat(200_000) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('rejects an unknown charset with 415', async () => {
    const res = await request(app).post('/login').set('Content-Type', 'application/json; charset=latin1').send('{}');
    expect(res.status).toBe(415);
  });

  it.each([
    ['multipart/form-data; boundary=abc', '--abc\r\nContent-Disposition: form-data; name="file"; filename="a.txt"\r\n\r\nhi'],
    ['multipart/form-data', 'x'],
  ])('rejects a damaged upload (%s) with 400', async (type, body) => {
    const res = await request(app).post('/documents').set('Authorization', auth).set('Content-Type', type).send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('UPLOAD_ERROR');
  });
});
