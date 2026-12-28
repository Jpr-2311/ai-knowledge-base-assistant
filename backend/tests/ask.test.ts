import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { Chunk } from '../src/models/Chunk.js';
import { Conversation } from '../src/models/Conversation.js';
import { DocumentModel } from '../src/models/Document.js';
import { chunkText } from '../src/services/chunk.js';
import { cosineSimilarity } from '../src/services/retrieval.js';
import { signToken } from '../src/utils/token.js';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const auth = `Bearer ${signToken('507f1f77bcf86cd799439011')}`;
const documentId = '507f1f77bcf86cd799439099';
const ask = () => request(app).post('/ask').set('Authorization', auth).send({ documentId, question: 'How much leave?' });

const findDocument = (result: object | null) =>
  vi.spyOn(DocumentModel, 'findOne').mockReturnValue({ select: async () => result } as never);

/** An already-indexed document with two chunks. */
function mockIndexedDocument() {
  findDocument({ id: documentId, name: 'policy.txt', text: 'x' });
  vi.spyOn(Chunk, 'exists').mockResolvedValue({} as never);
  vi.spyOn(Chunk, 'find').mockReturnValue({
    lean: async () => [
      { text: 'Office opens at nine', embedding: [0, 1] },
      { text: 'Annual leave is 18 days', embedding: [1, 0] },
    ],
  } as never);
}

describe('helpers', () => {
  it('splits long text into overlapping chunks without losing the end', () => {
    const text = `${'word '.repeat(600)}THE-END`;
    const chunks = chunkText(text);
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.every((c) => c.length <= 1200)).toBe(true);
    expect(chunks.at(-1)).toContain('THE-END');
  });

  it('scores similar vectors higher', () => {
    expect(cosineSimilarity([1, 0], [1, 0])).toBe(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
  });
});

describe('POST /ask', () => {
  it("cannot ask about another user's document", async () => {
    findDocument(null);
    expect((await ask()).status).toBe(404);
  });

  it('sends the closest chunk first and saves the cited source', async () => {
    mockIndexedDocument();
    const fetchMock = vi.fn(async (url: string, _init: { body: string }) =>
      Response.json(
        url.endsWith('batchEmbedContents')
          ? { embeddings: [{ values: [1, 0] }] }
          : { candidates: [{ content: { parts: [{ text: '18 days [1]' }] } }] },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const save = vi.spyOn(Conversation, 'create').mockImplementation((async (data: object) => data) as never);

    const res = await ask();

    expect(res.status).toBe(201);
    expect(fetchMock.mock.calls[1][1].body).toContain('[1]\\nAnnual leave is 18 days');
    expect(save.mock.calls[0][0]).toMatchObject({ sources: [{ number: 1, text: 'Annual leave is 18 days' }] });
  });

  it('reports an AI usage limit clearly and saves nothing', async () => {
    mockIndexedDocument();
    vi.stubGlobal('fetch', async () => new Response('quota', { status: 429 }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const save = vi.spyOn(Conversation, 'create');

    const res = await ask();

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('AI_RATE_LIMIT');
    expect(save).not.toHaveBeenCalled();
  });
});
