import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
}

export function errorHandler(err: AppError, _req: Request, res: Response, _next: NextFunction): void {
  console.error('Error:', err.message);

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ message: 'JSON không hợp lệ.' });
    return;
  }

  // Multer errors
  if (err.message && err.message.includes('File too large')) {
    res.status(400).json({ message: 'File quá lớn.' });
    return;
  }

  if (err.message && (err.message.includes('Chỉ chấp nhận') || err.message.includes('Unexpected field'))) {
    res.status(400).json({ message: err.message });
    return;
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Lỗi máy chủ nội bộ.';

  res.status(statusCode).json({ message });
}
