import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { Chunk } from '../src/models/Chunk.js';
import { DocumentModel } from '../src/models/Document.js';
import { getFileType, readDocument } from '../src/services/extractText.js';
import { signToken } from '../src/utils/token.js';

afterEach(() => vi.restoreAllMocks());

const auth = `Bearer ${signToken('507f1f77bcf86cd799439011')}`;
const upload = (content: string | Buffer, filename: string) =>
  request(app).post('/documents').set('Authorization', auth).attach('file', Buffer.from(content), filename);

/** Builds a tiny but valid one-page PDF. */
function makePdf(text: string) {
  const stream = `BT /F1 12 Tf 20 100 Td (${text}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  return Buffer.from(`${pdf}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
}

describe('reading files', () => {
  it('accepts supported extensions only', () => {
    expect(getFileType('Policy.PDF')).toBe('pdf');
    expect(getFileType('notes.markdown')).toBe('md');
    expect(() => getFileType('virus.exe')).toThrow('Only PDF');
  });

  it('extracts text from a PDF', async () => {
    const result = await readDocument(makePdf('Annual leave is 18 days'), 'pdf');
    expect(result.text).toContain('Annual leave is 18 days');
    expect(result.pageCount).toBe(1);
  });
});

describe('POST /documents', () => {
  it('requires login', async () => {
    expect((await request(app).post('/documents')).status).toBe(401);
  });

  it.each([
    ['image.png', 'data', 415],
    ['empty.txt', '   ', 422],
    ['fake.pdf', 'not a pdf', 422],
    ['binary.txt', 'a\0b', 422],
    ['big.txt', 'a'.repeat(5 * 1024 * 1024 + 1), 413],
  ])('rejects %s', async (name, content, status) => {
    expect((await upload(content, name)).status).toBe(status);
  });

  it('saves the document for the logged-in user and hides the text', async () => {
    const create = vi
      .spyOn(DocumentModel, 'create')
      .mockImplementation((async (data: object) => ({ toObject: () => data })) as never);

    const res = await upload('hello', 'a.txt');

    expect(res.status).toBe(201);
    expect(create.mock.calls[0][0]).toMatchObject({ owner: '507f1f77bcf86cd799439011', charCount: 5 });
    expect(res.body.document.text).toBeUndefined();
  });
});

describe('DELETE /documents/:id', () => {
  it('also removes the search chunks', async () => {
    vi.spyOn(DocumentModel, 'findOneAndDelete').mockResolvedValue({} as never);
    const chunks = vi.spyOn(Chunk, 'deleteMany').mockResolvedValue({} as never);
    const res = await request(app).delete('/documents/507f1f77bcf86cd799439099').set('Authorization', auth);
    expect(res.status).toBe(204);
    expect(chunks).toHaveBeenCalledWith({ document: '507f1f77bcf86cd799439099' });
  });

  it("cannot delete another user's document", async () => {
    const remove = vi.spyOn(DocumentModel, 'findOneAndDelete').mockResolvedValue(null as never);
    const res = await request(app).delete('/documents/507f1f77bcf86cd799439099').set('Authorization', auth);
    expect(res.status).toBe(404);
    expect(remove.mock.calls[0][0]).toMatchObject({ owner: '507f1f77bcf86cd799439011' });
  });
});
