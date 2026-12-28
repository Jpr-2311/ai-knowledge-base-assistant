import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      MONGODB_URI: 'mongodb://unused-in-tests',
      GEMINI_API_KEY: 'test-key',
      JWT_SECRET: 'test-only-secret-that-is-long-enough-123456',
    },
  },
});
