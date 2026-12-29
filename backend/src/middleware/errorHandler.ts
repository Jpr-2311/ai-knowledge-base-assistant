import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

export const notFound: RequestHandler = (req) => {
  throw new AppError(404, `Route ${req.method} ${req.path} not found`, 'NOT_FOUND');
};

/** Every error ends up here, so all error responses have the same shape. */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const send = (status: number, code: string, message: string) =>
    res.status(status).json({ error: { code, message } });

  if (error instanceof AppError) return void send(error.status, error.code, error.message);
  if (error instanceof ZodError) return void send(400, 'VALIDATION_ERROR', error.issues[0].message);
  if (error?.type === 'entity.parse.failed') return void send(400, 'BAD_JSON', 'Request body is not valid JSON');
  if (error?.type === 'entity.too.large') return void send(413, 'PAYLOAD_TOO_LARGE', 'The request is too large');
  // Other body parser problems (such as an unknown charset) are the caller's mistake, not a server fault.
  if (error?.type && error.status >= 400 && error.status < 500) {
    return void send(error.status, 'BAD_REQUEST', 'The request could not be read');
  }
  if (error instanceof multer.MulterError) {
    return void (error.code === 'LIMIT_FILE_SIZE'
      ? send(413, 'FILE_TOO_LARGE', 'The file is too large. The limit is 5 MB')
      : send(400, 'UPLOAD_ERROR', 'Upload one file at a time'));
  }
  // MongoDB duplicate key: two people registering the same email at once.
  if (error?.code === 11000) return void send(409, 'EMAIL_TAKEN', 'An account with this email already exists');

  console.error(error);
  if (error instanceof mongoose.Error || error?.name?.startsWith('Mongo')) {
    return void send(503, 'DATABASE_ERROR', 'The database is unavailable. Please try again');
  }
  send(500, 'SERVER_ERROR', 'Something went wrong. Please try again');
};
