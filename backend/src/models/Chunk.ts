import { model, Schema } from 'mongoose';

/** A small piece of a document, with the vector that describes its meaning. */
const chunkSchema = new Schema({
  document: { type: Schema.Types.ObjectId, ref: 'Document', required: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  index: { type: Number, required: true },
  text: { type: String, required: true },
  embedding: { type: [Number], required: true },
});

// Unique, so two questions asked at the same moment cannot store a chunk twice.
chunkSchema.index({ document: 1, index: 1 }, { unique: true });

export const Chunk = model('Chunk', chunkSchema);
