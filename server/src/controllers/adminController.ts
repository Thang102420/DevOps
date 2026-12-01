import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { UserModel } from '../models/User';
import { JobModel } from '../models/Job';
import { ApplicationModel } from '../models/Application';
import { CompanyModel } from '../models/Company';
import { CategoryModel } from '../models/Category';

export const adminController = {
  async getDashboard(_req: AuthRequest, res: Response): Promise<void> {
    try {
      const totalUsers = await UserModel.count();
      const totalCandidates = await UserModel.countByRole('candidate');
      const totalEmployers = await UserModel.countByRole('employer');
      const totalJobs = await JobModel.count();
      const approvedJobs = await JobModel.count('approved');
      const pendingJobs = await JobModel.count('pending');
      const totalApplications = await ApplicationModel.count();
      const totalCompanies = await CompanyModel.count();

      res.json({
        stats: {
          totalUsers,
          totalCandidates,
          totalEmployers,
          totalJobs,
          approvedJobs,
          pendingJobs,
          totalApplications,
          totalCompanies
        }
      });
    } catch (error: any) {
      console.error('Dashboard error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getUsers(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const role = req.query.role as string;
      const status = req.query.status as string;
      const search = req.query.search as string;

      const { users, total } = await UserModel.findAll({ page, limit, role, status, search });

      res.json({
        data: users,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error: any) {
      console.error('Get users error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async updateUserStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status || !['active', 'blocked'].includes(status)) {
        res.status(400).json({ message: 'Trạng thái phải là active hoặc blocked.' });
        return;
      }

      const user = await UserModel.findById(id);
      if (!user) {
        res.status(404).json({ message: 'Không tìm thấy người dùng.' });
        return;
      }

      if (user.role === 'admin') {
        res.status(400).json({ message: 'Không thể thay đổi trạng thái tài khoản admin.' });
        return;
      }

      await UserModel.updateStatus(id, status as 'active' | 'blocked');

      res.json({ message: `Đã ${status === 'blocked' ? 'khóa' : 'mở khóa'} tài khoản thành công.` });
    } catch (error: any) {
      console.error('Update user status error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getPendingJobs(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const { jobs, total } = await JobModel.findPending(page, limit);

      res.json({
        data: jobs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error: any) {
      console.error('Get pending jobs error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async approveJob(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const job = await JobModel.findRawById(id);
      if (!job) {
        res.status(404).json({ message: 'Không tìm thấy việc làm.' });
        return;
      }

      await JobModel.updateStatus(id, 'approved');

      // Update category job count
      if (job.category_id) {
        await CategoryModel.updateJobCount(job.category_id);
      }

      res.json({ message: 'Duyệt việc làm thành công.' });
    } catch (error: any) {
      console.error('Approve job error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async rejectJob(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const job = await JobModel.findRawById(id);
      if (!job) {
        res.status(404).json({ message: 'Không tìm thấy việc làm.' });
        return;
      }

      await JobModel.updateStatus(id, 'rejected');

      // Update category job count
      if (job.category_id) {
        await CategoryModel.updateJobCount(job.category_id);
      }

      res.json({ message: 'Từ chối việc làm thành công.' });
    } catch (error: any) {
      console.error('Reject job error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getAnalytics(_req: AuthRequest, res: Response): Promise<void> {
    try {
      const monthlyJobs = await JobModel.getMonthlyStats(6);
      const monthlyApplications = await ApplicationModel.getMonthlyStats(6);
      const monthlyUsers = await UserModel.getMonthlyStats(6);

      const categories = await CategoryModel.findAll();
      await CategoryModel.updateAllJobCounts();
      const updatedCategories = await CategoryModel.findAll();

      const jobsByCategory = updatedCategories.map(cat => ({
        name: cat.name,
        count: cat.job_count
      }));

      res.json({
        analytics: {
          monthlyJobs,
          monthlyApplications,
          monthlyUsers,
          jobsByCategory
        }
      });
    } catch (error: any) {
      console.error('Analytics error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  }
};
