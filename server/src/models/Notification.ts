import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database';

export interface INotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: number | boolean;
  created_at: string;
}

export const NotificationModel = {
  async findByUser(
    userId: string,
    page: number = 1,
    limit: number = 15,
    unreadOnly: boolean = false
  ): Promise<{ notifications: INotification[]; unreadCount: number; total: number }> {
    const offset = (page - 1) * limit;
    const whereClause = unreadOnly ? 'user_id = ? AND is_read = 0' : 'user_id = ?';

    const [totalRow, unreadRow] = await Promise.all([
      db.get<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM dbo.notifications WHERE ${whereClause}`, [userId]),
      db.get<{ cnt: number }>('SELECT COUNT(*) AS cnt FROM dbo.notifications WHERE user_id = ? AND is_read = 0', [userId]),
    ]);

    const notifications = await db.all<INotification>(
      `SELECT id, user_id, type, title, message, link, is_read, created_at
       FROM dbo.notifications
       WHERE ${whereClause}
       ORDER BY created_at DESC
       OFFSET ? ROWS FETCH NEXT ? ROWS ONLY`,
      [userId, offset, limit]
    );

    return {
      notifications,
      unreadCount: Number(unreadRow?.cnt || 0),
      total: Number(totalRow?.cnt || 0),
    };
  },

  async create(data: {
    user_id: string;
    type?: string;
    title: string;
    message: string;
    link?: string | null;
  }): Promise<void> {
    await db.run(
      `INSERT INTO dbo.notifications (id, user_id, type, title, message, link, is_read, is_simulated)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0)`,
      [
        uuidv4(),
        data.user_id,
        data.type || 'system',
        data.title.slice(0, 250),
        data.message.slice(0, 990),
        data.link || null,
      ]
    );
  },

  async markRead(id: string, userId: string): Promise<boolean> {
    const res = await db.run(
      'UPDATE dbo.notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    return res.changes > 0;
  },

  async markAllRead(userId: string): Promise<number> {
    const res = await db.run(
      'UPDATE dbo.notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
      [userId]
    );
    return res.changes;
  },
};
