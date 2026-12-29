import { Router, type RequestHandler } from 'express';
import { isValidObjectId } from 'mongoose';
import multer from 'multer';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { Chunk } from '../models/Chunk.js';
import { DocumentModel, FILE_TYPES } from '../models/Document.js';
import { getFileType, readDocument } from '../services/extractText.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/escapeRegex.js';

export const MAX_FILE_MB = 5;

// Files stay in memory: we only keep the extracted text, so nothing is written to disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 1 },
  defParamCharset: 'utf8', // keeps non-English file names intact
});

// A damaged or cut-off upload is a bad request, not a server error.
const receiveFile: RequestHandler = (req, res, next) => {
  upload.single('file')(req, res, (error?: unknown) => {
    if (!error || error instanceof multer.MulterError) return next(error);
    next(new AppError(400, 'The upload was incomplete or damaged. Please try again', 'UPLOAD_ERROR'));
  });
};

const listSchema = z.object({
  search: z.string().trim().max(100).optional(),
  type: z.enum(FILE_TYPES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const notFound = () => new AppError(404, 'Document not found', 'NOT_FOUND');

export const documentRouter = Router();

documentRouter.use('/documents', requireAuth);

documentRouter.get('/documents', async (req, res) => {
  const { search, type, page, limit } = listSchema.parse(req.query);
  const filter = {
    owner: req.userId,
    ...(type && { type }),
    ...(search && { name: { $regex: escapeRegex(search), $options: 'i' } }),
  };
  const [documents, total] = await Promise.all([
    DocumentModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    DocumentModel.countDocuments(filter),
  ]);
  res.json({ documents, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});

documentRouter.post('/documents', receiveFile, async (req, res) => {
  const file = req.file;
  if (!file) throw new AppError(400, 'Choose a file to upload', 'NO_FILE');

  const type = getFileType(file.originalname);
  const { text, pageCount } = await readDocument(file.buffer, type);

  const created = await DocumentModel.create({
    owner: req.userId,
    name: file.originalname,
    type,
    size: file.size,
    pageCount,
    charCount: text.length,
    text,
  });
  const { text: _text, ...document } = created.toObject();
  res.status(201).json({ document });
});

// Lookups always include the owner, so one user can never reach another's document.
documentRouter.get('/documents/:id', async (req, res) => {
  const { id } = req.params;
  const document = isValidObjectId(id)
    ? await DocumentModel.findOne({ _id: id, owner: req.userId }).select('+text')
    : null;
  if (!document) throw notFound();
  res.json({ document });
});

documentRouter.delete('/documents/:id', async (req, res) => {
  const { id } = req.params;
  const deleted = isValidObjectId(id) && (await DocumentModel.findOneAndDelete({ _id: id, owner: req.userId }));
  if (!deleted) throw notFound();
  // The search index is useless without its document. Chat history is kept.
  await Chunk.deleteMany({ document: id });
  res.status(204).end();
});
