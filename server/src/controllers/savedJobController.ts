import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { SavedJobModel } from '../models/SavedJob';
import { JobModel } from '../models/Job';

export const savedJobController = {
  async list(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 12));

      const { savedJobs, total } = await SavedJobModel.findByUser(userId, page, limit);
      res.json({
        data: savedJobs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    } catch (error) {
      console.error('List saved jobs error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getIds(req: AuthRequest, res: Response): Promise<void> {
    try {
      const ids = await SavedJobModel.getSavedJobIds(req.user!.id);
      res.json({ data: ids });
    } catch (error) {
      console.error('Get saved job ids error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async save(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { jobId } = req.params;
      const job = await JobModel.findRawById(jobId);
      if (!job) {
        res.status(404).json({ message: 'Không tìm thấy việc làm.' });
        return;
      }
      await SavedJobModel.save(req.user!.id, jobId);
      res.status(201).json({ message: 'Đã lưu việc làm.', saved: true, jobId });
    } catch (error) {
      console.error('Save job error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async unsave(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { jobId } = req.params;
      await SavedJobModel.unsave(req.user!.id, jobId);
      res.json({ message: 'Đã bỏ lưu việc làm.', saved: false, jobId });
    } catch (error) {
      console.error('Unsave job error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },
};
