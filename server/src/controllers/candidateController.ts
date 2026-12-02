import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { AnalyticsModel } from '../models/Analytics';

export const candidateController = {
  async getDashboard(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const data = await AnalyticsModel.getCandidateDashboard(userId);
      res.json(data);
    } catch (error) {
      console.error('Candidate dashboard error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },
};
