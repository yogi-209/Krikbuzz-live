import express from 'express';
import path from 'node:path';
import authRoutes from './routes/auth.js';
import matchesRoutes, { setFanoutHandler } from './routes/matches.js';

const app = express();
app.use(express.json());

app.use('/api', (req, res, next) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
  });
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api', matchesRoutes);


app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

const clientDist = path.join(import.meta.dirname, '../../client/dist');
app.use(express.static(clientDist));
app.use((req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Email already registered' });
  }
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: status < 500 ? err.message : 'Something went wrong',
  });
});

export default app;