import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

export interface ExtractedCVContent {
  text: string;
  fileName: string;
  mimeType: string;
  inlineBase64?: string;
}

const UPLOAD_ROOT = path.resolve(__dirname, '..', '..', process.env.UPLOAD_DIR || 'uploads');
const MAX_CV_TEXT_LENGTH = 12000;

/**
 * Strip unnecessary sensitive PII (phone numbers, email addresses, ID card digits)
 * before transmitting CV or profile content to an external AI provider.
 */
export function redactSensitivePII(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[email-đã-ẩn]')
    .replace(/(\+?84|0)(?:\s|\.)?(?:3|5|7|8|9|2\d)(?:[\s.-]?\d){7,9}/g, '[số-điện-thoại-đã-ẩn]')
    .replace(/\b\d{9,12}\b/g, (match) => (match.length === 9 || match.length === 12 ? '[số-định-danh-đã-ẩn]' : match))
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .trim();
}

/**
 * Safely extract plain text from a CV buffer (PDF, DOCX, or fallback image/PDF inline payload).
 */
export async function extractCVFromBuffer(
  buffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<ExtractedCVContent> {
  const safeName = path.basename(fileName || 'cv');
  const ext = path.extname(safeName).toLowerCase();

  let extracted = '';
  let inlineBase64: string | undefined;

  if (ext === '.pdf' || mimeType === 'application/pdf') {
    try {
      const data = await pdfParse(buffer);
      extracted = (data?.text || '').trim();
    } catch {
      extracted = '';
    }

    // Scanned/image-only PDF fallback for multimodal providers
    if (extracted.length < 40) {
      inlineBase64 = buffer.toString('base64');
    }
  } else if (
    ext === '.docx' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    extracted = (result?.value || '').trim();
  } else if (ext === '.doc' || mimeType === 'application/msword') {
    // Legacy binary .doc has limited plain-text extraction; read printable UTF-8/ASCII chunks safely
    extracted = buffer
      .toString('utf8')
      .replace(/[^\p{L}\p{N}\s.,:;!?@#%&*()+\-_/\\'"\n]/gu, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  } else if (['.jpg', '.jpeg', '.png'].includes(ext) || mimeType.startsWith('image/')) {
    inlineBase64 = buffer.toString('base64');
  } else {
    throw new Error('Định dạng CV không được hỗ trợ. Chỉ chấp nhận PDF, DOC, DOCX, PNG, JPG.');
  }

  const sanitized = redactSensitivePII(extracted).slice(0, MAX_CV_TEXT_LENGTH);

  return {
    text: sanitized,
    fileName: safeName,
    mimeType,
    inlineBase64,
  };
}

/**
 * Resolve and read a stored CV under UPLOAD_ROOT read-only (blocks path traversal).
 */
export async function extractCVFromStoredUrl(cvUrl: string): Promise<ExtractedCVContent | null> {
  if (!cvUrl) return null;
  const cleanedRel = cvUrl.replace(/^\/+uploads\/?/i, '').replace(/^\/+/, '');
  const resolved = path.resolve(UPLOAD_ROOT, cleanedRel);

  if (!resolved.startsWith(UPLOAD_ROOT + path.sep) && resolved !== UPLOAD_ROOT) {
    throw new Error('Đường dẫn file CV không hợp lệ.');
  }

  if (!fs.existsSync(resolved)) {
    return null;
  }

  const buffer = await fs.promises.readFile(resolved);
  const ext = path.extname(resolved).toLowerCase();
  const mimeMap: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.doc': 'application/msword',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
  };

  return extractCVFromBuffer(buffer, path.basename(resolved), mimeMap[ext] || 'application/octet-stream');
}
