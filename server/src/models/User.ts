import { db } from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export interface IUser {
  id: string;
  email: string;
  password_hash: string;
  role: 'candidate' | 'employer' | 'admin';
  status: 'active' | 'blocked';
  created_at: string;
}

export interface IUserPublic {
  id: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
}

export const UserModel = {
  async findByEmail(email: string): Promise<IUser | undefined> {
    return db.get<IUser>('SELECT * FROM users WHERE email = ?', [email]);
  },

  async findById(id: string): Promise<IUser | undefined> {
    return db.get<IUser>('SELECT * FROM users WHERE id = ?', [id]);
  },

  async findByIdPublic(id: string): Promise<IUserPublic | undefined> {
    return db.get<IUserPublic>('SELECT id, email, role, status, created_at FROM users WHERE id = ?', [id]);
  },

  async create(data: { email: string; password_hash: string; role: string }): Promise<IUser> {
    const id = uuidv4();
    await db.run('INSERT INTO users (id, email, password_hash, role) VALUES (?, ?, ?, ?)', [
      id,
      data.email,
      data.password_hash,
      data.role,
    ]);
    return (await this.findById(id))!;
  },

  async findAll(params: { page: number; limit: number; role?: string; status?: string; search?: string }): Promise<{ users: any[]; total: number }> {
    const { page, limit, role, status, search } = params;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (role) {
      whereClause += ' AND u.role = ?';
      queryParams.push(role);
    }
    if (status) {
      whereClause += ' AND u.status = ?';
      queryParams.push(status);
    }
    if (search) {
      whereClause += ' AND (u.email LIKE ? OR p.full_name LIKE ?)';
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    const countQuery = `SELECT COUNT(*) as total FROM users u LEFT JOIN profiles p ON u.id = p.user_id ${whereClause}`;
    const countRow = await db.get<{ total: number }>(countQuery, queryParams);
    const total = countRow?.total || 0;

    const dataQuery = `
      SELECT u.id, u.email, u.role, u.status, u.created_at,
             p.full_name, p.phone, p.avatar,
             c.id as company_id, c.company_name, c.is_premium as company_is_premium,
             c.premium_plan as company_premium_plan, c.premium_until as company_premium_until
      FROM users u
      LEFT JOIN profiles p ON u.id = p.user_id
      LEFT JOIN companies c ON u.id = c.user_id
      ${whereClause}
      ORDER BY u.created_at DESC
      OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
    `;
    const users = await db.all(dataQuery, [...queryParams, offset, limit]);

    return { users, total };
  },

  async updateStatus(id: string, status: 'active' | 'blocked'): Promise<boolean> {
    const result = await db.run('UPDATE users SET status = ? WHERE id = ?', [status, id]);
    return result.changes > 0;
  },

  async countByRole(role: string): Promise<number> {
    const row = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM users WHERE role = ?', [role]);
    return row?.count || 0;
  },

  async count(): Promise<number> {
    const row = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM users');
    return row?.count || 0;
  },

  async getMonthlyStats(months: number = 6): Promise<any[]> {
    return db.all(
      `
      SELECT CONVERT(VARCHAR(7), created_at, 120) as month, COUNT(*) as count
      FROM users
      WHERE created_at >= DATEADD(MONTH, -?, SYSUTCDATETIME())
      GROUP BY CONVERT(VARCHAR(7), created_at, 120)
      ORDER BY month ASC
      `,
      [months]
    );
  },
};
