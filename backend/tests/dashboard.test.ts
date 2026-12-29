import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { Conversation } from '../src/models/Conversation.js';
import { DocumentModel } from '../src/models/Document.js';
import { signToken } from '../src/utils/token.js';

afterEach(() => vi.restoreAllMocks());

const userId = '507f1f77bcf86cd799439011';
const auth = `Bearer ${signToken(userId)}`;
/** Stands in for find().sort().skip().limit().select(). */
const query = (result: unknown[]) => {
  const promise: Promise<unknown[]> & Record<string, unknown> = Object.assign(Promise.resolve(result), {});
  for (const method of ['sort', 'skip', 'limit', 'select']) promise[method] = () => promise;
  return promise as never;
};

describe('GET /history', () => {
  it("searches only the user's own history and treats input literally", async () => {
    const find = vi.spyOn(Conversation, 'find').mockReturnValue(query([]));
    vi.spyOn(Conversation, 'countDocuments').mockResolvedValue(0 as never);

    const res = await request(app).get('/history?search=a.*&days=7').set('Authorization', auth);

    expect(res.status).toBe(200);
    const filter = find.mock.calls[0][0] as unknown as { user: string; $or: { question?: { $regex: string } }[] };
    expect(filter.user).toBe(userId);
    expect(filter.$or[0].question?.$regex).toBe('a\\.\\*');
    expect(filter).toHaveProperty('createdAt.$gte');
  });

  it('rejects a bad filter', async () => {
    expect((await request(app).get('/history?days=abc').set('Authorization', auth)).status).toBe(400);
  });
});

describe('GET /dashboard', () => {
  it('requires login', async () => {
    expect((await request(app).get('/dashboard')).status).toBe(401);
  });

  it('adds up the totals', async () => {
    vi.spyOn(DocumentModel, 'countDocuments').mockResolvedValue(3 as never);
    vi.spyOn(Conversation, 'countDocuments').mockResolvedValue(4 as never);
    vi.spyOn(DocumentModel, 'find').mockReturnValue(query([]));
    vi.spyOn(Conversation, 'find').mockReturnValue(query([]));
    vi.spyOn(DocumentModel, 'aggregate').mockResolvedValue([
      { _id: 'pdf', count: 2, bytes: 100 },
      { _id: 'txt', count: 1, bytes: 50 },
    ] as never);

    const res = await request(app).get('/dashboard').set('Authorization', auth);

    expect(res.body).toMatchObject({ totalDocuments: 3, totalQuestions: 4, totalBytes: 150 });
    expect(res.body.documentsByType).toHaveLength(2);
    expect(res.body.recentUploads).toEqual([]);
  });
});
