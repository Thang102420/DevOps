import { Response } from 'express';
import path from 'path';
import fs from 'fs';
import { AuthRequest } from '../middlewares/auth';
import { ApplicationModel } from '../models/Application';
import { JobModel } from '../models/Job';
import { CompanyModel } from '../models/Company';
import { NotificationModel } from '../models/Notification';

export const applicationController = {
  async apply(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { job_id, cover_letter } = req.body;

      if (!job_id) {
        res.status(400).json({ message: 'ID việc làm là bắt buộc.' });
        return;
      }

      const job = await JobModel.findRawById(job_id);
      if (!job) {
        res.status(404).json({ message: 'Không tìm thấy việc làm.' });
        return;
      }

      if (job.status !== 'approved') {
        res.status(400).json({ message: 'Việc làm này chưa được duyệt hoặc đã đóng.' });
        return;
      }

      const existing = await ApplicationModel.findByJobAndCandidate(job_id, userId);
      if (existing) {
        res.status(400).json({ message: 'Bạn đã ứng tuyển việc làm này rồi.' });
        return;
      }

      let cvFile = '';
      if (req.file) {
        cvFile = `/uploads/cvs/${req.file.filename}`;
      }

      const application = await ApplicationModel.create({
        job_id,
        candidate_id: userId,
        cv_file: cvFile,
        cover_letter: cover_letter || '',
      });

      const comp = await CompanyModel.findById(job.company_id);
      if (comp?.user_id) {
        NotificationModel.create({
          user_id: comp.user_id,
          type: 'new_application',
          title: `Có hồ sơ mới nộp vào "${job.title.slice(0, 60)}"`,
          message: 'Một ứng viên vừa gửi CV ứng tuyển cho vị trí của công ty bạn.',
          link: `/employer/candidates?jobId=${job.id}`,
        }).catch(() => {});
      }

      res.status(201).json({ message: 'Ứng tuyển thành công.', application });
    } catch (error: any) {
      console.error('Apply error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getMyApplications(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const { applications, total } = await ApplicationModel.findByCandidate(userId, page, limit);

      res.json({
        data: applications,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error: any) {
      console.error('Get my applications error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getApplicationsByJob(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { jobId } = req.params;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const job = await JobModel.findRawById(jobId);
      if (!job) {
        res.status(404).json({ message: 'Không tìm thấy việc làm.' });
        return;
      }

      if (req.user!.role !== 'admin') {
        const company = await CompanyModel.findByUserId(userId);
        if (!company || company.id !== job.company_id) {
          res.status(403).json({ message: 'Bạn không có quyền xem đơn ứng tuyển của việc làm này.' });
          return;
        }
      }

      const { applications, total } = await ApplicationModel.findByJob(jobId, page, limit);

      res.json({
        data: applications,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error: any) {
      console.error('Get applications by job error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getCompanyApplications(req: AuthRequest, res: Response): Promise<void> {
    try {
      const user = req.user!;
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 15));
      const status = (req.query.status as string) || undefined;
      const search = (req.query.search as string) || undefined;
      const jobId = (req.query.jobId as string) || undefined;

      if (user.role === 'admin') {
        const { applications, total, statusCounts } = await ApplicationModel.findAllForAdmin(page, limit, status, search, jobId);
        res.json({
          data: applications,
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

      const company = await CompanyModel.findByUserId(user.id);
      if (!company) {
        res.status(404).json({ message: 'Không tìm thấy hồ sơ công ty.' });
        return;
      }

      const { applications, total, statusCounts } = await ApplicationModel.findByCompany(company.id, page, limit, status, search, jobId);

      res.json({
        data: applications,
        statusCounts,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    } catch (error: any) {
      console.error('Get company applications error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async updateApplicationStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const { status } = req.body;

      if (!status) {
        res.status(400).json({ message: 'Trạng thái là bắt buộc.' });
        return;
      }

      const validStatuses = ['received', 'reviewing', 'interview', 'accepted', 'rejected'];
      if (!validStatuses.includes(status)) {
        res.status(400).json({ message: 'Trạng thái không hợp lệ.' });
        return;
      }

      const application = await ApplicationModel.findByIdWithDetails(id);
      if (!application) {
        res.status(404).json({ message: 'Không tìm thấy đơn ứng tuyển.' });
        return;
      }

      if (req.user!.role !== 'admin') {
        const company = await CompanyModel.findByUserId(userId);
        if (!company || company.id !== application.company_id) {
          res.status(403).json({ message: 'Bạn không có quyền cập nhật đơn ứng tuyển này.' });
          return;
        }
      }

      await ApplicationModel.updateStatus(id, status);

      const statusTextMap: Record<string, string> = {
        received: 'đã được tiếp nhận',
        reviewing: 'đang được xem xét',
        interview: 'đã được mời tham gia phỏng vấn',
        accepted: 'đã trúng tuyển thành công',
        rejected: 'chưa phù hợp ở đợt tuyển dụng này',
      };
      NotificationModel.create({
        user_id: application.candidate_id,
        type: 'application_status',
        title: `Cập nhật trạng thái hồ sơ: ${application.job_title || 'Việc làm'}`,
        message: `Hồ sơ ứng tuyển của bạn ${statusTextMap[status] || 'vừa được cập nhật'}.`,
        link: '/applied-jobs',
      }).catch(() => {});

      res.json({ message: 'Cập nhật trạng thái đơn ứng tuyển thành công.' });
    } catch (error: any) {
      console.error('Update application status error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async downloadCV(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const application = await ApplicationModel.findByIdWithDetails(id);
      if (!application) {
        res.status(404).json({ message: 'Không tìm thấy đơn ứng tuyển.' });
        return;
      }

      if (req.user!.role !== 'admin') {
        const company = await CompanyModel.findByUserId(userId);
        if (!company || company.id !== application.company_id) {
          res.status(403).json({ message: 'Bạn không có quyền tải CV này.' });
          return;
        }
      }

      if (!application.cv_file) {
        res.status(404).json({ message: 'Không tìm thấy file CV.' });
        return;
      }

      const filePath = path.resolve(__dirname, '..', '..', application.cv_file.replace(/^\//, ''));
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ message: 'File CV không tồn tại.' });
        return;
      }

      res.download(filePath);
    } catch (error: any) {
      console.error('Download CV error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },
};
