import mongoose from 'mongoose';
import { app } from './app.js';
import { env } from './config/env.js';

try {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10_000 });
  console.log('Connected to MongoDB');
  app.listen(env.PORT, () => console.log(`API running on http://localhost:${env.PORT}`));
} catch (error) {
  console.error('Could not connect to MongoDB:', (error as Error).message);
  process.exit(1);
}
