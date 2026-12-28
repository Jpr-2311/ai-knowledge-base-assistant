import { model, Schema } from 'mongoose';

export const FILE_TYPES = ['pdf', 'txt', 'md'] as const;
export type FileType = (typeof FILE_TYPES)[number];

const documentSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    type: { type: String, enum: FILE_TYPES, required: true },
    size: { type: Number, required: true }, // bytes
    pageCount: Number, // PDFs only
    charCount: { type: Number, required: true },
    // The extracted text can be large, so it is only loaded when asked for.
    text: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

// Every list query filters by owner and sorts by newest first.
documentSchema.index({ owner: 1, createdAt: -1 });

// "DocumentModel" avoids a clash with the browser's built-in Document type.
export const DocumentModel = model('Document', documentSchema);
