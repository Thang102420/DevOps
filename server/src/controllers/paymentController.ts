import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { CompanyModel } from '../models/Company';
import { PaymentModel, PREMIUM_PLANS } from '../models/Payment';
import { PaymentMethod } from '../utils/vietqr';

const VALID_METHODS: PaymentMethod[] = ['vietqr', 'momo_qr', 'vnpay_qr'];

export const paymentController = {
  async createPremiumPayment(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { plan = 'vip', payment_method = 'vietqr' } = req.body;

      if (plan !== 'pro' && plan !== 'vip') {
        res.status(400).json({ message: 'Gói nâng cấp không hợp lệ. Chỉ hỗ trợ gói pro hoặc vip.' });
        return;
      }

      if (!VALID_METHODS.includes(payment_method)) {
        res.status(400).json({ message: 'Phương thức thanh toán QR không hợp lệ.' });
        return;
      }

      const company = await CompanyModel.findByUserId(userId);
      if (!company) {
        res.status(404).json({ message: 'Không tìm thấy hồ sơ công ty.' });
        return;
      }

      const payment = await PaymentModel.createOrder({
        userId,
        company,
        planId: plan,
        paymentMethod: payment_method,
      });

      res.status(201).json({
        message: `Đã tạo mã QR thanh toán cho ${PREMIUM_PLANS[plan as 'pro' | 'vip'].name}.`,
        payment,
        auto_approve: process.env.PAYMENT_AUTO_APPROVE === 'true',
      });
    } catch (error: any) {
      console.error('Create premium payment error:', error);
      res.status(500).json({ message: 'Không thể tạo giao dịch thanh toán QR lúc này.' });
    }
  },

  async getMyPayments(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const company = await CompanyModel.findByUserId(userId);
      if (!company) {
        res.status(404).json({ message: 'Không tìm thấy hồ sơ công ty.' });
        return;
      }

      const payments = await PaymentModel.listByCompany(company.id, 30);
      res.json({
        data: payments,
        auto_approve: process.env.PAYMENT_AUTO_APPROVE === 'true',
      });
    } catch (error: any) {
      console.error('Get my payments error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async getPaymentOrder(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { orderCode } = req.params;
      const payment = await PaymentModel.findByOrderCode(orderCode);
      if (!payment) {
        res.status(404).json({ message: 'Không tìm thấy đơn thanh toán.' });
        return;
      }

      if (req.user!.role !== 'admin' && payment.user_id !== req.user!.id) {
        res.status(403).json({ message: 'Bạn không có quyền xem giao dịch này.' });
        return;
      }

      const paymentWithQR = await PaymentModel.getWithQR(payment);
      res.json({ payment: paymentWithQR });
    } catch (error: any) {
      console.error('Get payment order error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async confirmTransfer(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { orderCode } = req.params;
      const { transaction_ref } = req.body || {};
      const autoApprove = process.env.PAYMENT_AUTO_APPROVE === 'true';

      const result = await PaymentModel.confirmTransferByEmployer({
        orderCode,
        userId: req.user!.id,
        transactionRef: transaction_ref,
        autoApprove,
      });

      res.json({
        message: result.activated
          ? 'Thanh toán thành công! Gói Premium đã được kích hoạt cho doanh nghiệp của bạn.'
          : 'Đã ghi nhận thông báo chuyển khoản. Quản trị viên sẽ xác nhận và kích hoạt gói trong ít phút.',
        ...result,
      });
    } catch (error: any) {
      if (error.message === 'NOT_FOUND') {
        res.status(404).json({ message: 'Không tìm thấy đơn thanh toán.' });
        return;
      }
      if (error.message === 'FORBIDDEN') {
        res.status(403).json({ message: 'Bạn không có quyền thao tác trên đơn thanh toán này.' });
        return;
      }
      if (error.message === 'INVALID_STATUS') {
        res.status(400).json({ message: 'Đơn thanh toán này đã hết hạn, bị hủy hoặc không hợp lệ.' });
        return;
      }
      console.error('Confirm transfer error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async cancelPayment(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { orderCode } = req.params;
      const payment = await PaymentModel.cancelByEmployer(orderCode, req.user!.id);
      res.json({ message: 'Đã hủy giao dịch thanh toán.', payment });
    } catch (error: any) {
      if (error.message === 'NOT_FOUND') {
        res.status(404).json({ message: 'Không tìm thấy đơn thanh toán.' });
        return;
      }
      if (error.message === 'FORBIDDEN') {
        res.status(403).json({ message: 'Bạn không có quyền hủy đơn này.' });
        return;
      }
      if (error.message === 'INVALID_STATUS') {
        res.status(400).json({ message: 'Không thể hủy đơn thanh toán ở trạng thái hiện tại.' });
        return;
      }
      console.error('Cancel payment error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  // Admin endpoints
  async getAllPaymentsAdmin(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 20;
      const status = (req.query.status as string) || undefined;
      const search = (req.query.search as string) || undefined;

      const result = await PaymentModel.listAllForAdmin({ page, limit, status, search });
      res.json({
        data: result.payments,
        summary: result.summary,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages: Math.ceil(result.total / limit),
        },
      });
    } catch (error: any) {
      console.error('Admin get payments error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async approvePaymentAdmin(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { orderCode } = req.params;
      const { transaction_ref, admin_note } = req.body || {};

      const result = await PaymentModel.approveAndActivate({
        orderCode,
        adminUserId: req.user!.id,
        transactionRef: transaction_ref,
        adminNote: admin_note,
      });

      res.json({
        message: `Đã xác nhận thanh toán đơn ${orderCode} và kích hoạt gói ${result.payment.plan_name}!`,
        ...result,
      });
    } catch (error: any) {
      if (error.message === 'NOT_FOUND' || error.message === 'COMPANY_NOT_FOUND') {
        res.status(404).json({ message: 'Không tìm thấy đơn thanh toán hoặc công ty.' });
        return;
      }
      if (error.message === 'INVALID_STATUS') {
        res.status(400).json({ message: 'Đơn thanh toán đã bị hủy hoặc từ chối trước đó.' });
        return;
      }
      console.error('Approve payment error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },

  async rejectPaymentAdmin(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { orderCode } = req.params;
      const { admin_note } = req.body || {};

      const payment = await PaymentModel.rejectPayment({
        orderCode,
        adminUserId: req.user!.id,
        adminNote: admin_note,
      });

      res.json({ message: `Đã từ chối đơn thanh toán ${orderCode}.`, payment });
    } catch (error: any) {
      if (error.message === 'NOT_FOUND') {
        res.status(404).json({ message: 'Không tìm thấy đơn thanh toán.' });
        return;
      }
      if (error.message === 'ALREADY_PAID') {
        res.status(400).json({ message: 'Đơn thanh toán đã được duyệt trước đó.' });
        return;
      }
      console.error('Reject payment error:', error);
      res.status(500).json({ message: 'Lỗi máy chủ nội bộ.' });
    }
  },
};
