import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

const serverRootDir = path.resolve(__dirname, '..');
const envPath = path.join(serverRootDir, '.env');
const envExamplePath = path.join(serverRootDir, '.env.example');

if (process.env.NODE_ENV !== 'production' && !fs.existsSync(envPath) && fs.existsSync(envExamplePath)) {
  fs.copyFileSync(envExamplePath, envPath);
  console.log('ℹ️ Đã tự động tạo server/.env từ server/.env.example. Hãy điền thông tin SQL Server và AI_API_KEY.');
}

dotenv.config({ path: envPath });

// Database initialization
import { closeDatabase, db, initializeDatabase } from './config/database';

import authRoutes from './routes/authRoutes';
import profileRoutes from './routes/profileRoutes';
import companyRoutes from './routes/companyRoutes';
import categoryRoutes from './routes/categoryRoutes';
import jobRoutes from './routes/jobRoutes';
import applicationRoutes from './routes/applicationRoutes';
import adminRoutes from './routes/adminRoutes';
import aiRoutes from './routes/aiRoutes';
import paymentRoutes from './routes/paymentRoutes';
import savedJobRoutes from './routes/savedJobRoutes';
import notificationRoutes from './routes/notificationRoutes';
import candidateRoutes from './routes/candidateRoutes';
import { errorHandler } from './middlewares/errorHandler';

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
const defaultOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost',
];
const envOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);
const allowedOrigins = [...new Set([...defaultOrigins, ...envOrigins])];

app.use(cors({
  origin: (origin, callback) => {
    if (
      !origin ||
      envOrigins.includes('*') ||
      allowedOrigins.includes(origin) ||
      (process.env.NODE_ENV === 'production' && envOrigins.length === 0)
    ) {
      callback(null, true);
      return;
    }
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static uploads
const uploadDir = path.resolve(__dirname, '..', process.env.UPLOAD_DIR || 'uploads');
app.use('/uploads', express.static(uploadDir));

// Health check
app.get('/api/health', async (_req, res) => {
  const connected = await db.ping();
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'degraded',
    database: 'Microsoft SQL Server',
    connected,
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/saved-jobs', savedJobRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/candidate', candidateRoutes);

// Error Handler
app.use(errorHandler);

let httpServer: ReturnType<typeof app.listen> | null = null;

// Start server after DB initialization
initializeDatabase().then(() => {
  httpServer = app.listen(PORT, () => {
    console.log(`🚀 Job Portal Server running on http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize SQL Server database:', err);
  process.exit(1);
});

async function shutdown(signal: string) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  if (httpServer) {
    await new Promise<void>((resolve) => httpServer!.close(() => resolve()));
  }
  await closeDatabase();
  process.exit(0);
}

process.on('SIGTERM', () => { void shutdown('SIGTERM'); });
process.on('SIGINT', () => { void shutdown('SIGINT'); });

export default app;
