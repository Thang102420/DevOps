import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AuthRequest } from '../middlewares/auth';
import { JobModel } from '../models/Job';
import { CompanyModel } from '../models/Company';
import { CategoryModel } from '../models/Category';
import { db } from '../config/database';

export const jobController = {
  async getJobs(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const keyword = req.query.keyword as string;
      const location = req.query.location as string;
      const category = (req.query.category || req.query.category_id) as string;
      const company_id = req.query.company_id as string;
      const job_type = req.query.job_type as string;
      const level = req.query.level as string;
      const salary_min = req.query.salary_min ? parseInt(req.query.salary_min as string) : undefined;
      const salary_max = req.query.salary_max ? parseInt(req.query.salary_max as string) : undefined;
      const sort = req.query.sort as string;

      const { jobs, total } = await JobModel.findAll({
        keyword, location, category, company_id, job_type, level,
        salary_min, salary_max, sort, page, limit,
      });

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
      console.error('Get jobs error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getFeaturedJobs(_req: Request, res: Response): Promise<void> {
    try {
      const jobs = await JobModel.findFeatured(8);
      res.json({ data: jobs });
    } catch (error: any) {
      console.error('Get featured jobs error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getJobById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const job = await JobModel.findById(id);

      if (!job) {
        res.status(404).json({ message: 'Không tìm thấy việc làm.' });
        return;
      }

      // Increment view counter & log view event asynchronously without failing response
      db.run('UPDATE dbo.jobs SET views_count = ISNULL(views_count, 0) + 1 WHERE id = ?', [id]).catch(() => {});
      db.run(
        `INSERT INTO dbo.job_views (id, job_id, user_id, session_key, source, is_simulated)
         VALUES (?, ?, NULL, ?, 'web', 0)`,
        [uuidv4(), id, String(req.ip || 'web').slice(0, 80)]
      ).catch(() => {});

      res.json({ job: { ...job, views_count: (Number(job.views_count) || 0) + 1 } });
    } catch (error: any) {
      console.error('Get job error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async createJob(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const userRole = req.user!.role;
      const {
        title, description, requirements, salary_min, salary_max, location,
        job_type, level, category_id, deadline,
      } = req.body;

      if (userRole !== 'employer') {
        res.status(403).json({ message: 'Chỉ tài khoản Nhà tuyển dụng mới có quyền đăng tin tuyển dụng.' });
        return;
      }

      const company = await CompanyModel.findByUserId(userId);
      if (!company) {
        res.status(404).json({ message: 'Không tìm thấy hồ sơ công ty. Vui lòng cập nhật thông tin công ty trước khi đăng tin.' });
        return;
      }

      if (!title || !description) {
        res.status(400).json({ message: 'Tiêu đề và mô tả việc làm là bắt buộc.' });
        return;
      }

      if (category_id) {
        const cat = await CategoryModel.findById(category_id);
        if (!cat) {
          res.status(400).json({ message: 'Danh mục không hợp lệ.' });
          return;
        }
      }

      const isAutoApproved = Boolean(company.is_premium);
      const initialStatus = isAutoApproved ? 'approved' : 'pending';
      const job = await JobModel.create({
        company_id: company.id,
        category_id: category_id || null,
        title,
        description,
        requirements,
        salary_min: salary_min || 0,
        salary_max: salary_max || 0,
        location: location || '',
        job_type: job_type || 'full-time',
        level: level || 'junior',
        status: initialStatus,
        deadline: deadline || null,
      });

      if (category_id) {
        await CategoryModel.updateJobCount(category_id);
      }

      res.status(201).json({
        message: isAutoApproved
          ? 'Tạo việc làm thành công (Tự động duyệt ngay cho tài khoản VIP).'
          : 'Tạo việc làm thành công. Đang chờ duyệt.',
        job,
      });
    } catch (error: any) {
      console.error('Create job error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async updateJob(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const userRole = req.user!.role;
      const { id } = req.params;

      const job = await JobModel.findRawById(id);
      if (!job) {
        res.status(404).json({ message: 'Không tìm thấy việc làm.' });
        return;
      }

      if (userRole !== 'admin') {
        const company = await CompanyModel.findByUserId(userId);
        if (!company || company.id !== job.company_id) {
          res.status(403).json({ message: 'Bạn không có quyền chỉnh sửa việc làm này.' });
          return;
        }
      }

      const {
        title, description, requirements, salary_min, salary_max, location,
        job_type, level, category_id, deadline, company_id,
      } = req.body;

      const updatePayload: any = {
        title, description, requirements, salary_min, salary_max,
        location, job_type, level, category_id, deadline,
      };
      if (userRole === 'admin' && company_id) {
        updatePayload.company_id = company_id;
      }

      const updated = await JobModel.update(id, updatePayload);

      res.json({ message: 'Cập nhật việc làm thành công.', job: updated });
    } catch (error: any) {
      console.error('Update job error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async deleteJob(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const userRole = req.user!.role;
      const { id } = req.params;

      const job = await JobModel.findRawById(id);
      if (!job) {
        res.status(404).json({ message: 'Không tìm thấy việc làm.' });
        return;
      }

      if (userRole !== 'admin') {
        const company = await CompanyModel.findByUserId(userId);
        if (!company || company.id !== job.company_id) {
          res.status(403).json({ message: 'Bạn không có quyền xóa việc làm này.' });
          return;
        }
      }

      await JobModel.delete(id);

      if (job.category_id) {
        await CategoryModel.updateJobCount(job.category_id);
      }

      res.json({ message: 'Xóa việc làm thành công.' });
    } catch (error: any) {
      console.error('Delete job error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async changeJobStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const userRole = req.user!.role;
      const { id } = req.params;
      const { status } = req.body;

      if (!status) {
        res.status(400).json({ message: 'Trạng thái là bắt buộc.' });
        return;
      }

      const job = await JobModel.findRawById(id);
      if (!job) {
        res.status(404).json({ message: 'Không tìm thấy việc làm.' });
        return;
      }

      if (userRole === 'employer') {
        const company = await CompanyModel.findByUserId(userId);
        if (!company || company.id !== job.company_id) {
          res.status(403).json({ message: 'Bạn không có quyền thay đổi trạng thái việc làm này.' });
          return;
        }
        if (!['hidden', 'approved'].includes(status)) {
          res.status(400).json({ message: 'Nhà tuyển dụng chỉ có thể ẩn hoặc hiện việc làm.' });
          return;
        }
        if (status === 'approved' && !['approved', 'hidden'].includes(job.status)) {
          res.status(403).json({ message: 'Tin tuyển dụng đang chờ duyệt hoặc đã bị từ chối, chỉ Quản trị viên mới có quyền phê duyệt.' });
          return;
        }
      } else if (userRole === 'admin') {
        if (!['approved', 'rejected', 'pending', 'hidden', 'expired'].includes(status)) {
          res.status(400).json({ message: 'Trạng thái không hợp lệ.' });
          return;
        }
      } else {
        res.status(403).json({ message: 'Bạn không có quyền thực hiện hành động này.' });
        return;
      }

      await JobModel.updateStatus(id, status);

      if (job.category_id) {
        await CategoryModel.updateJobCount(job.category_id);
      }

      res.json({ message: 'Cập nhật trạng thái việc làm thành công.' });
    } catch (error: any) {
      console.error('Change job status error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getMyJobs(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const userRole = req.user!.role;
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
      const search = (req.query.search as string) || undefined;
      const status = (req.query.status as string) || undefined;

      if (userRole === 'admin') {
        const { jobs, total, statusCounts } = await JobModel.findAllForAdmin(page, limit, search, status);
        res.json({
          data: jobs,
          statusCounts,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
          },
        });
        return;
      }

      const company = await CompanyModel.findByUserId(userId);
      if (!company) {
        res.status(404).json({ message: 'Không tìm thấy công ty.' });
        return;
      }

      const { jobs, total, statusCounts } = await JobModel.findByCompanyId(company.id, page, limit, search, status);

      res.json({
        data: jobs,
        statusCounts,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    } catch (error: any) {
      console.error('Get my jobs error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },
};
