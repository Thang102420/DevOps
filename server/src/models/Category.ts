import { db } from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export interface ICategory {
  id: string;
  name: string;
  slug: string;
  icon: string;
  job_count: number;
}

export const CategoryModel = {
  async findById(id: string): Promise<ICategory | undefined> {
    return db.get<ICategory>('SELECT * FROM categories WHERE id = ?', [id]);
  },

  async findBySlug(slug: string): Promise<ICategory | undefined> {
    return db.get<ICategory>('SELECT * FROM categories WHERE slug = ?', [slug]);
  },

  async findAll(): Promise<ICategory[]> {
    return db.all<ICategory>(
      `SELECT c.id, c.name, c.slug, c.icon, ISNULL(jagg.cnt, 0) AS job_count
       FROM dbo.categories c
       LEFT JOIN (
         SELECT category_id, COUNT(*) AS cnt
         FROM dbo.jobs
         WHERE status = 'approved'
           AND (deadline IS NULL OR deadline = '' OR deadline >= CONVERT(VARCHAR(10), GETDATE(), 120))
         GROUP BY category_id
       ) jagg ON jagg.category_id = c.id
       ORDER BY job_count DESC, c.name ASC`
    );
  },

  async create(data: { name: string; slug: string; icon?: string }): Promise<ICategory> {
    const id = uuidv4();
    await db.run('INSERT INTO categories (id, name, slug, icon) VALUES (?, ?, ?, ?)', [
      id,
      data.name,
      data.slug,
      data.icon || 'Briefcase',
    ]);
    return (await this.findById(id))!;
  },

  async update(id: string, data: Partial<ICategory>): Promise<ICategory | undefined> {
    const fields: string[] = [];
    const values: any[] = [];

    if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
    if (data.slug !== undefined) { fields.push('slug = ?'); values.push(data.slug); }
    if (data.icon !== undefined) { fields.push('icon = ?'); values.push(data.icon); }

    if (fields.length === 0) return this.findById(id);

    values.push(id);
    await db.run(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`, values);
    return this.findById(id);
  },

  async delete(id: string): Promise<boolean> {
    const result = await db.run('DELETE FROM categories WHERE id = ?', [id]);
    return result.changes > 0;
  },

  async updateJobCount(categoryId: string): Promise<void> {
    const row = await db.get<{ count: number }>(
      "SELECT COUNT(*) as count FROM jobs WHERE category_id = ? AND status = 'approved'",
      [categoryId]
    );
    await db.run('UPDATE categories SET job_count = ? WHERE id = ?', [row?.count || 0, categoryId]);
  },

  async updateAllJobCounts(): Promise<void> {
    await db.exec(`
      UPDATE c
      SET c.job_count = ISNULL(jagg.cnt, 0)
      FROM dbo.categories c
      LEFT JOIN (
        SELECT category_id, COUNT(*) AS cnt
        FROM dbo.jobs
        WHERE status = 'approved'
          AND (deadline IS NULL OR deadline = '' OR deadline >= CONVERT(VARCHAR(10), GETDATE(), 120))
        GROUP BY category_id
      ) jagg ON jagg.category_id = c.id;
    `);
  },
};
