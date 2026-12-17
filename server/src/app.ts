import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import authRouter from './routes/auth.js';
import analyticsRouter from './routes/analytics.js';
import facilitiesRouter from './routes/facilities.js';

const app = express();

app.use(cors({
  origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', service: 'healthcare-accessibility-api' });
});

app.use('/api/auth', authRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/facilities', facilitiesRouter);

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  const message = error instanceof Error ? error.message : 'Unexpected server error';
  response.status(400).json({ error: message });
});

export default app;