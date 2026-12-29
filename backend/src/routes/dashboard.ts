import { Router } from 'express';
import { Types } from 'mongoose';
import { requireAuth } from '../middleware/auth.js';
import { Conversation } from '../models/Conversation.js';
import { DocumentModel } from '../models/Document.js';

export const dashboardRouter = Router();

dashboardRouter.get('/dashboard', requireAuth, async (req, res) => {
  const userId = req.userId!;
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // The queries do not depend on each other, so they run in parallel.
  const [totalDocuments, totalQuestions, questionsThisWeek, recentUploads, recentQuestions, byType] =
    await Promise.all([
      DocumentModel.countDocuments({ owner: userId }),
      Conversation.countDocuments({ user: userId }),
      Conversation.countDocuments({ user: userId, createdAt: { $gte: weekAgo } }),
      DocumentModel.find({ owner: userId }).sort({ createdAt: -1 }).limit(5).select('name type createdAt'),
      Conversation.find({ user: userId }).sort({ createdAt: -1 }).limit(5).select('question documentName createdAt'),
      // aggregate() does not convert strings to ObjectId the way find() does.
      DocumentModel.aggregate<{ _id: string; count: number; bytes: number }>([
        { $match: { owner: new Types.ObjectId(userId) } },
        { $group: { _id: '$type', count: { $sum: 1 }, bytes: { $sum: '$size' } } },
        { $sort: { count: -1 } },
      ]),
    ]);

  res.json({
    totalDocuments,
    totalQuestions,
    questionsThisWeek,
    totalBytes: byType.reduce((sum, group) => sum + group.bytes, 0),
    documentsByType: byType.map(({ _id, count }) => ({ type: _id, count })),
    recentUploads,
    recentQuestions,
  });
});
