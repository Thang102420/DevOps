import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { CompanyModel } from '../models/Company';

export const companyController = {
  async getCompanies(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const search = req.query.search as string;

      const { companies, total } = await CompanyModel.findAll({ page, limit, search });

      res.json({
        data: companies,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error: any) {
      console.error('Get companies error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getCompanyById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const company = await CompanyModel.findById(id);

      if (!company) {
        res.status(404).json({ message: 'Không tìm thấy công ty.' });
        return;
      }

      res.json({ company });
    } catch (error: any) {
      console.error('Get company error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async updateCompany(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { company_name, website, description, location, size, industry } = req.body;

      const company = await CompanyModel.findByUserId(userId);
      if (!company) {
        res.status(404).json({ message: 'Không tìm thấy công ty.' });
        return;
      }

      const updateData: any = {};
      if (company_name !== undefined) updateData.company_name = company_name;
      if (website !== undefined) updateData.website = website;
      if (description !== undefined) updateData.description = description;
      if (location !== undefined) updateData.location = location;
      if (size !== undefined) updateData.size = size;
      if (industry !== undefined) updateData.industry = industry;

      const updated = await CompanyModel.update(userId, updateData);

      res.json({ message: 'Cập nhật thông tin công ty thành công.', company: updated });
    } catch (error: any) {
      console.error('Update company error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async uploadLogo(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;

      if (!req.file) {
        res.status(400).json({ message: 'Vui lòng chọn ảnh logo.' });
        return;
      }

      const logoUrl = `/uploads/logos/${req.file.filename}`;
      await CompanyModel.updateLogo(userId, logoUrl);

      res.json({ message: 'Upload logo thành công.', logo: logoUrl });
    } catch (error: any) {
      console.error('Upload logo error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async upgradePremium(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { plan = 'vip', duration_months = 1 } = req.body;

      const company = await CompanyModel.findByUserId(userId);
      if (!company) {
        res.status(404).json({ message: 'Không tìm thấy hồ sơ công ty.' });
        return;
      }

      const updated = await CompanyModel.upgradePremium(userId, plan, duration_months);

      res.json({
        message: 'Nâng cấp gói Premium VIP thành công!',
        company: updated,
      });
    } catch (error: any) {
      console.error('Upgrade premium error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getPremiumStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const company = await CompanyModel.findByUserId(userId);

      if (!company) {
        res.status(404).json({ message: 'Không tìm thấy công ty.' });
        return;
      }

      res.json({
        is_premium: Boolean(company.is_premium),
        premium_plan: company.premium_plan || 'free',
        premium_until: company.premium_until || null,
        company,
      });
    } catch (error: any) {
      console.error('Get premium status error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },
};
