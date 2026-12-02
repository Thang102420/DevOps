import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database';
import { CompanyModel, ICompany } from './Company';
import { generatePaymentQR, PaymentMethod } from '../utils/vietqr';

export type PaymentStatus =
  | 'pending'
  | 'waiting_verification'
  | 'paid'
  | 'rejected'
  | 'cancelled'
  | 'expired';

export interface PremiumPlanDefinition {
  id: 'pro' | 'vip';
  name: string;
  durationMonths: number;
  amount: number;
}

export const PREMIUM_PLANS: Record<'pro' | 'vip', PremiumPlanDefinition> = {
  pro: {
    id: 'pro',
    name: 'Gói Chuyên Nghiệp (Pro)',
    durationMonths: 1,
    amount: 499000,
  },
  vip: {
    id: 'vip',
    name: 'Doanh Nghiệp VIP (VIP Enterprise)',
    durationMonths: 3,
    amount: 1299000,
  },
};

export interface IPremiumPayment {
  id: string;
  order_code: string;
  company_id: string;
  user_id: string;
  plan_id: 'pro' | 'vip';
  plan_name: string;
  duration_months: number;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  transfer_note: string;
  qr_payload: string;
  bank_code: string;
  account_number: string;
  account_name: string;
  transaction_ref: string;
  admin_note: string;
  paid_at: string | null;
  verified_by: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
  company_name?: string;
  employer_email?: string;
  qr_data_url?: string;
}

function generateOrderCode(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `JP-${num}`;
}

function computeExtendedPremiumUntil(company: Pick<ICompany, 'is_premium' | 'premium_until'>, durationMonths: number): string {
  const now = new Date();
  let baseDate = now;
  if (company.is_premium && company.premium_until) {
    const parsed = new Date(String(company.premium_until).replace(' ', 'T') + (String(company.premium_until).includes('Z') ? '' : 'Z'));
    if (!Number.isNaN(parsed.getTime()) && parsed > now) {
      baseDate = parsed;
    }
  }
  const next = new Date(baseDate.getTime());
  next.setMonth(next.getMonth() + Math.max(1, durationMonths));
  return next.toISOString().replace('T', ' ').substring(0, 19);
}

