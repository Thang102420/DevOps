import { db } from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export interface IJob {
  id: string;
  company_id: string;
  category_id: string | null;
  title: string;
  description: string;
  requirements: string;
  salary_min: number;
  salary_max: number;
  location: string;
  job_type: 'full-time' | 'part-time' | 'remote' | 'contract' | 'internship';
  level: 'intern' | 'junior' | 'middle' | 'senior' | 'lead' | 'manager';
  status: 'pending' | 'approved' | 'rejected' | 'hidden' | 'expired';
  deadline: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobFilters {
  keyword?: string;
  location?: string;
  category?: string;
  job_type?: string;
  level?: string;
  salary_min?: number;
  salary_max?: number;
  sort?: string;
  page: number;
  limit: number;
  status?: string;
  company_id?: string;
}

export const JobModel = {
  async findById(id: string): Promise<any | undefined> {
    return db.get(
      `
      SELECT j.*, c.company_name, c.logo as company_logo, c.location as company_location,
             c.description as company_description, c.size as company_size,
             c.website as company_website, c.industry as company_industry,
             c.is_premium as company_is_premium, c.premium_plan as company_premium_plan,
             cat.name as category_name, cat.slug as category_slug
      FROM jobs j
      LEFT JOIN companies c ON j.company_id = c.id
      LEFT JOIN categories cat ON j.category_id = cat.id
      WHERE j.id = ?
      `,
      [id]
    );
  },

  async findRawById(id: string): Promise<IJob | undefined> {
    return db.get<IJob>('SELECT * FROM jobs WHERE id = ?', [id]);
  },

  async create(data: Partial<IJob>): Promise<IJob> {
    const id = uuidv4();
    await db.run(
      `
      INSERT INTO jobs (id, company_id, category_id, title, description, requirements,
        salary_min, salary_max, location, job_type, level, status, deadline)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        id,
        data.company_id,
        data.category_id || null,
        data.title,
        data.description,
        data.requirements || '',
        data.salary_min || 0,
        data.salary_max || 0,
        data.location || '',
        data.job_type || 'full-time',
        data.level || 'junior',
        data.status || 'pending',
        data.deadline || null,
      ]
    );
    return (await this.findRawById(id))!;
  },

  async update(id: string, data: Partial<IJob>): Promise<IJob | undefined> {
    const fields: string[] = [];
    const values: any[] = [];

    if (data.category_id !== undefined) { fields.push('category_id = ?'); values.push(data.category_id); }
    if (data.title !== undefined) { fields.push('title = ?'); values.push(data.title); }
    if (data.description !== undefined) { fields.push('description = ?'); values.push(data.description); }
    if (data.requirements !== undefined) { fields.push('requirements = ?'); values.push(data.requirements); }
    if (data.salary_min !== undefined) { fields.push('salary_min = ?'); values.push(data.salary_min); }
    if (data.salary_max !== undefined) { fields.push('salary_max = ?'); values.push(data.salary_max); }
    if (data.location !== undefined) { fields.push('location = ?'); values.push(data.location); }
    if (data.job_type !== undefined) { fields.push('job_type = ?'); values.push(data.job_type); }
    if (data.level !== undefined) { fields.push('level = ?'); values.push(data.level); }
    if (data.status !== undefined) { fields.push('status = ?'); values.push(data.status); }
    if (data.deadline !== undefined) { fields.push('deadline = ?'); values.push(data.deadline); }

    fields.push('updated_at = SYSUTCDATETIME()');

    if (fields.length === 1) return this.findRawById(id);

    values.push(id);
    await db.run(`UPDATE jobs SET ${fields.join(', ')} WHERE id = ?`, values);
    return this.findRawById(id);
  },

  async updateStatus(id: string, status: string): Promise<boolean> {
    const result = await db.run('UPDATE jobs SET status = ?, updated_at = SYSUTCDATETIME() WHERE id = ?', [status, id]);
    return result.changes > 0;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db.run('DELETE FROM jobs WHERE id = ?', [id]);
    return result.changes > 0;
  },

  async findAll(filters: JobFilters): Promise<{ jobs: any[]; total: number }> {
    const { keyword, location, category, job_type, level, salary_min, salary_max, sort, page, limit, status, company_id } = filters;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (status) {
      whereClause += ' AND j.status = ?';
      queryParams.push(status);
      if (status === 'approved') {
        whereClause += " AND (j.deadline IS NULL OR j.deadline = '' OR j.deadline >= CONVERT(VARCHAR(10), GETDATE(), 120))";
      }
    } else {
      whereClause += " AND j.status = 'approved' AND (j.deadline IS NULL OR j.deadline = '' OR j.deadline >= CONVERT(VARCHAR(10), GETDATE(), 120))";
    }

    if (company_id) {
      whereClause += ' AND j.company_id = ?';
      queryParams.push(company_id);
    }

    if (keyword) {
      whereClause += ' AND (j.title LIKE ? OR j.description LIKE ? OR c.company_name LIKE ?)';
      queryParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    if (location) {
      whereClause += ' AND j.location LIKE ?';
      queryParams.push(`%${location}%`);
    }

    if (category) {
      whereClause += ' AND (j.category_id = ? OR cat.slug = ?)';
      queryParams.push(category, category);
    }

    if (job_type) {
      whereClause += ' AND j.job_type = ?';
      queryParams.push(job_type);
    }

    if (level) {
      whereClause += ' AND j.level = ?';
      queryParams.push(level);
    }

    if (salary_min) {
      whereClause += ' AND j.salary_max >= ?';
      queryParams.push(salary_min);
    }

    if (salary_max) {
      whereClause += ' AND j.salary_min <= ?';
      queryParams.push(salary_max);
    }

    const countQuery = `
      SELECT COUNT(*) as total FROM jobs j
      LEFT JOIN companies c ON j.company_id = c.id
      LEFT JOIN categories cat ON j.category_id = cat.id
      ${whereClause}
    `;
    const countRow = await db.get<{ total: number }>(countQuery, queryParams);
    const total = countRow?.total || 0;

    let orderBy = 'ORDER BY c.is_premium DESC, j.created_at DESC';
    if (sort === 'salary_asc' || sort === 'salary_low') orderBy = 'ORDER BY c.is_premium DESC, j.salary_min ASC';
    else if (sort === 'salary_desc' || sort === 'salary_high') orderBy = 'ORDER BY c.is_premium DESC, j.salary_max DESC';
    else if (sort === 'oldest') orderBy = 'ORDER BY c.is_premium DESC, j.created_at ASC';

    const dataQuery = `
      SELECT j.*, c.company_name, c.logo as company_logo, c.location as company_location,
             c.is_premium as company_is_premium, c.premium_plan as company_premium_plan,
             cat.name as category_name, cat.slug as category_slug
      FROM jobs j
      LEFT JOIN companies c ON j.company_id = c.id
      LEFT JOIN categories cat ON j.category_id = cat.id
      ${whereClause}
      ${orderBy}
      OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
    `;
    const jobs = await db.all(dataQuery, [...queryParams, offset, limit]);

    return { jobs, total };
  },

  async findFeatured(limit: number = 8): Promise<any[]> {
    return db.all(
      `
      SELECT j.*, c.company_name, c.logo as company_logo, c.location as company_location,
             c.is_premium as company_is_premium, c.premium_plan as company_premium_plan,
             cat.name as category_name, cat.slug as category_slug
      FROM jobs j
      LEFT JOIN companies c ON j.company_id = c.id
      LEFT JOIN categories cat ON j.category_id = cat.id
      WHERE j.status = 'approved'
        AND (j.deadline IS NULL OR j.deadline = '' OR j.deadline >= CONVERT(VARCHAR(10), GETDATE(), 120))
      ORDER BY c.is_premium DESC, j.views_count DESC, j.created_at DESC
      OFFSET 0 ROWS FETCH NEXT ? ROWS ONLY
      `,
      [limit]
    );
  },

  async findByCompanyId(
    companyId: string,
    page: number = 1,
    limit: number = 20,
    search?: string,
    status?: string
  ): Promise<{ jobs: any[]; total: number; statusCounts: Record<string, number> }> {
    const offset = (page - 1) * limit;
    let whereClause = 'WHERE j.company_id = ?';
    const params: any[] = [companyId];

    if (search) {
      whereClause += ' AND (j.title LIKE ? OR j.location LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (status) {
      if (status === 'expired') {
        whereClause += " AND (j.status = 'expired' OR (j.status = 'approved' AND j.deadline IS NOT NULL AND j.deadline <> '' AND j.deadline < CONVERT(VARCHAR(10), GETDATE(), 120)))";
      } else {
        whereClause += ' AND j.status = ?';
        params.push(status);
      }
    }

    const [countRow, summaryRow, jobs] = await Promise.all([
      db.get<{ total: number }>(`SELECT COUNT(*) as total FROM jobs j ${whereClause}`, params),
      db.get<any>(
        `SELECT
           COUNT(*) AS allCount,
           SUM(CASE WHEN status = 'approved' AND (deadline IS NULL OR deadline = '' OR deadline >= CONVERT(VARCHAR(10), GETDATE(), 120)) THEN 1 ELSE 0 END) AS approved,
           SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
           SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) AS hidden,
           SUM(CASE WHEN status = 'expired' OR (status = 'approved' AND deadline IS NOT NULL AND deadline <> '' AND deadline < CONVERT(VARCHAR(10), GETDATE(), 120)) THEN 1 ELSE 0 END) AS expired
         FROM dbo.jobs WHERE company_id = ?`,
        [companyId]
      ),
      db.all(
        `
        SELECT j.*, cat.name as category_name, cat.slug as category_slug,
          (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as application_count
        FROM jobs j
        LEFT JOIN categories cat ON j.category_id = cat.id
        ${whereClause}
        ORDER BY j.created_at DESC
        OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        `,
        [...params, offset, limit]
      ),
    ]);

    return {
      jobs,
      total: countRow?.total || 0,
      statusCounts: {
        all: Number(summaryRow?.allCount || 0),
        approved: Number(summaryRow?.approved || 0),
        pending: Number(summaryRow?.pending || 0),
        hidden: Number(summaryRow?.hidden || 0),
        expired: Number(summaryRow?.expired || 0),
      },
    };
  },

  async findAllForAdmin(
    page: number = 1,
    limit: number = 20,
    search?: string,
    status?: string
  ): Promise<{ jobs: any[]; total: number; statusCounts: Record<string, number> }> {
    const offset = (page - 1) * limit;
    let whereClause = 'WHERE 1=1';
    const params: any[] = [];

    if (search) {
      whereClause += ' AND (j.title LIKE ? OR c.company_name LIKE ? OR j.location LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) {
      if (status === 'expired') {
        whereClause += " AND (j.status = 'expired' OR (j.status = 'approved' AND j.deadline IS NOT NULL AND j.deadline <> '' AND j.deadline < CONVERT(VARCHAR(10), GETDATE(), 120)))";
      } else {
        whereClause += ' AND j.status = ?';
        params.push(status);
      }
    }

    const [countRow, summaryRow, jobs] = await Promise.all([
      db.get<{ total: number }>(
        `SELECT COUNT(*) as total FROM jobs j LEFT JOIN companies c ON j.company_id = c.id ${whereClause}`,
        params
      ),
      db.get<any>(
        `SELECT
           COUNT(*) AS allCount,
           SUM(CASE WHEN status = 'approved' AND (deadline IS NULL OR deadline = '' OR deadline >= CONVERT(VARCHAR(10), GETDATE(), 120)) THEN 1 ELSE 0 END) AS approved,
           SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
           SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) AS hidden,
           SUM(CASE WHEN status = 'expired' OR (status = 'approved' AND deadline IS NOT NULL AND deadline <> '' AND deadline < CONVERT(VARCHAR(10), GETDATE(), 120)) THEN 1 ELSE 0 END) AS expired
         FROM dbo.jobs`
      ),
      db.all(
        `
        SELECT j.*, c.company_name, c.logo as company_logo,
               c.is_premium as company_is_premium, c.premium_plan as company_premium_plan,
               cat.name as category_name, cat.slug as category_slug,
          (SELECT COUNT(*) FROM applications WHERE job_id = j.id) as application_count
        FROM jobs j
        LEFT JOIN companies c ON j.company_id = c.id
        LEFT JOIN categories cat ON j.category_id = cat.id
        ${whereClause}
        ORDER BY j.created_at DESC
        OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        `,
        [...params, offset, limit]
      ),
    ]);

    return {
      jobs,
      total: countRow?.total || 0,
      statusCounts: {
        all: Number(summaryRow?.allCount || 0),
        approved: Number(summaryRow?.approved || 0),
        pending: Number(summaryRow?.pending || 0),
        hidden: Number(summaryRow?.hidden || 0),
        expired: Number(summaryRow?.expired || 0),
      },
    };
  },

  async findPending(page: number = 1, limit: number = 20, search?: string): Promise<{ jobs: any[]; total: number }> {
    const offset = (page - 1) * limit;

    let whereClause = "WHERE j.status = 'pending'";
    const queryParams: any[] = [];

    if (search) {
      whereClause += ' AND (j.title LIKE ? OR c.company_name LIKE ? OR j.location LIKE ?)';
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    const countRow = await db.get<{ total: number }>(
      `
      SELECT COUNT(*) as total
      FROM jobs j
      LEFT JOIN companies c ON j.company_id = c.id
      ${whereClause}
      `,
      queryParams
    );
    const total = countRow?.total || 0;

    const jobs = await db.all(
      `
      SELECT j.*, c.company_name, c.logo as company_logo,
             cat.name as category_name
      FROM jobs j
      LEFT JOIN companies c ON j.company_id = c.id
      LEFT JOIN categories cat ON j.category_id = cat.id
      ${whereClause}
      ORDER BY j.created_at DESC
      OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
      `,
      [...queryParams, offset, limit]
    );

    return { jobs, total };
  },

  async count(status?: string): Promise<number> {
    if (status) {
      const row = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM jobs WHERE status = ?', [status]);
      return row?.count || 0;
    }
    const row = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM jobs');
    return row?.count || 0;
  },

  async getMonthlyStats(months: number = 6): Promise<any[]> {
    return db.all(
      `
      SELECT CONVERT(VARCHAR(7), created_at, 120) as month, COUNT(*) as count
      FROM jobs
      WHERE created_at >= DATEADD(MONTH, -?, SYSUTCDATETIME())
      GROUP BY CONVERT(VARCHAR(7), created_at, 120)
      ORDER BY month ASC
      `,
      [months]
    );
  },
};
