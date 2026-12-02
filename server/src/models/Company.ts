import { db } from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export interface ICompany {
  id: string;
  user_id: string;
  company_name: string;
  logo: string;
  website: string;
  description: string;
  location: string;
  size: string;
  industry: string;
  is_premium?: number;
  premium_plan?: string;
  premium_until?: string | null;
  created_at: string;
}

export const CompanyModel = {
  async findById(id: string): Promise<ICompany | undefined> {
    return db.get<ICompany>('SELECT * FROM companies WHERE id = ?', [id]);
  },

  async findByUserId(userId: string): Promise<ICompany | undefined> {
    const direct = await db.get<ICompany>('SELECT * FROM companies WHERE user_id = ?', [userId]);
    if (direct) return direct;
    return db.get<ICompany>(
      `SELECT TOP 1 c.*
       FROM dbo.profiles p
       INNER JOIN dbo.companies c ON p.employer_company_id = c.id
       WHERE p.user_id = ?`,
      [userId]
    );
  },

  async create(data: { user_id: string; company_name: string; industry?: string; location?: string }): Promise<ICompany> {
    const id = uuidv4();
    await db.run(
      'INSERT INTO companies (id, user_id, company_name, industry, location) VALUES (?, ?, ?, ?, ?)',
      [id, data.user_id, data.company_name, data.industry || '', data.location || '']
    );
    return (await this.findById(id))!;
  },

  async update(userId: string, data: Partial<ICompany>): Promise<ICompany | undefined> {
    const fields: string[] = [];
    const values: any[] = [];

    if (data.company_name !== undefined) { fields.push('company_name = ?'); values.push(data.company_name); }
    if (data.logo !== undefined) { fields.push('logo = ?'); values.push(data.logo); }
    if (data.website !== undefined) { fields.push('website = ?'); values.push(data.website); }
    if (data.description !== undefined) { fields.push('description = ?'); values.push(data.description); }
    if (data.location !== undefined) { fields.push('location = ?'); values.push(data.location); }
    if (data.size !== undefined) { fields.push('size = ?'); values.push(data.size); }
    if (data.industry !== undefined) { fields.push('industry = ?'); values.push(data.industry); }
    if (data.is_premium !== undefined) { fields.push('is_premium = ?'); values.push(data.is_premium ? 1 : 0); }
    if (data.premium_plan !== undefined) { fields.push('premium_plan = ?'); values.push(data.premium_plan); }
    if (data.premium_until !== undefined) { fields.push('premium_until = ?'); values.push(data.premium_until); }

    if (fields.length === 0) return this.findByUserId(userId);

    values.push(userId);
    await db.run(`UPDATE companies SET ${fields.join(', ')} WHERE user_id = ?`, values);
    return this.findByUserId(userId);
  },

  async updateLogo(userId: string, logoUrl: string): Promise<void> {
    await db.run('UPDATE companies SET logo = ? WHERE user_id = ?', [logoUrl, userId]);
  },

  async findAll(params: { page: number; limit: number; search?: string; tier?: string }): Promise<{ companies: ICompany[]; total: number; vipCount: number }> {
    const { page, limit, search, tier } = params;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (search) {
      whereClause += ' AND (c.company_name LIKE ? OR c.industry LIKE ? OR c.location LIKE ?)';
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (tier === 'vip') {
      whereClause += ' AND c.is_premium = 1';
    } else if (tier === 'free') {
      whereClause += ' AND ISNULL(c.is_premium, 0) = 0';
    }

    const [countRow, vipRow] = await Promise.all([
      db.get<{ total: number }>(
        `SELECT COUNT(*) as total FROM companies c ${whereClause}`,
        queryParams
      ),
      db.get<{ vipCount: number }>('SELECT COUNT(*) AS vipCount FROM dbo.companies WHERE is_premium = 1'),
    ]);
    const total = countRow?.total || 0;
    const vipCount = Number(vipRow?.vipCount || 0);

    const companies = await db.all<ICompany>(
      `
      SELECT c.*,
             (SELECT COUNT(*) FROM jobs j WHERE j.company_id = c.id AND j.status = 'approved' AND (j.deadline IS NULL OR j.deadline = '' OR j.deadline >= CONVERT(VARCHAR(10), GETDATE(), 120))) as job_count
      FROM companies c
      ${whereClause}
      ORDER BY c.is_premium DESC, job_count DESC, c.created_at DESC
      OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
      `,
      [...queryParams, offset, limit]
    );

    return { companies, total, vipCount };
  },

  async count(): Promise<number> {
    const row = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM companies');
    return row?.count || 0;
  },

  async upgradePremium(userId: string, plan: string, durationMonths: number = 1): Promise<ICompany | undefined> {
    const months = Math.max(1, durationMonths);
    const date = new Date();
    date.setMonth(date.getMonth() + months);
    const untilStr = date.toISOString().replace('T', ' ').substring(0, 19);

    await db.run(
      `UPDATE companies SET is_premium = 1, premium_plan = ?, premium_until = ? WHERE user_id = ?`,
      [plan, untilStr, userId]
    );

    return this.findByUserId(userId);
  },

  async togglePremium(userId: string, isPremium: boolean, plan: string = 'vip'): Promise<ICompany | undefined> {
    if (isPremium) {
      const date = new Date();
      date.setFullYear(date.getFullYear() + 1);
      const untilStr = date.toISOString().replace('T', ' ').substring(0, 19);
      await db.run(
        `UPDATE companies SET is_premium = 1, premium_plan = ?, premium_until = ? WHERE user_id = ?`,
        [plan, untilStr, userId]
      );
    } else {
      await db.run(
        `UPDATE companies SET is_premium = 0, premium_plan = 'free', premium_until = NULL WHERE user_id = ?`,
        [userId]
      );
    }
    return this.findByUserId(userId);
  },
};
