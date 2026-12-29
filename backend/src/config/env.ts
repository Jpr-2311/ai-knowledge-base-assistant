import 'dotenv/config';
import { z } from 'zod';

// Validate settings once at startup, so a missing value fails immediately
// with a clear message instead of failing later during a request.
const schema = z.object({
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  // The browser sends the origin without a trailing slash, so remove one if pasted in.
  CLIENT_URL: z
    .string()
    .default('http://localhost:5173')
    .transform((url) => url.replace(/\/+$/, '')),
  // Number of reverse proxies in front of the API (1 on Render).
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  GEMINI_API_KEY: z.string('GEMINI_API_KEY is required').min(1, 'GEMINI_API_KEY is required'),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  EMBEDDING_MODEL: z.string().default('gemini-embedding-2'),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  console.error('Invalid environment variables:');
  for (const issue of result.error.issues) console.error(`- ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

export const env = result.data;
