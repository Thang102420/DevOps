import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AuthRequest } from '../middlewares/auth';
import { UserModel } from '../models/User';
import { ProfileModel } from '../models/Profile';
import { CompanyModel } from '../models/Company';

const JWT_SECRET = process.env.JWT_SECRET || 'job-portal-secret-key-2024-very-secure';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions);
}

export const authController = {
  async register(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { email, password, role, full_name, company_name } = req.body;

      // Validation
      if (!email || !password || !role) {
        res.status(400).json({ message: 'Email, mật khẩu và vai trò là bắt buộc.' });
        return;
      }

      if (!['candidate', 'employer'].includes(role)) {
        res.status(400).json({ message: 'Vai trò phải là candidate hoặc employer.' });
        return;
      }

      if (password.length < 6) {
        res.status(400).json({ message: 'Mật khẩu phải có ít nhất 6 ký tự.' });
        return;
      }

      if (role === 'employer' && !company_name) {
        res.status(400).json({ message: 'Tên công ty là bắt buộc cho nhà tuyển dụng.' });
        return;
      }

      // Check existing user
      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        res.status(400).json({ message: 'Email đã được sử dụng.' });
        return;
      }

      // Hash password
      const password_hash = await bcrypt.hash(password, 10);

      // Create user
      const user = await UserModel.create({ email, password_hash, role });

      // Create profile
      await ProfileModel.create({ user_id: user.id, full_name: full_name || '' });

      // Create company if employer
      if (role === 'employer') {
        await CompanyModel.create({ user_id: user.id, company_name });
      }

      // Generate token
      const token = generateToken(user.id);

      const profile = await ProfileModel.findByUserId(user.id);
      const company = role === 'employer' ? await CompanyModel.findByUserId(user.id) : null;

      res.status(201).json({
        message: 'Đăng ký thành công.',
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          status: user.status,
          profile,
          company
        }
      });
    } catch (error: any) {
      console.error('Register error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async login(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ message: 'Email và mật khẩu là bắt buộc.' });
        return;
      }

      const user = await UserModel.findByEmail(email);
      if (!user) {
        res.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' });
        return;
      }

      if (user.status === 'blocked') {
        res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
        return;
      }

      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        res.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' });
        return;
      }

      const token = generateToken(user.id);

      const profile = await ProfileModel.findByUserId(user.id);
      const company = user.role === 'employer' ? await CompanyModel.findByUserId(user.id) : null;

      res.json({
        message: 'Đăng nhập thành công.',
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          status: user.status,
          profile,
          company
        }
      });
    } catch (error: any) {
      console.error('Login error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getMe(req: AuthRequest, res: Response): Promise<void> {
    try {
      const user = req.user!;

      const profile = await ProfileModel.findByUserId(user.id);
      const company = user.role === 'employer' ? await CompanyModel.findByUserId(user.id) : null;

      res.json({
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          status: user.status,
          created_at: user.created_at,
          profile,
          company
        }
      });
    } catch (error: any) {
      console.error('GetMe error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  }
};
