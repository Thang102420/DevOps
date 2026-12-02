import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { ProfileModel } from '../models/Profile';

export const profileController = {
  async getProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const profile = await ProfileModel.findByUserId(userId);

      if (!profile) {
        res.status(404).json({ message: 'Không tìm thấy hồ sơ.' });
        return;
      }

      const result = {
        ...profile,
        skills: typeof profile.skills === 'string' ? JSON.parse(profile.skills || '[]') : profile.skills,
        experience: typeof profile.experience === 'string' ? JSON.parse(profile.experience || '[]') : profile.experience,
      };

      res.json({ profile: result });
    } catch (error: any) {
      console.error('Get profile error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async updateProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { full_name, phone, bio, skills, experience, location, education, major, expected_salary } = req.body;

      const profile = await ProfileModel.findByUserId(userId);
      if (!profile) {
        res.status(404).json({ message: 'Không tìm thấy hồ sơ.' });
        return;
      }

      const updateData: any = {};
      if (full_name !== undefined) updateData.full_name = full_name;
      if (phone !== undefined) updateData.phone = phone;
      if (bio !== undefined) updateData.bio = bio;
      if (skills !== undefined) updateData.skills = Array.isArray(skills) ? JSON.stringify(skills) : skills;
      if (experience !== undefined) updateData.experience = Array.isArray(experience) ? JSON.stringify(experience) : experience;
      if (location !== undefined) updateData.location = location;
      if (education !== undefined) updateData.education = education;
      if (major !== undefined) updateData.major = major;
      if (expected_salary !== undefined) {
        updateData.expected_salary = expected_salary === '' || expected_salary === null ? null : Number(expected_salary);
      }

      const updated = await ProfileModel.update(userId, updateData);

      const result = {
        ...updated,
        skills: typeof updated!.skills === 'string' ? JSON.parse(updated!.skills || '[]') : updated!.skills,
        experience: typeof updated!.experience === 'string' ? JSON.parse(updated!.experience || '[]') : updated!.experience,
      };

      res.json({ message: 'Cập nhật hồ sơ thành công.', profile: result });
    } catch (error: any) {
      console.error('Update profile error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async uploadCV(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      if (!req.file) {
        res.status(400).json({ message: 'Vui lòng chọn file CV.' });
        return;
      }

      const cvUrl = `/uploads/cvs/${req.file.filename}`;
      await ProfileModel.updateCV(userId, cvUrl);

      res.json({ message: 'Upload CV thành công.', cv_url: cvUrl });
    } catch (error: any) {
      console.error('Upload CV error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async uploadAvatar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      if (!req.file) {
        res.status(400).json({ message: 'Vui lòng chọn ảnh đại diện.' });
        return;
      }

      const avatarUrl = `/uploads/avatars/${req.file.filename}`;
      await ProfileModel.updateAvatar(userId, avatarUrl);

      res.json({ message: 'Upload ảnh đại diện thành công.', avatar: avatarUrl });
    } catch (error: any) {
      console.error('Upload avatar error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },
};
