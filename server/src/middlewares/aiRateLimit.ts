import { Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import { AuthRequest } from '../middlewares/auth';

const WINDOW_MS = 60 * 1000;
const requestLog = new Map<string, number[]>();

/**
 * Per-user sliding-window rate limiter to protect AI endpoints from spam and runaway API costs.
 */
export function aiRateLimit(req: AuthRequest, res: Response, next: NextFunction): void {
  const maxPerMinute = Math.max(1, parseInt(process.env.AI_RATE_LIMIT_PER_MIN || '15', 10) || 15);
  const key = req.user?.id || req.ip || 'anonymous';
  const now = Date.now();

  const timestamps = (requestLog.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  if (timestamps.length >= maxPerMinute) {
    const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - timestamps[0])) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      message: `Bạn đang gửi yêu cầu AI quá nhanh. Vui lòng thử lại sau ${retryAfterSec} giây.`,
    });
    return;
  }

  timestamps.push(now);
  requestLog.set(key, timestamps);
  next();
}

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png']);
const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
]);

/**
 * Memory-only Multer upload for AI CV analysis so the user's stored profile CV is never overwritten.
 */
export const uploadAICVMemory = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB hard cap
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_EXTENSIONS.has(ext) && ALLOWED_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Định dạng file không hợp lệ. Chỉ chấp nhận PDF, DOC, DOCX, JPG, PNG tối đa 10MB.'));
    }
  },
});
