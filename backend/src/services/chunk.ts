/**
 * Splits text into overlapping pieces. The overlap means a sentence that falls
 * on a boundary is still complete in at least one piece.
 */
export function chunkText(text: string, size = 1200, overlap = 200): string[] {
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + size, text.length);
    if (end < text.length) {
      // Prefer to cut at a paragraph, line, sentence or word, in that order.
      const window = text.slice(start, end);
      for (const separator of ['\n\n', '\n', '. ', ' ']) {
        const cut = window.lastIndexOf(separator);
        if (cut > size / 2) {
          end = start + cut + separator.length;
          break;
        }
      }
    }
    const piece = text.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end === text.length) break;
    start = end - overlap;
  }
  return chunks;
}
