import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { UserModel } from '../models/User';
import { JobModel } from '../models/Job';
import { ApplicationModel } from '../models/Application';
import { CompanyModel } from '../models/Company';
import { CategoryModel } from '../models/Category';
import { AnalyticsModel } from '../models/Analytics';
import { NotificationModel } from '../models/Notification';
import { AdminAIModel } from '../models/AdminAIModel';

export const adminController = {
  async getDashboard(_req: AuthRequest, res: Response): Promise<void> {
    try {
      const stats = await AnalyticsModel.getAdminDashboardSummary();

      res.json({ stats });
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
          totalPages: Math.ceil(total / limit),
        },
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
      AdminAIModel.updateLatestOutcomeByTarget('candidate_audit', id, `user_${status}`).catch(() => {});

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
      const search = (req.query.search as string) || undefined;

      const { jobs, total } = await JobModel.findPending(page, limit, search);

      res.json({
        data: jobs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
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
      AdminAIModel.updateLatestOutcomeByTarget('job_moderation', id, 'admin_approved').catch(() => {});

      if (job.category_id) {
        await CategoryModel.updateJobCount(job.category_id);
      }

      const comp = await CompanyModel.findById(job.company_id);
      if (comp?.user_id) {
        NotificationModel.create({
          user_id: comp.user_id,
          type: 'job_moderation',
          title: `Tin "${job.title.slice(0, 60)}" đã được phê duyệt`,
          message: 'Tin tuyển dụng của bạn đã được Admin kiểm duyệt và hiển thị công khai trên hệ thống.',
          link: `/jobs/${job.id}`,
        }).catch(() => {});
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
      AdminAIModel.updateLatestOutcomeByTarget('job_moderation', id, 'admin_rejected').catch(() => {});

      if (job.category_id) {
        await CategoryModel.updateJobCount(job.category_id);
      }

      const comp = await CompanyModel.findById(job.company_id);
      if (comp?.user_id) {
        NotificationModel.create({
          user_id: comp.user_id,
          type: 'job_moderation',
          title: `Tin "${job.title.slice(0, 60)}" chưa đạt kiểm duyệt`,
          message: 'Vui lòng kiểm tra lại nội dung và tiêu chí tin tuyển dụng để gửi duyệt lại.',
          link: '/employer/jobs',
        }).catch(() => {});
      }

      res.json({ message: 'Từ chối việc làm thành công.' });
    } catch (error: any) {
      console.error('Reject job error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getAnalytics(req: AuthRequest, res: Response): Promise<void> {
    try {
      const analytics = await AnalyticsModel.getAdminAnalytics({
        period: req.query.period as string,
        year: req.query.year as string,
        month: req.query.month as string,
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
      });

      res.json({ analytics });
    } catch (error: any) {
      console.error('Analytics error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async toggleCompanyPremium(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { is_premium = true, plan = 'vip' } = req.body;

      let company = await CompanyModel.findByUserId(id);
      let targetUserId = id;

      if (!company) {
        const comp = await CompanyModel.findById(id);
        if (comp) {
          company = comp;
          targetUserId = comp.user_id;
        }
      }

      if (!company) {
        res.status(404).json({ message: 'Không tìm thấy công ty của tài khoản này.' });
        return;
      }

      const updated = await CompanyModel.togglePremium(targetUserId, Boolean(is_premium), plan);

      res.json({
        message: is_premium
          ? 'Đã kích hoạt gói VIP cho công ty thành công.'
          : 'Đã hủy trạng thái VIP của công ty thành công.',
        company: updated,
      });
    } catch (error: any) {
      console.error('Toggle company premium error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },
};
