import { db } from '../config/database';
import { v4 as uuidv4 } from 'uuid';

export interface IProfile {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  avatar: string;
  cv_url: string;
  bio: string;
  skills: string;
  experience: string;
  location: string;
  education?: string;
  major?: string;
  expected_salary?: number;
}

export const ProfileModel = {
  async findByUserId(userId: string): Promise<IProfile | undefined> {
    return db.get<IProfile>('SELECT * FROM profiles WHERE user_id = ?', [userId]);
  },

  async create(data: { user_id: string; full_name?: string }): Promise<IProfile> {
    const id = uuidv4();
    await db.run('INSERT INTO profiles (id, user_id, full_name) VALUES (?, ?, ?)', [
      id,
      data.user_id,
      data.full_name || '',
    ]);
    return (await this.findByUserId(data.user_id))!;
  },

  async update(userId: string, data: Partial<IProfile>): Promise<IProfile | undefined> {
    const fields: string[] = [];
    const values: any[] = [];

    if (data.full_name !== undefined) { fields.push('full_name = ?'); values.push(data.full_name); }
    if (data.phone !== undefined) { fields.push('phone = ?'); values.push(data.phone); }
    if (data.avatar !== undefined) { fields.push('avatar = ?'); values.push(data.avatar); }
    if (data.cv_url !== undefined) { fields.push('cv_url = ?'); values.push(data.cv_url); }
    if (data.bio !== undefined) { fields.push('bio = ?'); values.push(data.bio); }
    if (data.skills !== undefined) {
      fields.push('skills = ?');
      values.push(typeof data.skills === 'string' ? data.skills : JSON.stringify(data.skills));
    }
    if (data.experience !== undefined) {
      fields.push('experience = ?');
      values.push(typeof data.experience === 'string' ? data.experience : JSON.stringify(data.experience));
    }
    if (data.location !== undefined) { fields.push('location = ?'); values.push(data.location); }
    if (data.education !== undefined) { fields.push('education = ?'); values.push(data.education); }
    if (data.major !== undefined) { fields.push('major = ?'); values.push(data.major); }
    if (data.expected_salary !== undefined) { fields.push('expected_salary = ?'); values.push(data.expected_salary); }

    if (fields.length === 0) return this.findByUserId(userId);

    values.push(userId);
    await db.run(`UPDATE profiles SET ${fields.join(', ')} WHERE user_id = ?`, values);
    return this.findByUserId(userId);
  },

  async updateAvatar(userId: string, avatarUrl: string): Promise<void> {
    await db.run('UPDATE profiles SET avatar = ? WHERE user_id = ?', [avatarUrl, userId]);
  },

  async updateCV(userId: string, cvUrl: string): Promise<void> {
    await db.run('UPDATE profiles SET cv_url = ? WHERE user_id = ?', [cvUrl, userId]);
  },
};