export const PaymentModel = {
  async expireStalePendingPayments(): Promise<void> {
    await db.run(
      "UPDATE dbo.premium_payments SET status = 'expired', updated_at = SYSUTCDATETIME() WHERE status = 'pending' AND expires_at < SYSUTCDATETIME()"
    );
  },

  async findByOrderCode(orderCode: string): Promise<IPremiumPayment | undefined> {
    return db.get<IPremiumPayment>(
      `SELECT p.*, c.company_name, u.email as employer_email
       FROM dbo.premium_payments p
       LEFT JOIN dbo.companies c ON p.company_id = c.id
       LEFT JOIN dbo.users u ON p.user_id = u.id
       WHERE p.order_code = ?`,
      [orderCode]
    );
  },

  async findById(id: string): Promise<IPremiumPayment | undefined> {
    return db.get<IPremiumPayment>(
      `SELECT p.*, c.company_name, u.email as employer_email
       FROM dbo.premium_payments p
       LEFT JOIN dbo.companies c ON p.company_id = c.id
       LEFT JOIN dbo.users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [id]
    );
  },

  async createOrder(params: {
    userId: string;
    company: ICompany;
    planId: 'pro' | 'vip';
    paymentMethod: PaymentMethod;
  }): Promise<IPremiumPayment> {
    await this.expireStalePendingPayments();

    const plan = PREMIUM_PLANS[params.planId];
    let orderCode = generateOrderCode();
    for (let i = 0; i < 5; i++) {
      const existing = await this.findByOrderCode(orderCode);
      if (!existing) break;
      orderCode = generateOrderCode();
    }

    const transferNote = `TT ${plan.id.toUpperCase()} ${orderCode}`;
    const qr = await generatePaymentQR({
      method: params.paymentMethod,
      orderCode,
      amount: plan.amount,
      transferNote,
    });

    const id = uuidv4();

    await db.run(
      `INSERT INTO dbo.premium_payments (
        id, order_code, company_id, user_id, plan_id, plan_name,
        duration_months, amount, payment_method, status, transfer_note,
        qr_payload, bank_code, account_number, account_name, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, DATEADD(MINUTE, 15, SYSUTCDATETIME()))`,
      [
        id,
        orderCode,
        params.company.id,
        params.userId,
        plan.id,
        plan.name,
        plan.durationMonths,
        plan.amount,
        params.paymentMethod,
        transferNote,
        qr.payload,
        qr.bankConfig.bankName,
        qr.bankConfig.accountNumber,
        qr.bankConfig.accountName,
      ]
    );

    const created = (await this.findById(id))!;
    return { ...created, qr_data_url: qr.qrDataUrl };
  },

  async getWithQR(payment: IPremiumPayment): Promise<IPremiumPayment> {
    const qr = await generatePaymentQR({
      method: payment.payment_method,
      orderCode: payment.order_code,
      amount: payment.amount,
      transferNote: payment.transfer_note,
    });
    if (payment.status === 'pending') {
      return {
        ...payment,
        bank_code: qr.bankConfig.bankName,
        account_number: qr.bankConfig.accountNumber,
        account_name: qr.bankConfig.accountName,
        qr_payload: qr.payload,
        qr_data_url: qr.qrDataUrl,
      };
    }
    return { ...payment, qr_data_url: qr.qrDataUrl };
  },

  async listByCompany(companyId: string, limit: number = 20): Promise<IPremiumPayment[]> {
    await this.expireStalePendingPayments();
    return db.all<IPremiumPayment>(
      `SELECT TOP (?) p.*, c.company_name
       FROM dbo.premium_payments p
       LEFT JOIN dbo.companies c ON p.company_id = c.id
       WHERE p.company_id = ?
       ORDER BY p.created_at DESC`,
      [limit, companyId]
    );
  },

  async listAllForAdmin(params: {
    page: number;
    limit: number;
    status?: string;
    search?: string;
  }): Promise<{
    payments: IPremiumPayment[];
    total: number;
    summary: {
      totalRevenue: number;
      paidCount: number;
      waitingCount: number;
      pendingCount: number;
    };
  }> {
    await this.expireStalePendingPayments();

    const offset = (params.page - 1) * params.limit;
    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.status) {
      whereClause += ' AND p.status = ?';
      queryParams.push(params.status);
    }
    if (params.search) {
      whereClause += ' AND (p.order_code LIKE ? OR p.transfer_note LIKE ? OR p.transaction_ref LIKE ? OR c.company_name LIKE ? OR u.email LIKE ?)';
      const kw = `%${params.search}%`;
      queryParams.push(kw, kw, kw, kw, kw);
    }

    const [countRow, payments, summaryRow] = await Promise.all([
      db.get<{ total: number }>(
        `SELECT COUNT(*) as total
         FROM dbo.premium_payments p
         LEFT JOIN dbo.companies c ON p.company_id = c.id
         LEFT JOIN dbo.users u ON p.user_id = u.id
         ${whereClause}`,
        queryParams
      ),
      db.all<IPremiumPayment>(
        `SELECT p.*, c.company_name, u.email as employer_email
         FROM dbo.premium_payments p
         LEFT JOIN dbo.companies c ON p.company_id = c.id
         LEFT JOIN dbo.users u ON p.user_id = u.id
         ${whereClause}
         ORDER BY CASE WHEN p.status = 'waiting_verification' THEN 0 ELSE 1 END, p.created_at DESC
         OFFSET ? ROWS FETCH NEXT ? ROWS ONLY`,
        [...queryParams, offset, params.limit]
      ),
      db.get<{ totalRevenue: number; paidCount: number; waitingCount: number; pendingCount: number }>(
        `SELECT
          COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) AS totalRevenue,
          SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paidCount,
          SUM(CASE WHEN status = 'waiting_verification' THEN 1 ELSE 0 END) AS waitingCount,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingCount
         FROM dbo.premium_payments`
      ),
    ]);

    return {
      payments,
      total: countRow?.total || 0,
      summary: {
        totalRevenue: Number(summaryRow?.totalRevenue || 0),
        paidCount: Number(summaryRow?.paidCount || 0),
        waitingCount: Number(summaryRow?.waitingCount || 0),
        pendingCount: Number(summaryRow?.pendingCount || 0),
      },
    };
  },

  async confirmTransferByEmployer(params: {
    orderCode: string;
    userId: string;
    transactionRef?: string;
    autoApprove: boolean;
  }): Promise<{ payment: IPremiumPayment; company?: ICompany; activated: boolean }> {
    const payment = await this.findByOrderCode(params.orderCode);
    if (!payment) {
      throw new Error('NOT_FOUND');
    }
    if (payment.user_id !== params.userId) {
      throw new Error('FORBIDDEN');
    }
    if (payment.status === 'paid') {
      const company = await CompanyModel.findById(payment.company_id);
      return { payment, company, activated: true };
    }
    if (!['pending', 'waiting_verification'].includes(payment.status)) {
      throw new Error('INVALID_STATUS');
    }

    const cleanRef = (params.transactionRef || '').trim().slice(0, 200);

    if (params.autoApprove) {
      return this.approveAndActivate({
        orderCode: params.orderCode,
        adminUserId: 'AUTO_VERIFIED',
        transactionRef: cleanRef || `AUTO-${payment.order_code}`,
        adminNote: 'Tự động xác nhận thanh toán QR',
      });
    }

    await db.run(
      `UPDATE dbo.premium_payments
       SET status = 'waiting_verification',
           transaction_ref = CASE WHEN ? <> '' THEN ? ELSE transaction_ref END,
           updated_at = SYSUTCDATETIME()
       WHERE order_code = ?`,
      [cleanRef, cleanRef, params.orderCode]
    );

    const updated = (await this.findByOrderCode(params.orderCode))!;
    return { payment: updated, activated: false };
  },

  async approveAndActivate(params: {
    orderCode: string;
    adminUserId: string;
    transactionRef?: string;
    adminNote?: string;
  }): Promise<{ payment: IPremiumPayment; company?: ICompany; activated: boolean }> {
    await db.withTransaction(async (tx) => {
      const payment = await tx.get<IPremiumPayment>(
        'SELECT * FROM dbo.premium_payments WHERE order_code = ?',
        [params.orderCode]
      );
      if (!payment) {
        throw new Error('NOT_FOUND');
      }
      if (payment.status === 'paid') {
        return;
      }
      if (['cancelled', 'rejected'].includes(payment.status)) {
        throw new Error('INVALID_STATUS');
      }

      const company = await tx.get<ICompany>('SELECT * FROM dbo.companies WHERE id = ?', [payment.company_id]);
      if (!company) {
        throw new Error('COMPANY_NOT_FOUND');
      }

      const nextUntil = computeExtendedPremiumUntil(company, payment.duration_months);

      await tx.run(
        `UPDATE dbo.companies
         SET is_premium = 1, premium_plan = ?, premium_until = ?
         WHERE id = ?`,
        [payment.plan_id, nextUntil, company.id]
      );

      const refVal = (params.transactionRef || '').trim();
      const noteVal = (params.adminNote || '').trim();

      await tx.run(
        `UPDATE dbo.premium_payments
         SET status = 'paid',
             paid_at = SYSUTCDATETIME(),
             verified_by = ?,
             transaction_ref = CASE WHEN ? <> '' THEN ? ELSE transaction_ref END,
             admin_note = CASE WHEN ? <> '' THEN ? ELSE admin_note END,
             updated_at = SYSUTCDATETIME()
         WHERE order_code = ?`,
        [params.adminUserId, refVal, refVal, noteVal, noteVal, params.orderCode]
      );
    });

    const updatedPayment = (await this.findByOrderCode(params.orderCode))!;
    const updatedCompany = await CompanyModel.findById(updatedPayment.company_id);
    return { payment: updatedPayment, company: updatedCompany, activated: true };
  },

  async rejectPayment(params: {
    orderCode: string;
    adminUserId: string;
    adminNote?: string;
  }): Promise<IPremiumPayment> {
    const payment = await this.findByOrderCode(params.orderCode);
    if (!payment) throw new Error('NOT_FOUND');
    if (payment.status === 'paid') throw new Error('ALREADY_PAID');

    await db.run(
      `UPDATE dbo.premium_payments
       SET status = 'rejected',
           verified_by = ?,
           admin_note = ?,
           updated_at = SYSUTCDATETIME()
       WHERE order_code = ?`,
      [params.adminUserId, (params.adminNote || 'Chưa ghi nhận giao dịch chuyển khoản hợp lệ').trim(), params.orderCode]
    );

    return (await this.findByOrderCode(params.orderCode))!;
  },

  async cancelByEmployer(orderCode: string, userId: string): Promise<IPremiumPayment> {
    const payment = await this.findByOrderCode(orderCode);
    if (!payment) throw new Error('NOT_FOUND');
    if (payment.user_id !== userId) throw new Error('FORBIDDEN');
    if (!['pending', 'waiting_verification'].includes(payment.status)) {
      throw new Error('INVALID_STATUS');
    }

    await db.run(
      `UPDATE dbo.premium_payments
       SET status = 'cancelled', updated_at = SYSUTCDATETIME()
       WHERE order_code = ?`,
      [orderCode]
    );

    return (await this.findByOrderCode(orderCode))!;
  },
};
