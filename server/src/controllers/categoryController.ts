import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { CategoryModel } from '../models/Category';

export const categoryController = {
  async getCategories(_req: Request, res: Response): Promise<void> {
    try {
      const categories = await CategoryModel.findAll();

      // Update job counts
      await CategoryModel.updateAllJobCounts();
      const updatedCategories = await CategoryModel.findAll();

      res.json({ data: updatedCategories });
    } catch (error: any) {
      console.error('Get categories error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async createCategory(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { name, slug, icon } = req.body;

      if (!name || !slug) {
        res.status(400).json({ message: 'Tên và slug là bắt buộc.' });
        return;
      }

      const existing = await CategoryModel.findBySlug(slug);
      if (existing) {
        res.status(400).json({ message: 'Slug đã tồn tại.' });
        return;
      }

      const category = await CategoryModel.create({ name, slug, icon });

      res.status(201).json({ message: 'Tạo danh mục thành công.', category });
    } catch (error: any) {
      console.error('Create category error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async updateCategory(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, slug, icon } = req.body;

      const category = await CategoryModel.findById(id);
      if (!category) {
        res.status(404).json({ message: 'Không tìm thấy danh mục.' });
        return;
      }

      if (slug && slug !== category.slug) {
        const existing = await CategoryModel.findBySlug(slug);
        if (existing) {
          res.status(400).json({ message: 'Slug đã tồn tại.' });
          return;
        }
      }

      const updated = await CategoryModel.update(id, { name, slug, icon });

      res.json({ message: 'Cập nhật danh mục thành công.', category: updated });
    } catch (error: any) {
      console.error('Update category error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async deleteCategory(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const category = await CategoryModel.findById(id);
      if (!category) {
        res.status(404).json({ message: 'Không tìm thấy danh mục.' });
        return;
      }

      await CategoryModel.delete(id);

      res.json({ message: 'Xóa danh mục thành công.' });
    } catch (error: any) {
      console.error('Delete category error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  }
};
