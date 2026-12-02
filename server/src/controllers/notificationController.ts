import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { NotificationModel } from '../models/Notification';

export const notificationController = {
  async list(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 15));
      const unreadOnly = req.query.unreadOnly === 'true';

      const { notifications, unreadCount, total } = await NotificationModel.findByUser(
        userId,
        page,
        limit,
        unreadOnly
      );

      res.json({
        data: notifications,
        unreadCount,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    } catch (error) {
      console.error('List notifications error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async markRead(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      await NotificationModel.markRead(id, req.user!.id);
      res.json({ message: 'Đã đánh dấu đã đọc.' });
    } catch (error) {
      console.error('Mark notification read error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async markAllRead(req: AuthRequest, res: Response): Promise<void> {
    try {
      const updated = await NotificationModel.markAllRead(req.user!.id);
      res.json({ message: 'Đã đánh dấu toàn bộ thông báo là đã đọc.', updated });
    } catch (error) {
      console.error('Mark all notifications read error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },
};
