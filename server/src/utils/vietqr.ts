import QRCode from 'qrcode';

export type PaymentMethod = 'vietqr' | 'momo_qr' | 'vnpay_qr';

export interface QRBankConfig {
  bankBin: string;
  bankShortName: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  referenceLabel?: string;
  consumerLabel?: string;
}

export function getQRBankConfig(method: PaymentMethod): QRBankConfig {
  if (method === 'momo_qr') {
    return {
      bankBin: process.env.MOMO_BANK_BIN || '971025',
      bankShortName: 'MoMo VietQR',
      bankName: 'Ví MoMo (VietQR Napas 247)',
      accountNumber: process.env.MOMO_ACCOUNT_NO || 'PSP2627511000000001',
      accountName: process.env.MOMO_ACCOUNT_NAME || 'NGUYEN VIET THANG',
      referenceLabel: process.env.MOMO_REF_LABEL || 'MOMOW2W57028832',
      consumerLabel: process.env.MOMO_CONSUMER_LABEL || 'puwe9Y1bl_2B-3goKZwdmQ',
    };
  }

  if (method === 'vnpay_qr') {
    return {
      bankBin: process.env.VIETQR_BANK_BIN || '970430',
      bankShortName: 'VNPAY-QR (PGBank)',
      bankName: process.env.VIETQR_BANK_NAME || 'PGBank (Napas 247 / VNPAY-QR)',
      accountNumber: process.env.VIETQR_ACCOUNT_NO || '3301234567889',
      accountName: process.env.VIETQR_ACCOUNT_NAME || 'NGUYEN VIET THANG',
    };
  }

  return {
    bankBin: process.env.VIETQR_BANK_BIN || '970430',
    bankShortName: process.env.VIETQR_BANK_SHORT_NAME || 'PGBank',
    bankName: process.env.VIETQR_BANK_NAME || 'PGBank (Ngân hàng Thịnh Vượng & Phát Triển)',
    accountNumber: process.env.VIETQR_ACCOUNT_NO || '3301234567889',
    accountName: process.env.VIETQR_ACCOUNT_NAME || 'NGUYEN VIET THANG',
  };
}

function tlv(tag: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${tag}${len}${value}`;
}

function crc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function sanitizeAscii(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9 .\-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Build standard EMVCo VietQR (NAPAS 247) payload string,
 * preserving optional MoMo subtags (05 referenceLabel, 06 consumerLabel) in field 62.
 */
export function buildVietQRPayload(params: {
  bankBin: string;
  accountNumber: string;
  amount: number;
  transferNote: string;
  referenceLabel?: string;
  consumerLabel?: string;
}): string {
  const cleanNote = sanitizeAscii(params.transferNote).slice(0, 50);
  const bankInfo = tlv('00', params.bankBin) + tlv('01', params.accountNumber);
  const merchantAccountInfo = tlv('00', 'A000000727') + tlv('01', bankInfo) + tlv('02', 'QRIBFTTA');

  let additionalData = '';
  if (params.referenceLabel) additionalData += tlv('05', params.referenceLabel);
  if (params.consumerLabel) additionalData += tlv('06', params.consumerLabel);
  additionalData += tlv('08', cleanNote);

  const body =
    tlv('00', '01') +
    tlv('01', '12') +
    tlv('38', merchantAccountInfo) +
    tlv('53', '704') +
    tlv('54', String(Math.round(params.amount))) +
    tlv('58', 'VN') +
    tlv('62', additionalData) +
    '6304';

  return body + crc16Ccitt(body);
}

export async function generatePaymentQR(params: {
  method: PaymentMethod;
  orderCode: string;
  amount: number;
  transferNote: string;
}): Promise<{
  payload: string;
  qrDataUrl: string;
  bankConfig: QRBankConfig;
}> {
  const bankConfig = getQRBankConfig(params.method);
  const payload = buildVietQRPayload({
    bankBin: bankConfig.bankBin,
    accountNumber: bankConfig.accountNumber,
    amount: params.amount,
    transferNote: params.transferNote,
    referenceLabel: bankConfig.referenceLabel,
    consumerLabel: bankConfig.consumerLabel,
  });

  const qrDataUrl = await QRCode.toDataURL(payload, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#111827',
      light: '#FFFFFF',
    },
  });

  return { payload, qrDataUrl, bankConfig };
}
