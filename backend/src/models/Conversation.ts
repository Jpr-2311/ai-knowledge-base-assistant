import { model, Schema } from 'mongoose';

const conversationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    document: { type: Schema.Types.ObjectId, ref: 'Document', required: true },
    // Copied here so history still reads well after the document is deleted.
    documentName: { type: String, required: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
    sources: [{ _id: false, number: Number, text: String }],
  },
  { timestamps: true },
);

conversationSchema.index({ user: 1, createdAt: -1 });

export const Conversation = model('Conversation', conversationSchema);
