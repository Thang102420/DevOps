import { db } from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export interface IApplication {
  id: string;
  job_id: string;
  candidate_id: string;
  cv_file: string;
  cover_letter: string;
  status: 'received' | 'reviewing' | 'interview' | 'accepted' | 'rejected';
  applied_at: string;
}

export const ApplicationModel = {
  async findById(id: string): Promise<IApplication | undefined> {
    return db.get<IApplication>('SELECT * FROM applications WHERE id = ?', [id]);
  },

  async findByIdWithDetails(id: string): Promise<any | undefined> {
    return db.get(
      `
      SELECT a.*, j.title as job_title, j.company_id,
             p.full_name as candidate_name, p.avatar as candidate_avatar,
             p.phone as candidate_phone, p.skills as candidate_skills,
             p.bio as candidate_bio, p.experience as candidate_experience,
             p.location as candidate_location,
             u.email as candidate_email
      FROM applications a
      LEFT JOIN jobs j ON a.job_id = j.id
      LEFT JOIN users u ON a.candidate_id = u.id
      LEFT JOIN profiles p ON a.candidate_id = p.user_id
      WHERE a.id = ?
      `,
      [id]
    );
  },

  async create(data: { job_id: string; candidate_id: string; cv_file?: string; cover_letter?: string }): Promise<IApplication> {
    const id = uuidv4();
    await db.run(
      'INSERT INTO applications (id, job_id, candidate_id, cv_file, cover_letter) VALUES (?, ?, ?, ?, ?)',
      [id, data.job_id, data.candidate_id, data.cv_file || '', data.cover_letter || '']
    );
    return (await this.findById(id))!;
  },

  async findByJobAndCandidate(jobId: string, candidateId: string): Promise<IApplication | undefined> {
    return db.get<IApplication>('SELECT * FROM applications WHERE job_id = ? AND candidate_id = ?', [jobId, candidateId]);
  },

  async findByCandidate(candidateId: string, page: number = 1, limit: number = 20): Promise<{ applications: any[]; total: number }> {
    const offset = (page - 1) * limit;

    const countRow = await db.get<{ total: number }>(
      'SELECT COUNT(*) as total FROM applications WHERE candidate_id = ?',
      [candidateId]
    );
    const total = countRow?.total || 0;

    const applications = await db.all(
      `
      SELECT a.*, j.title as job_title, j.location as job_location,
             j.job_type, j.salary_min, j.salary_max, j.status as job_status,
             c.id as company_id, c.company_name, c.logo as company_logo
      FROM applications a
      LEFT JOIN jobs j ON a.job_id = j.id
      LEFT JOIN companies c ON j.company_id = c.id
      WHERE a.candidate_id = ?
      ORDER BY a.applied_at DESC
      OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
      `,
      [candidateId, offset, limit]
    );

    return { applications, total };
  },

  async findByJob(jobId: string, page: number = 1, limit: number = 20): Promise<{ applications: any[]; total: number }> {
    const offset = (page - 1) * limit;

    const countRow = await db.get<{ total: number }>(
      'SELECT COUNT(*) as total FROM applications WHERE job_id = ?',
      [jobId]
    );
    const total = countRow?.total || 0;

    const applications = await db.all(
      `
      SELECT a.*, p.full_name as candidate_name, p.avatar as candidate_avatar,
             p.phone as candidate_phone, p.skills as candidate_skills,
             p.bio as candidate_bio, p.experience as candidate_experience,
             p.location as candidate_location,
             u.email as candidate_email
      FROM applications a
      LEFT JOIN users u ON a.candidate_id = u.id
      LEFT JOIN profiles p ON a.candidate_id = p.user_id
      WHERE a.job_id = ?
      ORDER BY a.applied_at DESC
      OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
      `,
      [jobId, offset, limit]
    );

    return { applications, total };
  },

  async findByCompany(
    companyId: string,
    page: number = 1,
    limit: number = 15,
    status?: string,
    search?: string,
    jobId?: string
  ): Promise<{ applications: any[]; total: number; statusCounts: Record<string, number> }> {
    const offset = (page - 1) * limit;
    let whereClause = 'WHERE j.company_id = ?';
    const params: any[] = [companyId];
    if (jobId && jobId !== 'all') {
      whereClause += ' AND a.job_id = ?';
      params.push(jobId);
    }
    if (status) {
      whereClause += ' AND a.status = ?';
      params.push(status);
    }
    if (search) {
      whereClause += ' AND (p.full_name LIKE ? OR u.email LIKE ? OR p.skills LIKE ? OR j.title LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const baseFilterParams = jobId && jobId !== 'all' ? [companyId, jobId] : [companyId];
    const baseJobCond = jobId && jobId !== 'all' ? ' AND a.job_id = ?' : '';

    const [countRow, statusRows, applications] = await Promise.all([
      db.get<{ total: number }>(
        `SELECT COUNT(*) as total
         FROM applications a
         JOIN jobs j ON a.job_id = j.id
         LEFT JOIN users u ON a.candidate_id = u.id
         LEFT JOIN profiles p ON a.candidate_id = p.user_id
         ${whereClause}`,
        params
      ),
      db.all<{ status: string; count: number }>(
        `SELECT a.status, COUNT(*) AS count
         FROM applications a
         JOIN jobs j ON a.job_id = j.id
         WHERE j.company_id = ?${baseJobCond}
         GROUP BY a.status`,
        baseFilterParams
      ),
      db.all(
        `
        SELECT a.*, j.title as job_title, j.company_id,
               p.full_name as candidate_name, p.avatar as candidate_avatar,
               p.phone as candidate_phone, p.skills as candidate_skills,
               p.bio as candidate_bio, p.experience as candidate_experience,
               p.location as candidate_location,
               u.email as candidate_email
        FROM applications a
        JOIN jobs j ON a.job_id = j.id
        LEFT JOIN users u ON a.candidate_id = u.id
        LEFT JOIN profiles p ON a.candidate_id = p.user_id
        ${whereClause}
        ORDER BY a.applied_at DESC
        OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        `,
        [...params, offset, limit]
      ),
    ]);

    const statusCounts: Record<string, number> = { all: 0, received: 0, reviewing: 0, interview: 0, accepted: 0, rejected: 0 };
    for (const r of statusRows) {
      statusCounts[r.status] = Number(r.count || 0);
      statusCounts.all += Number(r.count || 0);
    }

    return { applications, total: countRow?.total || 0, statusCounts };
  },

  async findAllForAdmin(
    page: number = 1,
    limit: number = 15,
    status?: string,
    search?: string,
    jobId?: string
  ): Promise<{ applications: any[]; total: number; statusCounts: Record<string, number> }> {
    const offset = (page - 1) * limit;
    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    if (jobId && jobId !== 'all') {
      whereClause += ' AND a.job_id = ?';
      params.push(jobId);
    }
    if (status) {
      whereClause += ' AND a.status = ?';
      params.push(status);
    }
    if (search) {
      whereClause += ' AND (p.full_name LIKE ? OR u.email LIKE ? OR p.skills LIKE ? OR j.title LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const baseJobCond = jobId && jobId !== 'all' ? ' WHERE a.job_id = ?' : '';
    const baseFilterParams = jobId && jobId !== 'all' ? [jobId] : [];

    const [countRow, statusRows, applications] = await Promise.all([
      db.get<{ total: number }>(
        `SELECT COUNT(*) as total
         FROM applications a
         LEFT JOIN jobs j ON a.job_id = j.id
         LEFT JOIN users u ON a.candidate_id = u.id
         LEFT JOIN profiles p ON a.candidate_id = p.user_id
         ${whereClause}`,
        params
      ),
      db.all<{ status: string; count: number }>(
        `SELECT a.status, COUNT(*) AS count FROM applications a${baseJobCond} GROUP BY a.status`,
        baseFilterParams
      ),
      db.all(
        `
        SELECT a.*, j.title as job_title, j.company_id, c.company_name,
               p.full_name as candidate_name, p.avatar as candidate_avatar,
               p.phone as candidate_phone, p.skills as candidate_skills,
               p.bio as candidate_bio, p.experience as candidate_experience,
               p.location as candidate_location,
               u.email as candidate_email
        FROM applications a
        LEFT JOIN jobs j ON a.job_id = j.id
        LEFT JOIN companies c ON j.company_id = c.id
        LEFT JOIN users u ON a.candidate_id = u.id
        LEFT JOIN profiles p ON a.candidate_id = p.user_id
        ${whereClause}
        ORDER BY a.applied_at DESC
        OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        `,
        [...params, offset, limit]
      ),
    ]);

    const statusCounts: Record<string, number> = { all: 0, received: 0, reviewing: 0, interview: 0, accepted: 0, rejected: 0 };
    for (const r of statusRows) {
      statusCounts[r.status] = Number(r.count || 0);
      statusCounts.all += Number(r.count || 0);
    }

    return { applications, total: countRow?.total || 0, statusCounts };
  },

  async updateStatus(id: string, status: string): Promise<boolean> {
    const result = await db.run('UPDATE applications SET status = ? WHERE id = ?', [status, id]);
    return result.changes > 0;
  },

  async count(): Promise<number> {
    const row = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM applications');
    return row?.count || 0;
  },

  async getMonthlyStats(months: number = 6): Promise<any[]> {
    return db.all(
      `
      SELECT CONVERT(VARCHAR(7), applied_at, 120) as month, COUNT(*) as count
      FROM applications
      WHERE applied_at >= DATEADD(MONTH, -?, SYSUTCDATETIME())
      GROUP BY CONVERT(VARCHAR(7), applied_at, 120)
      ORDER BY month ASC
      `,
      [months]
    );
  },

  async getStatusCounts(): Promise<{ status: string; count: number }[]> {
    return db.all<{ status: string; count: number }>(
      'SELECT status, COUNT(*) as count FROM applications GROUP BY status'
    );
  },
};
