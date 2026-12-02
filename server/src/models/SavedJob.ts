import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database';

export interface ISavedJobWithDetails {
  id: string;
  user_id: string;
  job_id: string;
  created_at: string;
  title: string;
  location: string;
  job_type: string;
  level: string;
  salary_min: number;
  salary_max: number;
  status: string;
  deadline: string | null;
  views_count: number;
  company_id: string;
  company_name: string;
  company_logo: string;
  company_is_premium: number;
  category_name: string;
}

export const SavedJobModel = {
  async findByUser(
    userId: string,
    page: number = 1,
    limit: number = 12
  ): Promise<{ savedJobs: ISavedJobWithDetails[]; total: number }> {
    const offset = (page - 1) * limit;
    const countRow = await db.get<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM dbo.saved_jobs WHERE user_id = ?',
      [userId]
    );

    const savedJobs = await db.all<ISavedJobWithDetails>(
      `SELECT
         sj.id, sj.user_id, sj.job_id, sj.created_at,
         j.title, j.location, j.job_type, j.level, j.salary_min, j.salary_max,
         j.status, j.deadline, ISNULL(j.views_count, 0) AS views_count,
         c.id AS company_id, c.company_name, c.logo AS company_logo, c.is_premium AS company_is_premium,
         ISNULL(cat.name, N'Khác') AS category_name
       FROM dbo.saved_jobs sj
       INNER JOIN dbo.jobs j ON sj.job_id = j.id
       INNER JOIN dbo.companies c ON j.company_id = c.id
       LEFT JOIN dbo.categories cat ON j.category_id = cat.id
       WHERE sj.user_id = ?
       ORDER BY sj.created_at DESC
       OFFSET ? ROWS FETCH NEXT ? ROWS ONLY`,
      [userId, offset, limit]
    );

    return { savedJobs, total: Number(countRow?.cnt || 0) };
  },

  async getSavedJobIds(userId: string): Promise<string[]> {
    const rows = await db.all<{ job_id: string }>(
      'SELECT job_id FROM dbo.saved_jobs WHERE user_id = ?',
      [userId]
    );
    return rows.map((r) => r.job_id);
  },

  async countByUser(userId: string): Promise<number> {
    const row = await db.get<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM dbo.saved_jobs WHERE user_id = ?',
      [userId]
    );
    return Number(row?.cnt || 0);
  },

  async save(userId: string, jobId: string): Promise<{ saved: boolean }> {
    const existing = await db.get<{ id: string }>(
      'SELECT id FROM dbo.saved_jobs WHERE user_id = ? AND job_id = ?',
      [userId, jobId]
    );
    if (existing) {
      return { saved: true };
    }
    await db.run(
      'INSERT INTO dbo.saved_jobs (id, user_id, job_id, is_simulated) VALUES (?, ?, ?, 0)',
      [uuidv4(), userId, jobId]
    );
    return { saved: true };
  },

  async unsave(userId: string, jobId: string): Promise<boolean> {
    const res = await db.run(
      'DELETE FROM dbo.saved_jobs WHERE user_id = ? AND job_id = ?',
      [userId, jobId]
    );
    return res.changes > 0;
  },
};
