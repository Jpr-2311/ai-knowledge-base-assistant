import { extname } from 'node:path';
import { extractText, getDocumentProxy } from 'unpdf';
import type { FileType } from '../models/Document.js';
import { AppError } from '../utils/AppError.js';

// Keeps a single document well inside MongoDB's 16 MB limit.
const MAX_CHARS = 500_000;

const TYPES: Record<string, FileType> = { '.pdf': 'pdf', '.txt': 'txt', '.md': 'md', '.markdown': 'md' };

export function getFileType(filename: string): FileType {
  const type = TYPES[extname(filename).toLowerCase()];
  if (!type) throw new AppError(415, 'Only PDF, TXT and Markdown files are supported', 'UNSUPPORTED_TYPE');
  return type;
}

const invalid = (message: string) => new AppError(422, message, 'INVALID_FILE');

async function readPdf(buffer: Buffer) {
  // The extension can lie, so check the file's first bytes too.
  if (buffer.subarray(0, 5).toString() !== '%PDF-') throw invalid('This file is not a valid PDF');
  try {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text, totalPages } = await extractText(pdf, { mergePages: true });
    return { text, pageCount: totalPages };
  } catch {
    throw invalid('This PDF could not be read. It may be damaged or password protected');
  }
}

function readPlainText(buffer: Buffer) {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    if (text.includes('\0')) throw new Error('binary');
    return { text, pageCount: undefined };
  } catch {
    throw invalid('This file is not readable text. Save it as UTF-8 and try again');
  }
}

export async function readDocument(buffer: Buffer, type: FileType) {
  const result = type === 'pdf' ? await readPdf(buffer) : readPlainText(buffer);
  const text = result.text.trim();
  if (!text) throw invalid('No text found in this file. Scanned PDFs are not supported');
  if (text.length > MAX_CHARS) throw invalid('This document has too much text. Split it into smaller files');
  return { text, pageCount: result.pageCount };
}
