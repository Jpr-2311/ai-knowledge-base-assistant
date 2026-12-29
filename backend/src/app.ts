import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { askRouter } from './routes/ask.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { documentRouter } from './routes/documents.js';

export const app = express();

// Behind a host's proxy, this makes rate limiting see each visitor's own IP.
app.set('trust proxy', env.TRUST_PROXY);
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL }));
app.use(express.json({ limit: '100kb' }));

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: Math.floor(process.uptime()) });
});
app.use(authRouter);
app.use(documentRouter);
app.use(askRouter);
app.use(dashboardRouter);

// These two must stay last.
app.use(notFound);
app.use(errorHandler);
