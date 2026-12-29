import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { Conversation } from '../models/Conversation.js';
import { DocumentModel } from '../models/Document.js';
import { generateAnswer } from '../services/gemini.js';
import { findRelevantChunks } from '../services/retrieval.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/escapeRegex.js';

const objectId = z.string().refine((value) => isValidObjectId(value), 'Invalid document id');

const askSchema = z.object({
  documentId: objectId,
  question: z
    .string('Question is required')
    .trim()
    .min(3, 'Question is too short')
    .max(500, 'Question must be under 500 characters'),
});

const historySchema = z.object({
  documentId: objectId.optional(),
  search: z.string().trim().max(100).optional(),
  days: z.coerce.number().int().min(1).max(365).optional(), // only the last N days
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// Each question costs AI quota, so limit them per user.
const askLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  keyGenerator: (req) => req.userId!,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many questions. Wait a minute and try again' } },
});

export const askRouter = Router();

askRouter.post('/ask', requireAuth, askLimiter, async (req, res) => {
  const { documentId, question } = askSchema.parse(req.body ?? {});
  const document = await DocumentModel.findOne({ _id: documentId, owner: req.userId }).select('+text');
  if (!document) throw new AppError(404, 'Document not found', 'NOT_FOUND');

  const excerpts = await findRelevantChunks(
    { id: document.id, owner: req.userId!, name: document.name, text: document.text },
    question,
  );
  const answer = await generateAnswer(question, excerpts);

  // Keep only the excerpts the answer actually cites.
  const sources = excerpts
    .map((text, i) => ({ number: i + 1, text }))
    .filter((source) => new RegExp(`\\[[\\d,\\s]*\\b${source.number}\\b[\\d,\\s]*\\]`).test(answer));

  const conversation = await Conversation.create({
    user: req.userId,
    document: document.id,
    documentName: document.name,
    question,
    answer,
    sources,
  });
  res.status(201).json({ conversation });
});

askRouter.get('/history', requireAuth, async (req, res) => {
  const { documentId, search, days, page, limit } = historySchema.parse(req.query);
  const pattern = search && { $regex: escapeRegex(search), $options: 'i' };
  const filter = {
    user: req.userId,
    ...(documentId && { document: documentId }),
    ...(pattern && { $or: [{ question: pattern }, { answer: pattern }, { documentName: pattern }] }),
    ...(days && { createdAt: { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) } }),
  };
  const [conversations, total] = await Promise.all([
    Conversation.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Conversation.countDocuments(filter),
  ]);
  res.json({ conversations, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
});
