import { Chunk } from '../models/Chunk.js';
import { chunkText } from './chunk.js';
import { embedChunks, embedQuestion } from './gemini.js';

const TOP_K = 5;

export function cosineSimilarity(a: number[], b: number[]) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA * normB) || 1);
}

/**
 * Indexing happens on the first question, not during upload, so uploads still
 * work when the AI service is down.
 */
async function ensureIndexed(doc: { id: string; owner: string; name: string; text: string }) {
  if (await Chunk.exists({ document: doc.id })) return;

  const pieces = chunkText(doc.text);
  const embeddings = await embedChunks(doc.name, pieces);
  try {
    await Chunk.insertMany(
      pieces.map((text, index) => ({ document: doc.id, owner: doc.owner, index, text, embedding: embeddings[index] })),
    );
  } catch (error) {
    // 11000: another request indexed the same document first, which is fine.
    if ((error as { code?: number }).code !== 11000) throw error;
  }
}

/** Returns the parts of the document closest in meaning to the question. */
export async function findRelevantChunks(
  doc: { id: string; owner: string; name: string; text: string },
  question: string,
): Promise<string[]> {
  await ensureIndexed(doc);
  const [queryVector, chunks] = await Promise.all([
    embedQuestion(question),
    Chunk.find({ document: doc.id, owner: doc.owner }).lean(),
  ]);

  return chunks
    .map((chunk) => ({ text: chunk.text, score: cosineSimilarity(queryVector, chunk.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP_K)
    .map((chunk) => chunk.text);
}
