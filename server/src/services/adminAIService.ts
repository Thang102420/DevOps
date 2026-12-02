import { db } from '../config/database';
import { AIError, aiService } from './aiService';
import { AdminAIModel, AdminAIAnalysisType, ParsedAdminAIAnalysis } from '../models/AdminAIModel';
import { AnalyticsModel } from '../models/Analytics';
import { JobModel } from '../models/Job';
import { ProfileModel } from '../models/Profile';
import { extractCVFromStoredUrl, redactSensitivePII } from '../utils/cvParser';

export interface DuplicateJobMatch {
  id: string;
  title: string;
  company_name: string;
  status: string;
  similarityScore: number;
  sameCompany: boolean;
  created_at: string;
}

export interface JobRuleFlag {
  code: string;
  severity: 'high' | 'medium' | 'low';
  label: string;
  detail: string;
}

export interface AdminJobModerationResult {
  jobId: string;
  completenessScore: number;
  trustScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  recommendedDecision: 'approve' | 'reject' | 'review';
  summary: string;
  reasons: string[];
  fraudSignals: string[];
  policyViolations: string[];
  duplicateAssessment: string;
  improvementSuggestions: string[];
  duplicates: DuplicateJobMatch[];
  riskFlags: JobRuleFlag[];
  companyStats: {
    company_name: string;
    total_jobs: number;
    approved_jobs: number;
    rejected_jobs: number;
    pending_jobs: number;
    is_premium: boolean;
  };
  aiMode: 'llm' | 'fallback_rules';
  aiWarning?: string | null;
  disclaimer: string;
}

export interface AdminCandidateAuditResult {
  userId: string;
  candidateLabel: string;
  completenessScore: number;
  anomalyRiskLevel: 'low' | 'medium' | 'high';
  recommendation: 'valid' | 'needs_supplement' | 'manual_verify';
  summary: string;
  extractedSkills: string[];
  extractedExperience: string[];
  extractedEducation: string[];
  missingInfo: string[];
  anomalyFlags: string[];
  duplicateSignals: {
    sharedPhoneAccounts: number;
    applicationsLast24h: number;
    totalApplications: number;
    rejectedApplications: number;
    rejectionRatePct: number;
    storedResumesCount: number;
  };
  adminReviewNotes: string[];
  ethicsNotice: string;
  aiMode: 'llm' | 'fallback_rules';
  aiWarning?: string | null;
}

export interface AdminAlertItem {
  id: string;
  category: 'pending_overdue' | 'anomalous_job' | 'employer_violations' | 'activity_anomaly' | 'payment_queue';
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  reason: string;
  count: number;
  evidence: string[];
  actionLabel: string;
  actionPath: string;
}

export interface AdminAlertsReport {
  generatedAt: string;
  totalAlerts: number;
  criticalCount: number;
  highCount: number;
  alerts: AdminAlertItem[];
  executiveSummary: string;
  prioritizedTasks: Array<{
    priority: number;
    task: string;
    reason: string;
    targetPath: string;
  }>;
  aiMode: 'llm' | 'fallback_rules';
  aiWarning?: string | null;
}

export interface AdminAnalyticsInsightResult {
  periodLabel: string;
  comparisonLabel: string;
  headline: string;
  recruitmentTrends: string[];
  jobQualityAnalysis: {
    summary: string;
    totalJobs: number;
    approvedRatePct: number;
    rejectedRatePct: number;
    salaryTransparencyPct: number;
    detailedDescriptionPct: number;
    expiredJobsCount: number;
  };
  applicationInsights: {
    summary: string;
    totalApplications: number;
    cvCoveragePct: number;
    interviewOrAcceptedRatePct: number;
  };
  periodComparison: {
    currentLabel: string;
    previousLabel: string;
    metrics: Array<{
      metric: string;
      current: number;
      previous: number;
      changePct: number;
    }>;
    commentary: string;
  };
  recommendations: string[];
  riskWatches: string[];
  aiMode: 'llm' | 'fallback_rules';
  aiWarning?: string | null;
}

const SCAM_PATTERNS: Array<{ pattern: RegExp; label: string; detail: string; severity: 'high' | 'medium' }> = [
  {
    pattern: /(đặt\s*cọc|nộp\s*phí|thu\s*phí|phí\s*hồ\s*sơ|phí\s*giữ\s*chỗ|nạp\s*tiền|chuyển\s*khoản\s*trước|đóng\s*tiền)/i,
    label: 'Dấu hiệu yêu cầu đóng phí / đặt cọc',
    detail: 'Nội dung chứa từ khóa liên quan đến thu phí, đặt cọc hoặc chuyển khoản trước từ ứng viên.',
    severity: 'high',
  },
  {
    pattern: /(việc\s*nhẹ\s*lương\s*cao|hoa\s*hồng\s*100%|cam\s*kết\s*thu\s*nhập|thu\s*nhập\s*khủng|không\s*làm\s*vẫn\s*có\s*tiền)/i,
    label: 'Cam kết thu nhập bất thường',
    detail: 'Cụm từ quảng cáo thu nhập phi thực tế thường gặp trong tin tuyển dụng kém tin cậy.',
    severity: 'high',
  },
  {
    pattern: /(cung\s*cấp\s*otp|mã\s*otp|cmnd\s*2\s*mặt|cccd\s*mặt\s*trước|tài\s*khoản\s*ngân\s*hàng\s*để\s*kích\s*hoạt|telegram\s*@)/i,
    label: 'Dấu hiệu thu thập thông tin nhạy cảm / kênh ẩn danh',
    detail: 'Yêu cầu cung cấp OTP, giấy tờ tùy thân hoặc dẫn sang Telegram ẩn danh.',
    severity: 'high',
  },
  {
    pattern: /(chỉ\s*tuyển\s*nữ|chỉ\s*tuyển\s*nam|ngoại\s*hình\s*ưa\s*nhìn|dưới\s*2[0-5]\s*tuổi|không\s*tuyển\s*người\s*miền)/i,
    label: 'Ngôn từ có nguy cơ phân biệt đối xử',
    detail: 'Nội dung đề cập tiêu chí giới tính, độ tuổi hoặc vùng miền không liên quan năng lực chuyên môn.',
    severity: 'medium',
  },
];

const STOP_WORDS = new Set([
  'và', 'hoặc', 'là', 'của', 'cho', 'với', 'các', 'những', 'tại', 'trong', 'theo', 'về', 'được', 'làm', 'việc',
  'tuyển', 'dụng', 'nhân', 'viên', 'cần', 'có', 'kinh', 'nghiệm', 'tìm', 'kiếm', 'trên', 'hệ', 'thống', 'hiện',
  'bao', 'nhiêu', 'nào', 'nhất', 'tình', 'hình', 'báo', 'cáo', 'thống', 'kê', 'gồm', 'hãy', 'giúp', 'tôi', 'admin',
]);

function safeParseJson<T>(raw: any, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw !== 'string') return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function tokenizeText(input: string): Set<string> {
  const cleaned = (input || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
  return new Set(cleaned);
}

function calcJaccardSimilarity(a: string, b: string): number {
  const normA = (a || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const normB = (b || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normA || !normB) return 0;
  if (normA === normB) return 100;

  const setA = tokenizeText(normA);
  const setB = tokenizeText(normB);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union > 0 ? Math.round((intersection / union) * 100) : 0;
}

function calcGrowthPct(current: number, previous: number): number {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function evaluateJobDeterministic(job: any, companyStats: any, dupCount: number): {
  completenessScore: number;
  ruleTrustScore: number;
  riskFlags: JobRuleFlag[];
  missingElements: string[];
} {
  let completeness = 100;
  let trust = 100;
  const riskFlags: JobRuleFlag[] = [];
  const missingElements: string[] = [];

  const title = (job.title || '').trim();
  const description = (job.description || '').trim();
  const requirements = (job.requirements || '').trim();
  const location = (job.location || '').trim();
  const salaryMin = Number(job.salary_min || 0);
  const salaryMax = Number(job.salary_max || 0);
  const combinedText = `${title}\n${description}\n${requirements}`;

  if (title.length < 10) {
    completeness -= 15;
    trust -= 10;
    missingElements.push('Tiêu đề công việc quá ngắn (< 10 ký tự)');
  }
  if (description.length < 80) {
    completeness -= 25;
    trust -= 15;
    missingElements.push('Mô tả công việc còn sơ sài (< 80 ký tự)');
    riskFlags.push({
      code: 'SHORT_DESCRIPTION',
      severity: 'medium',
      label: 'Mô tả công việc thiếu chi tiết',
      detail: `Độ dài mô tả hiện tại chỉ có ${description.length} ký tự.`,
    });
  } else if (description.length < 150) {
    completeness -= 10;
    missingElements.push('Mô tả công việc nên bổ sung thêm trách nhiệm & phúc lợi cụ thể');
  }

  if (requirements.length < 50) {
    completeness -= 20;
    missingElements.push('Thiếu yêu cầu năng lực / kỹ năng ứng viên chi tiết');
  }
  if (!location) {
    completeness -= 10;
    missingElements.push('Chưa ghi rõ địa điểm làm việc');
  }

  if (salaryMin <= 0 && salaryMax <= 0) {
    completeness -= 10;
    missingElements.push('Chưa công khai mức lương tham khảo');
  } else if (salaryMin > 0 && salaryMax > 0 && salaryMin > salaryMax) {
    completeness -= 15;
    trust -= 20;
    riskFlags.push({
      code: 'INVALID_SALARY_RANGE',
      severity: 'high',
      label: 'Khoảng lương không hợp lệ',
      detail: `Lương tối thiểu (${salaryMin.toLocaleString('vi-VN')}đ) lớn hơn lương tối đa (${salaryMax.toLocaleString('vi-VN')}đ).`,
    });
  } else if (
    salaryMax > 200_000_000 ||
    (job.level === 'intern' && salaryMax >= 45_000_000) ||
    (job.level === 'junior' && salaryMax >= 90_000_000)
  ) {
    trust -= 25;
    riskFlags.push({
      code: 'ANOMALOUS_SALARY',
      severity: 'high',
      label: 'Mức lương bất thường so với cấp bậc',
      detail: `Cấp bậc "${job.level}" nhưng mức lương trần lên tới ${salaryMax.toLocaleString('vi-VN')} VNĐ.`,
    });
  }

  if (job.deadline) {
    const deadlineDate = new Date(job.deadline);
    if (!Number.isNaN(deadlineDate.getTime()) && deadlineDate.getTime() < Date.now() - 86_400_000) {
      completeness -= 10;
      trust -= 10;
      riskFlags.push({
        code: 'EXPIRED_DEADLINE',
        severity: 'medium',
        label: 'Hạn nộp hồ sơ đã qua',
        detail: `Hạn ứng tuyển (${String(job.deadline).slice(0, 10)}) đã nằm trong quá khứ.`,
      });
    }
  }

  for (const rule of SCAM_PATTERNS) {
    if (rule.pattern.test(combinedText)) {
      trust -= rule.severity === 'high' ? 35 : 18;
      riskFlags.push({
        code: 'POLICY_OR_SCAM_KEYWORD',
        severity: rule.severity,
        label: rule.label,
        detail: rule.detail,
      });
    }
  }

  if (dupCount > 0) {
    trust -= Math.min(30, dupCount * 15);
    riskFlags.push({
      code: 'DUPLICATE_POSTING',
      severity: dupCount >= 2 ? 'high' : 'medium',
      label: `Phát hiện ${dupCount} tin tuyển dụng tương tự / trùng lặp`,
      detail: 'Cần đối chiếu với các tin đã đăng gần đây để tránh spam tin trên sàn.',
    });
  }

  const rejectedJobs = Number(companyStats?.rejected_jobs || 0);
  const totalJobs = Number(companyStats?.total_jobs || 0);
  if (rejectedJobs >= 3 || (totalJobs >= 4 && rejectedJobs / totalJobs >= 0.4)) {
    trust -= 20;
    riskFlags.push({
      code: 'EMPLOYER_REJECTION_HISTORY',
      severity: 'high',
      label: 'Nhà tuyển dụng có tiền sử nhiều tin bị từ chối',
      detail: `Doanh nghiệp này đã có ${rejectedJobs}/${totalJobs} tin tuyển dụng bị từ chối trước đó.`,
    });
  }

  return {
    completenessScore: Math.max(0, Math.min(100, Math.round(completeness))),
    ruleTrustScore: Math.max(0, Math.min(100, Math.round(trust))),
    riskFlags,
    missingElements,
  };
}

export const adminAIService = {
  /**
   * Instant deterministic precheck for pending jobs list (zero LLM cost).
   */
  async precheckPendingJobs(jobIds: string[]): Promise<
    Record<
      string,
      {
        riskLevel: 'low' | 'medium' | 'high';
        completenessScore: number;
        trustScore: number;
        duplicateCount: number;
        flagCount: number;
        topReason: string;
        recommendedDecision: 'approve' | 'reject' | 'review';
      }
    >
  > {
    const cleanIds = Array.from(new Set((jobIds || []).filter(Boolean))).slice(0, 25);
    if (cleanIds.length === 0) return {};

    const placeholders = cleanIds.map(() => '?').join(',');
    const jobs = await db.all<any>(
      `SELECT j.id, j.company_id, j.category_id, j.title, j.description, j.requirements,
              j.salary_min, j.salary_max, j.location, j.level, j.deadline,
              c.company_name,
              (SELECT COUNT(*) FROM dbo.jobs j2 WHERE j2.company_id = j.company_id) AS company_total_jobs,
              (SELECT COUNT(*) FROM dbo.jobs j2 WHERE j2.company_id = j.company_id AND j2.status = 'rejected') AS company_rejected_jobs,
              (SELECT COUNT(*) FROM dbo.jobs j2 WHERE j2.id <> j.id AND j2.company_id = j.company_id AND LOWER(j2.title) = LOWER(j.title)) AS exact_company_dups
       FROM dbo.jobs j
       LEFT JOIN dbo.companies c ON j.company_id = c.id
       WHERE j.id IN (${placeholders})`,
      cleanIds
    );

    const output: Record<string, any> = {};
    for (const job of jobs) {
      const dupCount = Number(job.exact_company_dups || 0);
      const evalRes = evaluateJobDeterministic(
        job,
        { total_jobs: job.company_total_jobs, rejected_jobs: job.company_rejected_jobs },
        dupCount
      );
      const hasHigh = evalRes.riskFlags.some((f) => f.severity === 'high');
      const riskLevel: 'low' | 'medium' | 'high' =
        hasHigh || evalRes.ruleTrustScore < 60
          ? 'high'
          : evalRes.riskFlags.length > 0 || evalRes.completenessScore < 75
          ? 'medium'
          : 'low';

      const recommendedDecision: 'approve' | 'reject' | 'review' =
        evalRes.ruleTrustScore < 55
          ? 'reject'
          : riskLevel === 'low' && evalRes.completenessScore >= 75
          ? 'approve'
          : 'review';

      output[job.id] = {
        riskLevel,
        completenessScore: evalRes.completenessScore,
        trustScore: evalRes.ruleTrustScore,
        duplicateCount: dupCount,
        flagCount: evalRes.riskFlags.length,
        topReason: evalRes.riskFlags[0]?.label || evalRes.missingElements[0] || 'Nội dung đầy đủ, chưa thấy dấu hiệu vi phạm',
        recommendedDecision,
      };
    }

    return output;
  },

  /**
   * 2.1 Admin AI Job Moderation (LLM + SQL duplicate/fraud diagnostics + saved history).
   */
  async moderateJob(jobId: string, adminUserId: string): Promise<{
    analysis: AdminJobModerationResult;
    record: ParsedAdminAIAnalysis<AdminJobModerationResult>;
  }> {
    const job = await JobModel.findById(jobId);
    if (!job) {
      throw new AIError('Không tìm thấy tin tuyển dụng cần kiểm duyệt.', 404);
    }

    const companyStatsRow = await db.get<any>(
      `SELECT COUNT(*) AS total_jobs,
              SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_jobs,
              SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_jobs,
              SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_jobs
       FROM dbo.jobs
       WHERE company_id = ?`,
      [job.company_id]
    );

    const companyStats = {
      company_name: job.company_name || 'Doanh nghiệp',
      total_jobs: Number(companyStatsRow?.total_jobs || 0),
      approved_jobs: Number(companyStatsRow?.approved_jobs || 0),
      rejected_jobs: Number(companyStatsRow?.rejected_jobs || 0),
      pending_jobs: Number(companyStatsRow?.pending_jobs || 0),
      is_premium: Boolean(job.company_is_premium),
    };

    const titleTokens = Array.from(tokenizeText(job.title)).sort((a, b) => b.length - a.length);
    const primaryKeyword = titleTokens[0] || job.title.slice(0, 20);

    const candidateJobs = await db.all<any>(
      `SELECT TOP 40 j.id, j.title, j.company_id, j.status, j.description, j.created_at, c.company_name
       FROM dbo.jobs j
       LEFT JOIN dbo.companies c ON j.company_id = c.id
       WHERE j.id <> ?
         AND (j.company_id = ? OR j.category_id = ? OR j.title LIKE ?)
       ORDER BY CASE WHEN j.company_id = ? THEN 0 ELSE 1 END, j.created_at DESC`,
      [job.id, job.company_id, job.category_id || '', `%${primaryKeyword}%`, job.company_id]
    );

    const duplicates: DuplicateJobMatch[] = candidateJobs
      .map((cand) => {
        const titleSim = calcJaccardSimilarity(job.title, cand.title);
        const bodySim = calcJaccardSimilarity(job.description || '', cand.description || '');
        const score = Math.round(titleSim * 0.65 + bodySim * 0.35);
        return {
          id: cand.id,
          title: cand.title,
          company_name: cand.company_name || 'Doanh nghiệp khác',
          status: cand.status,
          similarityScore: titleSim === 100 ? 100 : score,
          sameCompany: cand.company_id === job.company_id,
          created_at: cand.created_at,
        };
      })
      .filter((d) => d.similarityScore >= 55 || (d.sameCompany && d.similarityScore >= 45))
      .sort((a, b) => b.similarityScore - a.similarityScore)
      .slice(0, 5);

    const det = evaluateJobDeterministic(job, companyStats, duplicates.length);
    const cfgStatus = aiService.getConfigStatus();

    let aiMode: 'llm' | 'fallback_rules' = 'llm';
    let aiWarning: string | null = null;
    let llmOutput: any = null;

    const systemPrompt = [
      'Bạn là Chuyên gia AI Hỗ trợ Kiểm duyệt Tin Tuyển Dụng cho Quản trị viên của nền tảng Timviec.',
      'Nhiệm vụ: phân tích nội dung tin tuyển dụng, đối chiếu dữ liệu lịch sử công ty và danh sách tin trùng lặp từ SQL Server để ĐỀ XUẤT quyết định cho QTV.',
      'LƯU Ý BẮT BUỘC:',
      '1. AI CHỈ ĐỀ XUẤT, không tự quyết định thay QTV.',
      '2. Đánh giá dựa trên bằng chứng thực tế trong tin và tín hiệu SQL (không suy diễn cảm tính).',
      '3. Trả về JSON hợp lệ hoàn toàn bằng tiếng Việt theo schema:',
      '{',
      '  "completenessScore": number (0-100),',
      '  "trustScore": number (0-100),',
      '  "riskLevel": "low" | "medium" | "high",',
      '  "recommendedDecision": "approve" | "reject" | "review",',
      '  "summary": "string (tóm tắt đánh giá 2-3 câu rõ ràng)",',
      '  "reasons": ["string (các lý do chính dẫn đến đề xuất)"],',
      '  "fraudSignals": ["string (dấu hiệu lừa đảo/thu phí/mập mờ nếu có, hoặc mảng rỗng [])"],',
      '  "policyViolations": ["string (vi phạm chuẩn mực tin đăng / phân biệt đối xử nếu có, hoặc [])"],',
      '  "duplicateAssessment": "string (nhận định cụ thể về khả năng trùng lặp/spam)",',
      '  "improvementSuggestions": ["string (gợi ý chỉnh sửa tin nếu cần)"]',
      '}',
    ].join('\n');

    const userPrompt = JSON.stringify({
      job: {
        id: job.id,
        title: job.title,
        category: job.category_name,
        level: job.level,
        job_type: job.job_type,
        location: job.location,
        salary_min: job.salary_min,
        salary_max: job.salary_max,
        deadline: job.deadline,
        status: job.status,
        description: (job.description || '').slice(0, 3500),
        requirements: (job.requirements || '').slice(0, 2500),
      },
      companyProfile: {
        ...companyStats,
        hasWebsite: Boolean(job.company_website),
        hasDescription: Boolean(job.company_description && job.company_description.length > 30),
        industry: job.company_industry,
        size: job.company_size,
      },
      sqlDetectedDuplicates: duplicates,
      deterministicSignals: det,
    });

    try {
      llmOutput = await aiService.generateJson<any>({
        systemPrompt,
        userPrompt,
        temperature: 0.15,
        maxOutputTokens: 2000,
      });
    } catch (err: any) {
      aiMode = 'fallback_rules';
      aiWarning = err instanceof AIError ? err.message : 'Dịch vụ AI LLM không phản hồi, đang sử dụng bộ quy tắc kiểm duyệt & đối chiếu SQL Server.';
    }

    const fallbackDecision: 'approve' | 'reject' | 'review' =
      det.ruleTrustScore < 55 || det.riskFlags.some((f) => f.severity === 'high' && f.code === 'POLICY_OR_SCAM_KEYWORD')
        ? 'reject'
        : det.riskFlags.length === 0 && det.completenessScore >= 75 && duplicates.length === 0
        ? 'approve'
        : 'review';

    const fallbackReasons = [
      ...det.riskFlags.map((f) => `${f.label}: ${f.detail}`),
      ...det.missingElements,
    ];
    if (fallbackReasons.length === 0) {
      fallbackReasons.push('Tin có mô tả, yêu cầu, địa điểm và mức lương hợp lệ; chưa phát hiện tin trùng hoặc từ khóa rủi ro.');
    }

    const normalized: AdminJobModerationResult = {
      jobId: job.id,
      completenessScore: Math.max(0, Math.min(100, Math.round(Number(llmOutput?.completenessScore ?? det.completenessScore)))),
      trustScore: Math.max(0, Math.min(100, Math.round(Number(llmOutput?.trustScore ?? det.ruleTrustScore)))),
      riskLevel: ['low', 'medium', 'high'].includes(llmOutput?.riskLevel)
        ? llmOutput.riskLevel
        : det.ruleTrustScore < 60
        ? 'high'
        : det.riskFlags.length > 0
        ? 'medium'
        : 'low',
      recommendedDecision: ['approve', 'reject', 'review'].includes(llmOutput?.recommendedDecision)
        ? llmOutput.recommendedDecision
        : fallbackDecision,
      summary:
        llmOutput?.summary ||
        (fallbackDecision === 'approve'
          ? `Tin "${job.title}" đạt mức độ đầy đủ ${det.completenessScore}/100 và độ tin cậy ${det.ruleTrustScore}/100 từ đối chiếu SQL Server. Đủ điều kiện để QTV xem xét phê duyệt.`
          : `Phát hiện ${det.riskFlags.length} dấu hiệu cần lưu ý và ${duplicates.length} tin tương tự trong hệ thống. Khuyến nghị QTV kiểm tra kỹ trước khi duyệt.`),
      reasons: Array.isArray(llmOutput?.reasons) && llmOutput.reasons.length > 0 ? llmOutput.reasons : fallbackReasons,
      fraudSignals: Array.isArray(llmOutput?.fraudSignals)
        ? llmOutput.fraudSignals
        : det.riskFlags.filter((f) => f.severity === 'high').map((f) => `${f.label}: ${f.detail}`),
      policyViolations: Array.isArray(llmOutput?.policyViolations) ? llmOutput.policyViolations : [],
      duplicateAssessment:
        llmOutput?.duplicateAssessment ||
        (duplicates.length > 0
          ? `Tìm thấy ${duplicates.length} tin có độ tương đồng từ ${duplicates[0].similarityScore}% trở lên (gần nhất: "${duplicates[0].title}").`
          : 'Không phát hiện tin đăng trùng lặp đáng kể trong cơ sở dữ liệu.'),
      improvementSuggestions:
        Array.isArray(llmOutput?.improvementSuggestions) && llmOutput.improvementSuggestions.length > 0
          ? llmOutput.improvementSuggestions
          : det.missingElements,
      duplicates,
      riskFlags: det.riskFlags,
      companyStats,
      aiMode,
      aiWarning,
      disclaimer: 'AI chỉ phân tích và đề xuất. Quản trị viên giữ toàn quyền phê duyệt hoặc từ chối tin tuyển dụng.',
    };

    const record = await AdminAIModel.create<AdminJobModerationResult>({
      analysis_type: 'job_moderation',
      target_type: 'job',
      target_id: job.id,
      target_label: job.title,
      performed_by: adminUserId,
      ai_mode: aiMode,
      provider: cfgStatus.provider,
      model: cfgStatus.model,
      score: normalized.trustScore,
      recommendation: normalized.recommendedDecision,
      summary: normalized.summary,
      result: normalized,
      outcome_status: job.status === 'pending' ? 'pending_decision' : `current_${job.status}`,
    });

    return { analysis: normalized, record };
  },

  /**
   * 2.2 Admin AI Candidate Profile & CV Audit (Bias-free, PII-redacted, no auto-reject).
   */
  async auditCandidate(candidateUserId: string, adminUserId: string): Promise<{
    audit: AdminCandidateAuditResult;
    record: ParsedAdminAIAnalysis<AdminCandidateAuditResult>;
  }> {
    const user = await db.get<any>('SELECT id, email, role, status, created_at FROM dbo.users WHERE id = ?', [candidateUserId]);
    if (!user) {
      throw new AIError('Không tìm thấy tài khoản ứng viên.', 404);
    }
    if (user.role !== 'candidate') {
      throw new AIError('Chỉ hỗ trợ kiểm duyệt hồ sơ/CV đối với tài khoản Ứng viên.', 400);
    }

    const [profile, resumes, appStatsRow, recentApps] = await Promise.all([
      ProfileModel.findByUserId(candidateUserId),
      db.all<any>(
        `SELECT TOP 5 id, file_name, file_type, parsed_text, metadata, created_at
         FROM dbo.candidate_resumes
         WHERE candidate_id = ?
         ORDER BY created_at DESC`,
        [candidateUserId]
      ),
      db.get<any>(
        `SELECT COUNT(*) AS total_apps,
                SUM(CASE WHEN applied_at >= DATEADD(HOUR, -24, SYSUTCDATETIME()) THEN 1 ELSE 0 END) AS apps_24h,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_apps,
                SUM(CASE WHEN status = 'accepted' OR status = 'interview' THEN 1 ELSE 0 END) AS advanced_apps
         FROM dbo.applications
         WHERE candidate_id = ?`,
        [candidateUserId]
      ),
      db.all<any>(
        `SELECT TOP 8 a.id, a.status, a.applied_at, a.cv_file, a.cover_letter, j.title AS job_title, c.company_name
         FROM dbo.applications a
         LEFT JOIN dbo.jobs j ON a.job_id = j.id
         LEFT JOIN dbo.companies c ON j.company_id = c.id
         WHERE a.candidate_id = ?
         ORDER BY a.applied_at DESC`,
        [candidateUserId]
      ),
    ]);

    let sharedPhoneAccounts = 0;
    if (profile?.phone && profile.phone.trim()) {
      const dupPhoneRow = await db.get<{ cnt: number }>(
        `SELECT COUNT(*) AS cnt FROM dbo.profiles WHERE phone = ? AND user_id <> ?`,
        [profile.phone.trim(), candidateUserId]
      );
      sharedPhoneAccounts = Number(dupPhoneRow?.cnt || 0);
    }

    let extractedFileCvText = '';
    const candidateCvPath = profile?.cv_url || recentApps.find((a) => a.cv_file)?.cv_file;
    if (candidateCvPath) {
      const parsedFile = await extractCVFromStoredUrl(candidateCvPath).catch(() => null);
      if (parsedFile?.text) {
        extractedFileCvText = parsedFile.text;
      }
    }

    const profileSkills = safeParseJson<string[]>(profile?.skills, []);
    const profileExp = safeParseJson<any[]>(profile?.experience, []);

    // Collect skills & text from candidate_resumes
    const resumeSkillsSet = new Set<string>(profileSkills.filter(Boolean));
    const resumeTexts: string[] = [];
    const resumeEducationSet = new Set<string>();
    if (profile?.education || profile?.major) {
      resumeEducationSet.add([profile?.education, profile?.major].filter(Boolean).join(' - '));
    }

    for (const r of resumes) {
      const meta = safeParseJson<any>(r.metadata, {});
      if (Array.isArray(meta?.skills)) {
        meta.skills.forEach((s: string) => s && resumeSkillsSet.add(s));
      }
      if (meta?.education || meta?.major) {
        resumeEducationSet.add([meta.education, meta.major].filter(Boolean).join(' - '));
      }
      if (r.parsed_text) {
        resumeTexts.push(redactSensitivePII(r.parsed_text).slice(0, 1800));
      }
    }

    const totalApps = Number(appStatsRow?.total_apps || 0);
    const apps24h = Number(appStatsRow?.apps_24h || 0);
    const rejectedApps = Number(appStatsRow?.rejected_apps || 0);
    const rejectionRatePct = totalApps > 0 ? Math.round((rejectedApps / totalApps) * 100) : 0;

    // Missing fields & completeness audit
    const missingInfo: string[] = [];
    let completeness = 100;
    const hasCv = Boolean(profile?.cv_url || resumes.length > 0 || extractedFileCvText);
    if (!hasCv) {
      completeness -= 25;
      missingInfo.push('Chưa có tệp CV hoặc bản CV nào trong hồ sơ');
    }
    if (resumeSkillsSet.size === 0) {
      completeness -= 20;
      missingInfo.push('Chưa khai báo danh sách kỹ năng chuyên môn');
    }
    if (profileExp.length === 0 && !extractedFileCvText && resumeTexts.length === 0) {
      completeness -= 20;
      missingInfo.push('Chưa có kinh nghiệm làm việc / mô tả dự án');
    }
    if (resumeEducationSet.size === 0) {
      completeness -= 15;
      missingInfo.push('Thiếu thông tin học vấn / chuyên ngành');
    }
    if (!profile?.bio || profile.bio.trim().length < 25) {
      completeness -= 10;
      missingInfo.push('Phần giới thiệu bản thân còn ngắn hoặc bỏ trống');
    }
    if (!profile?.location) {
      completeness -= 5;
      missingInfo.push('Chưa cập nhật địa điểm làm việc mong muốn');
    }
    if (!profile?.phone) {
      completeness -= 5;
      missingInfo.push('Chưa cập nhật số điện thoại liên hệ');
    }
    completeness = Math.max(0, completeness);

    // Anomaly / duplicate checks (strictly operational, NO demographic checks)
    const anomalyFlags: string[] = [];
    if (sharedPhoneAccounts > 0) {
      anomalyFlags.push(`Số điện thoại trùng lặp với ${sharedPhoneAccounts} tài khoản khác trong hệ thống.`);
    }
    if (apps24h >= 10) {
      anomalyFlags.push(`Hoạt động nộp đơn dày đặc bất thường: ${apps24h} lượt ứng tuyển trong 24 giờ qua.`);
    }
    if (totalApps >= 5 && rejectionRatePct >= 75) {
      anomalyFlags.push(`Tỷ lệ đơn bị từ chối cao (${rejectedApps}/${totalApps} đơn, ${rejectionRatePct}%).`);
    }
    if (/^(test|abc|aaa|123)/i.test((profile?.full_name || '').trim())) {
      anomalyFlags.push('Tên hồ sơ có dạng ký tự thử nghiệm hoặc thiếu nghiêm túc.');
    }

    const expSummaries = profileExp
      .map((e) => [e?.position, e?.company, e?.from || e?.to ? `(${e.from || '?'} - ${e.to || 'nay'})` : ''].filter(Boolean).join(' '))
      .filter(Boolean);

    const cfgStatus = aiService.getConfigStatus();
    let aiMode: 'llm' | 'fallback_rules' = 'llm';
    let aiWarning: string | null = null;
    let llmOut: any = null;

    const systemPrompt = [
      'Bạn là Trợ lý AI Kiểm duyệt Chất lượng Hồ sơ & CV Ứng viên dành cho Quản trị viên Timviec.',
      'NGUYÊN TẮC ĐẠO ĐỨC & BẢO MẬT TUYỆT ĐỐI:',
      '1. Dữ liệu gửi vào đã ẩn PII nhạy cảm. CHỈ đánh giá tính đầy đủ chuyên môn (kỹ năng, kinh nghiệm, học vấn) và các bất thường vận hành (thiếu CV, trùng lặp SĐT, spam đơn).',
      '2. TUYỆT ĐỐI KHÔNG tự động loại ứng viên, KHÔNG đánh giá hoặc suy đoán dựa trên tuổi tác, giới tính, vùng miền, dân tộc, tôn giáo, tình trạng hôn nhân hay sức khỏe.',
      '3. Trường recommendation CHỈ được nhận 1 trong 3 giá trị: "valid" | "needs_supplement" | "manual_verify".',
      'Trả về JSON hợp lệ hoàn toàn bằng tiếng Việt theo schema:',
      '{',
      '  "completenessScore": number (0-100),',
      '  "anomalyRiskLevel": "low" | "medium" | "high",',
      '  "recommendation": "valid" | "needs_supplement" | "manual_verify",',
      '  "summary": "string (báo cáo phân tích tóm tắt cho QTV)",',
      '  "extractedSkills": ["string"],',
      '  "extractedExperience": ["string"],',
      '  "extractedEducation": ["string"],',
      '  "missingInfo": ["string"],',
      '  "anomalyFlags": ["string"],',
      '  "adminReviewNotes": ["string (gợi ý bước kiểm tra/hỗ trợ dành cho QTV)"]',
      '}',
    ].join('\n');

    const safePayload = {
      accountStatus: user.status,
      accountCreatedAt: user.created_at,
      skillsInProfile: Array.from(resumeSkillsSet),
      educationInProfile: Array.from(resumeEducationSet),
      bioRedacted: redactSensitivePII(profile?.bio || '').slice(0, 1000),
      experienceRedacted: profileExp.slice(0, 6).map((e) => ({
        position: e?.position,
        from: e?.from,
        to: e?.to,
        description: redactSensitivePII(e?.description || '').slice(0, 400),
      })),
      resumesParsedRedacted: resumeTexts.slice(0, 2),
      storedFileCvTextRedacted: redactSensitivePII(extractedFileCvText).slice(0, 2500),
      operationalMetrics: {
        sharedPhoneAccounts,
        totalApplications: totalApps,
        applicationsLast24h: apps24h,
        rejectedApplications: rejectedApps,
        rejectionRatePct,
        storedResumesCount: resumes.length,
        hasCvAttachment: hasCv,
      },
      deterministicMissingInfo: missingInfo,
      deterministicAnomalyFlags: anomalyFlags,
    };

    try {
      llmOut = await aiService.generateJson<any>({
        systemPrompt,
        userPrompt: JSON.stringify(safePayload),
        temperature: 0.15,
        maxOutputTokens: 2000,
      });
    } catch (err: any) {
      aiMode = 'fallback_rules';
      aiWarning = err instanceof AIError ? err.message : 'Dịch vụ AI LLM không phản hồi, đang hiển thị báo cáo trích xuất từ SQL Server & hồ sơ CV.';
    }

    const fallbackRecommendation: 'valid' | 'needs_supplement' | 'manual_verify' =
      anomalyFlags.length > 0
        ? 'manual_verify'
        : completeness < 65
        ? 'needs_supplement'
        : 'valid';

    const fallbackNotes: string[] = [];
    if (anomalyFlags.length > 0) {
      fallbackNotes.push('Kiểm tra thủ công lịch sử hoạt động hoặc xác minh SĐT trùng trước khi có biện pháp tài khoản.');
    }
    if (missingInfo.length > 0) {
      fallbackNotes.push(`Nhắc ứng viên bổ sung ${missingInfo.slice(0, 2).join(', ')} để tăng cơ hội kết nối việc làm.`);
    }
    if (fallbackNotes.length === 0) {
      fallbackNotes.push('Hồ sơ có đầy đủ kỹ năng, thông tin chuyên môn và không ghi nhận bất thường.');
    }

    const audit: AdminCandidateAuditResult = {
      userId: user.id,
      candidateLabel: profile?.full_name || user.email,
      completenessScore: Math.max(0, Math.min(100, Math.round(Number(llmOut?.completenessScore ?? completeness)))),
      anomalyRiskLevel: ['low', 'medium', 'high'].includes(llmOut?.anomalyRiskLevel)
        ? llmOut.anomalyRiskLevel
        : anomalyFlags.length >= 2
        ? 'high'
        : anomalyFlags.length === 1
        ? 'medium'
        : 'low',
      recommendation: ['valid', 'needs_supplement', 'manual_verify'].includes(llmOut?.recommendation)
        ? llmOut.recommendation
        : fallbackRecommendation,
      summary:
        llmOut?.summary ||
        `Hồ sơ đạt độ hoàn thiện ${completeness}/100 với ${resumeSkillsSet.size} kỹ năng, ${resumes.length} bản CV lưu trữ và ${totalApps} lượt ứng tuyển.`,
      extractedSkills:
        Array.isArray(llmOut?.extractedSkills) && llmOut.extractedSkills.length > 0
          ? llmOut.extractedSkills
          : Array.from(resumeSkillsSet),
      extractedExperience:
        Array.isArray(llmOut?.extractedExperience) && llmOut.extractedExperience.length > 0
          ? llmOut.extractedExperience
          : expSummaries,
      extractedEducation:
        Array.isArray(llmOut?.extractedEducation) && llmOut.extractedEducation.length > 0
          ? llmOut.extractedEducation
          : Array.from(resumeEducationSet),
      missingInfo: Array.isArray(llmOut?.missingInfo) && llmOut.missingInfo.length > 0 ? llmOut.missingInfo : missingInfo,
      anomalyFlags:
        Array.isArray(llmOut?.anomalyFlags) && llmOut.anomalyFlags.length > 0 ? llmOut.anomalyFlags : anomalyFlags,
      duplicateSignals: {
        sharedPhoneAccounts,
        applicationsLast24h: apps24h,
        totalApplications: totalApps,
        rejectedApplications: rejectedApps,
        rejectionRatePct,
        storedResumesCount: resumes.length,
      },
      adminReviewNotes:
        Array.isArray(llmOut?.adminReviewNotes) && llmOut.adminReviewNotes.length > 0
          ? llmOut.adminReviewNotes
          : fallbackNotes,
      ethicsNotice:
        'Bảo vệ công bằng ứng viên: AI chỉ phân tích tính đầy đủ CV & bất thường vận hành, không tự động từ chối hoặc đánh giá dựa trên đặc điểm cá nhân nhạy cảm.',
      aiMode,
      aiWarning,
    };

    const record = await AdminAIModel.create<AdminCandidateAuditResult>({
      analysis_type: 'candidate_audit',
      target_type: 'user',
      target_id: user.id,
      target_label: audit.candidateLabel,
      performed_by: adminUserId,
      ai_mode: aiMode,
      provider: cfgStatus.provider,
      model: cfgStatus.model,
      score: audit.completenessScore,
      recommendation: audit.recommendation,
      summary: audit.summary,
      result: audit,
      outcome_status: `user_${user.status}`,
    });

    return { audit, record };
  },

  /**
   * 2.4 Live SQL Server anomaly detection + AI prioritized briefing.
   */
  async collectLiveAlerts(): Promise<AdminAlertItem[]> {
    const [
      pendingStats,
      oldestPendingRows,
      anomalousStats,
      anomalousSamples,
      rejectedCompanyRows,
      spamApplicantRows,
      dupPhoneRow,
      paymentWaitingRow,
    ] = await Promise.all([
      db.get<any>(
        `SELECT COUNT(*) AS over_3d,
                SUM(CASE WHEN created_at < DATEADD(DAY, -7, SYSUTCDATETIME()) THEN 1 ELSE 0 END) AS over_7d
         FROM dbo.jobs
         WHERE status = 'pending' AND created_at < DATEADD(DAY, -3, SYSUTCDATETIME())`
      ),
      db.all<any>(
        `SELECT TOP 4 j.title, c.company_name, DATEDIFF(DAY, j.created_at, SYSUTCDATETIME()) AS days_waiting
         FROM dbo.jobs j
         LEFT JOIN dbo.companies c ON j.company_id = c.id
         WHERE j.status = 'pending' AND j.created_at < DATEADD(DAY, -3, SYSUTCDATETIME())
         ORDER BY j.created_at ASC`
      ),
      db.get<any>(
        `SELECT COUNT(*) AS cnt
         FROM dbo.jobs j
         WHERE j.status IN ('pending', 'approved')
           AND (
             (j.salary_min > j.salary_max AND j.salary_max > 0)
             OR j.salary_max > 200000000
             OR LEN(ISNULL(j.description, '')) < 60
             OR j.description LIKE N'%đặt cọc%'
             OR j.description LIKE N'%thu phí%'
             OR j.description LIKE N'%nạp tiền%'
             OR j.title LIKE N'%việc nhẹ lương cao%'
             OR (j.deadline IS NOT NULL AND LTRIM(RTRIM(j.deadline)) <> '' AND TRY_CONVERT(DATE, LEFT(j.deadline, 10)) < CAST(SYSUTCDATETIME() AS DATE))
           )`
      ),
      db.all<any>(
        `SELECT TOP 4 j.title, j.status, c.company_name
         FROM dbo.jobs j
         LEFT JOIN dbo.companies c ON j.company_id = c.id
         WHERE j.status IN ('pending', 'approved')
           AND (
             (j.salary_min > j.salary_max AND j.salary_max > 0)
             OR j.salary_max > 200000000
             OR LEN(ISNULL(j.description, '')) < 60
             OR j.description LIKE N'%đặt cọc%'
             OR j.description LIKE N'%thu phí%'
             OR j.title LIKE N'%việc nhẹ lương cao%'
             OR (j.deadline IS NOT NULL AND LTRIM(RTRIM(j.deadline)) <> '' AND TRY_CONVERT(DATE, LEFT(j.deadline, 10)) < CAST(SYSUTCDATETIME() AS DATE))
           )
         ORDER BY j.created_at DESC`
      ),
      db.all<any>(
        `SELECT TOP 5 c.id, c.company_name,
                COUNT(*) AS total_jobs,
                SUM(CASE WHEN j.status = 'rejected' THEN 1 ELSE 0 END) AS rejected_count
         FROM dbo.jobs j
         INNER JOIN dbo.companies c ON j.company_id = c.id
         GROUP BY c.id, c.company_name
         HAVING SUM(CASE WHEN j.status = 'rejected' THEN 1 ELSE 0 END) >= 2
         ORDER BY rejected_count DESC, total_jobs DESC`
      ),
      db.all<any>(
        `SELECT TOP 5 a.candidate_id, u.email, COUNT(*) AS apps_24h
         FROM dbo.applications a
         INNER JOIN dbo.users u ON a.candidate_id = u.id
         WHERE a.applied_at >= DATEADD(HOUR, -24, SYSUTCDATETIME())
         GROUP BY a.candidate_id, u.email
         HAVING COUNT(*) >= 8
         ORDER BY apps_24h DESC`
      ),
      db.get<any>(
        `SELECT COUNT(*) AS dup_clusters
         FROM (
           SELECT phone FROM dbo.profiles
           WHERE phone IS NOT NULL AND LTRIM(RTRIM(phone)) <> ''
           GROUP BY phone HAVING COUNT(*) > 1
         ) t`
      ),
      db.get<any>(
        `SELECT COUNT(*) AS waiting_total,
                SUM(CASE WHEN created_at < DATEADD(HOUR, -24, SYSUTCDATETIME()) THEN 1 ELSE 0 END) AS waiting_24h
         FROM dbo.premium_payments
         WHERE status = 'waiting_verification'`
      ),
    ]);

    const alerts: AdminAlertItem[] = [];

    const over3d = Number(pendingStats?.over_3d || 0);
    const over7d = Number(pendingStats?.over_7d || 0);
    if (over3d > 0) {
      alerts.push({
        id: 'alert-pending-overdue',
        category: 'pending_overdue',
        severity: over7d >= 10 || over3d >= 25 ? 'critical' : 'high',
        title: `${over3d.toLocaleString('vi-VN')} tin tuyển dụng chờ duyệt quá 3 ngày`,
        reason: `Có ${over3d} tin trạng thái pending tồn đọng > 3 ngày (trong đó ${over7d} tin quá 7 ngày), làm chậm trải nghiệm nhà tuyển dụng.`,
        count: over3d,
        evidence: oldestPendingRows.map((r) => `${r.title} (${r.company_name || 'DN'} - chờ ${r.days_waiting} ngày)`),
        actionLabel: 'Kiểm duyệt ngay',
        actionPath: '/admin/pending-jobs',
      });
    }

    const anomalousCount = Number(anomalousStats?.cnt || 0);
    if (anomalousCount > 0) {
      alerts.push({
        id: 'alert-anomalous-jobs',
        category: 'anomalous_job',
        severity: anomalousCount >= 20 ? 'high' : 'medium',
        title: `${anomalousCount.toLocaleString('vi-VN')} tin đang mở/chờ duyệt có dấu hiệu bất thường`,
        reason: 'Bao gồm tin sai lệch khoảng lương, mức lương bất thường >200tr, thiếu mô tả, từ khóa nhạy cảm hoặc đã quá hạn nộp hồ sơ.',
        count: anomalousCount,
        evidence: anomalousSamples.map((j) => `${j.title} [${j.status}] - ${j.company_name || 'DN'}`),
        actionLabel: 'Rà soát tin toàn sàn',
        actionPath: '/employer/jobs',
      });
    }

    if (rejectedCompanyRows.length > 0) {
      const topComp = rejectedCompanyRows[0];
      alerts.push({
        id: 'alert-employer-violations',
        category: 'employer_violations',
        severity: Number(topComp.rejected_count) >= 5 ? 'high' : 'medium',
        title: `${rejectedCompanyRows.length} doanh nghiệp có nhiều tin bị từ chối`,
        reason: `Các doanh nghiệp này có từ 2 tin bị từ chối trở lên (cao nhất: ${topComp.company_name} với ${topComp.rejected_count}/${topComp.total_jobs} tin bị từ chối).`,
        count: rejectedCompanyRows.length,
        evidence: rejectedCompanyRows.map((c) => `${c.company_name}: ${c.rejected_count}/${c.total_jobs} tin bị từ chối`),
        actionLabel: 'Kiểm tra doanh nghiệp',
        actionPath: '/admin/companies',
      });
    }

    const dupClusters = Number(dupPhoneRow?.dup_clusters || 0);
    if (spamApplicantRows.length > 0 || dupClusters > 0) {
      const totalAnomalies = spamApplicantRows.length + dupClusters;
      const evidence: string[] = [
        ...spamApplicantRows.map((s) => `Ứng viên ${s.email}: nộp ${s.apps_24h} đơn / 24h`),
      ];
      if (dupClusters > 0) {
        evidence.push(`Phát hiện ${dupClusters} nhóm số điện thoại trùng nhau trên nhiều tài khoản.`);
      }
      alerts.push({
        id: 'alert-activity-anomaly',
        category: 'activity_anomaly',
        severity: spamApplicantRows.length >= 3 ? 'high' : 'medium',
        title: `Phát hiện hoạt động bất thường về hồ sơ & ứng tuyển`,
        reason: `Ghi nhận ${spamApplicantRows.length} tài khoản nộp >= 8 đơn/24h và ${dupClusters} cụm số điện thoại trùng lặp giữa các tài khoản.`,
        count: totalAnomalies,
        evidence,
        actionLabel: 'Kiểm tra người dùng',
        actionPath: '/admin/users?role=candidate',
      });
    }

    const waitingTotal = Number(paymentWaitingRow?.waiting_total || 0);
    if (waitingTotal > 0) {
      const waiting24h = Number(paymentWaitingRow?.waiting_24h || 0);
      alerts.push({
        id: 'alert-payment-queue',
        category: 'payment_queue',
        severity: waiting24h > 0 ? 'high' : 'low',
        title: `${waitingTotal} giao dịch nâng cấp VIP chờ xác minh`,
        reason: `Hiện có ${waitingTotal} yêu cầu thanh toán QR đang chờ QTV đối soát (${waiting24h} đơn quá 24 giờ).`,
        count: waitingTotal,
        evidence: [`Tổng đơn chờ đối soát: ${waitingTotal}`, `Đơn chờ quá 24h: ${waiting24h}`],
        actionLabel: 'Đối soát thanh toán',
        actionPath: '/admin/payments',
      });
    }

    return alerts;
  },

  async getAlertsAndRecommendations(
    adminUserId: string,
    forceRefresh: boolean = false
  ): Promise<AdminAlertsReport> {
    const alerts = await this.collectLiveAlerts();
    const cfgStatus = aiService.getConfigStatus();

    if (!forceRefresh) {
      const cached = await AdminAIModel.findLatestByTarget<AdminAlertsReport>('alerts_briefing', null);
      if (cached) {
        const ageMs = Date.now() - new Date(cached.created_at).getTime();
        const canReuse = ageMs < 6 * 60 * 60 * 1000 && !(cached.ai_mode === 'fallback_rules' && cfgStatus.configured);
        if (canReuse && cached.result?.prioritizedTasks) {
          return {
            ...cached.result,
            generatedAt: cached.created_at,
            alerts,
            totalAlerts: alerts.length,
            criticalCount: alerts.filter((a) => a.severity === 'critical').length,
            highCount: alerts.filter((a) => a.severity === 'high').length,
          };
        }
      }
    }

    let aiMode: 'llm' | 'fallback_rules' = 'llm';
    let aiWarning: string | null = null;
    let llmOut: any = null;

    if (alerts.length > 0) {
      const systemPrompt = [
        'Bạn là Trợ lý AI Điều hành Quản trị viên (Admin Operations Copilot) cho website Timviec.',
        'Dựa trên danh sách cảnh báo THỰC TẾ được truy vấn từ SQL Server bên dưới, hãy tóm tắt tình hình và sắp xếp danh sách công việc QTV nên ưu tiên xử lý trước.',
        'Tuyệt đối chỉ sử dụng số liệu và tên đối tượng có trong LIVE_SQL_ALERTS.',
        'Trả về JSON hợp lệ tiếng Việt:',
        '{',
        '  "executiveSummary": "string (nhận định tổng quan ngắn gọn 2-3 câu)",',
        '  "prioritizedTasks": [',
        '    { "priority": 1, "task": "string", "reason": "string (nêu rõ số liệu thực tế)", "targetPath": "string (lấy từ actionPath)" }',
        '  ]',
        '}',
      ].join('\n');

      try {
        llmOut = await aiService.generateJson<any>({
          systemPrompt,
          userPrompt: JSON.stringify({ LIVE_SQL_ALERTS: alerts }),
          temperature: 0.2,
          maxOutputTokens: 1600,
        });
      } catch (err: any) {
        aiMode = 'fallback_rules';
        aiWarning = err instanceof AIError ? err.message : 'Dịch vụ AI LLM không phản hồi, đang hiển thị xếp hạng ưu tiên từ dữ liệu SQL Server.';
      }
    } else {
      aiMode = cfgStatus.configured ? 'llm' : 'fallback_rules';
    }

    const severityRank: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    const sortedFallbackTasks = [...alerts]
      .sort((a, b) => (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9))
      .map((a, idx) => ({
        priority: idx + 1,
        task: `${a.actionLabel}: ${a.title}`,
        reason: a.reason,
        targetPath: a.actionPath,
      }));

    const report: AdminAlertsReport = {
      generatedAt: new Date().toISOString(),
      totalAlerts: alerts.length,
      criticalCount: alerts.filter((a) => a.severity === 'critical').length,
      highCount: alerts.filter((a) => a.severity === 'high').length,
      alerts,
      executiveSummary:
        llmOut?.executiveSummary ||
        (alerts.length === 0
          ? 'Hệ thống đang vận hành ổn định, chưa ghi nhận cảnh báo tồn đọng hoặc bất thường đáng ngại nào trong SQL Server.'
          : `Hệ thống ghi nhận ${alerts.length} cảnh báo vận hành từ SQL Server (${alerts.filter((a) => a.severity === 'critical' || a.severity === 'high').length} mức cao/khẩn cấp). QTV nên ưu tiên xử lý theo danh sách gợi ý bên dưới.`),
      prioritizedTasks:
        Array.isArray(llmOut?.prioritizedTasks) && llmOut.prioritizedTasks.length > 0
          ? llmOut.prioritizedTasks
          : sortedFallbackTasks,
      aiMode,
      aiWarning,
    };

    await AdminAIModel.create<AdminAlertsReport>({
      analysis_type: 'alerts_briefing',
      target_type: 'system',
      target_id: null,
      target_label: `Cảnh báo hệ thống (${alerts.length} mục)`,
      performed_by: adminUserId,
      ai_mode: aiMode,
      provider: cfgStatus.provider,
      model: cfgStatus.model,
      score: Math.max(0, 100 - report.criticalCount * 25 - report.highCount * 10),
      recommendation: report.criticalCount > 0 ? 'critical' : report.highCount > 0 ? 'attention' : 'healthy',
      summary: report.executiveSummary,
      result: report,
      outcome_status: 'generated',
    });

    return report;
  },

  /**
   * 2.5 AI Analytics Report & Period-to-Period Comparison.
   */
  async generateAnalyticsInsights(
    filters: { period?: string; year?: string; month?: string },
    adminUserId: string
  ): Promise<{
    report: AdminAnalyticsInsightResult;
    record: ParsedAdminAIAnalysis<AdminAnalyticsInsightResult>;
  }> {
    const analytics = await AnalyticsModel.getAdminAnalytics(filters);

    // Determine exact comparison windows in UTC
    const now = new Date();
    const period = filters.period || 'month';
    const parsedYear = filters.year && filters.year !== 'all' ? Number(filters.year) : NaN;
    const parsedMonth = filters.month && filters.month !== 'all' ? Number(filters.month) : NaN;

    let curStart: Date;
    let curEnd: Date;
    let prevStart: Date;
    let prevEnd: Date;
    let currentLabel: string;
    let previousLabel: string;

    if (!Number.isNaN(parsedYear) && !Number.isNaN(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12) {
      curStart = new Date(Date.UTC(parsedYear, parsedMonth - 1, 1));
      curEnd = new Date(Date.UTC(parsedYear, parsedMonth, 1));
      prevStart = new Date(Date.UTC(parsedYear, parsedMonth - 2, 1));
      prevEnd = new Date(Date.UTC(parsedYear, parsedMonth - 1, 1));
      currentLabel = `Tháng ${parsedMonth}/${parsedYear}`;
      previousLabel = `${prevStart.getUTCMonth() + 1}/${prevStart.getUTCFullYear()}`;
    } else if (!Number.isNaN(parsedYear)) {
      curStart = new Date(Date.UTC(parsedYear, 0, 1));
      curEnd = new Date(Date.UTC(parsedYear + 1, 0, 1));
      prevStart = new Date(Date.UTC(parsedYear - 1, 0, 1));
      prevEnd = new Date(Date.UTC(parsedYear, 0, 1));
      currentLabel = `Năm ${parsedYear}`;
      previousLabel = `Năm ${parsedYear - 1}`;
    } else if (period === 'day') {
      curEnd = new Date(now.getTime() + 86_400_000);
      curStart = new Date(now.getTime() - 30 * 86_400_000);
      prevEnd = curStart;
      prevStart = new Date(now.getTime() - 60 * 86_400_000);
      currentLabel = '30 ngày gần nhất';
      previousLabel = '30 ngày liền trước';
    } else if (period === 'week') {
      curEnd = new Date(now.getTime() + 86_400_000);
      curStart = new Date(now.getTime() - 16 * 7 * 86_400_000);
      prevEnd = curStart;
      prevStart = new Date(now.getTime() - 32 * 7 * 86_400_000);
      currentLabel = '16 tuần gần nhất';
      previousLabel = '16 tuần liền trước';
    } else if (period === 'year') {
      curStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
      curEnd = new Date(Date.UTC(now.getUTCFullYear() + 1, 0, 1));
      prevStart = new Date(Date.UTC(now.getUTCFullYear() - 1, 0, 1));
      prevEnd = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
      currentLabel = `Năm ${now.getUTCFullYear()}`;
      previousLabel = `Năm ${now.getUTCFullYear() - 1}`;
    } else {
      curStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
      curEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
      prevStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
      prevEnd = curStart;
      currentLabel = `Tháng ${now.getUTCMonth() + 1}/${now.getUTCFullYear()}`;
      previousLabel = `Tháng ${prevStart.getUTCMonth() + 1}/${prevStart.getUTCFullYear()}`;
    }

    const [curStats, prevStats, qualityRow, candidateQualityRow] = await Promise.all([
      db.get<any>(
        `SELECT
          (SELECT COUNT(*) FROM dbo.users WHERE role = 'candidate' AND created_at >= ? AND created_at < ?) AS candidates,
          (SELECT COUNT(*) FROM dbo.users WHERE role = 'employer' AND created_at >= ? AND created_at < ?) AS employers,
          (SELECT COUNT(*) FROM dbo.jobs WHERE created_at >= ? AND created_at < ?) AS jobs,
          (SELECT COUNT(*) FROM dbo.applications WHERE applied_at >= ? AND applied_at < ?) AS applications,
          (SELECT COUNT(*) FROM dbo.job_views WHERE viewed_at >= ? AND viewed_at < ?) AS views`,
        [curStart, curEnd, curStart, curEnd, curStart, curEnd, curStart, curEnd, curStart, curEnd]
      ),
      db.get<any>(
        `SELECT
          (SELECT COUNT(*) FROM dbo.users WHERE role = 'candidate' AND created_at >= ? AND created_at < ?) AS candidates,
          (SELECT COUNT(*) FROM dbo.users WHERE role = 'employer' AND created_at >= ? AND created_at < ?) AS employers,
          (SELECT COUNT(*) FROM dbo.jobs WHERE created_at >= ? AND created_at < ?) AS jobs,
          (SELECT COUNT(*) FROM dbo.applications WHERE applied_at >= ? AND applied_at < ?) AS applications,
          (SELECT COUNT(*) FROM dbo.job_views WHERE viewed_at >= ? AND viewed_at < ?) AS views`,
        [prevStart, prevEnd, prevStart, prevEnd, prevStart, prevEnd, prevStart, prevEnd, prevStart, prevEnd]
      ),
      db.get<any>(
        `SELECT COUNT(*) AS total_jobs,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_jobs,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected_jobs,
                SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) AS expired_jobs,
                SUM(CASE WHEN ISNULL(salary_max, 0) > 0 THEN 1 ELSE 0 END) AS with_salary,
                SUM(CASE WHEN LEN(ISNULL(description, '')) >= 120 AND LEN(ISNULL(requirements, '')) >= 60 THEN 1 ELSE 0 END) AS detailed_jobs
         FROM dbo.jobs`
      ),
      db.get<any>(
        `SELECT
          (SELECT COUNT(*) FROM dbo.users WHERE role = 'candidate') AS total_candidates,
          (SELECT COUNT(*) FROM dbo.profiles p INNER JOIN dbo.users u ON p.user_id = u.id WHERE u.role = 'candidate' AND p.cv_url IS NOT NULL AND LTRIM(RTRIM(p.cv_url)) <> '') AS candidates_with_cv,
          (SELECT COUNT(*) FROM dbo.applications) AS total_apps,
          (SELECT COUNT(*) FROM dbo.applications WHERE status IN ('interview', 'accepted')) AS advanced_apps`
      ),
    ]);

    const totalJobs = Number(qualityRow?.total_jobs || 0);
    const approvedRatePct = totalJobs > 0 ? Number(((Number(qualityRow?.approved_jobs || 0) / totalJobs) * 100).toFixed(1)) : 0;
    const rejectedRatePct = totalJobs > 0 ? Number(((Number(qualityRow?.rejected_jobs || 0) / totalJobs) * 100).toFixed(1)) : 0;
    const salaryTransparencyPct = totalJobs > 0 ? Number(((Number(qualityRow?.with_salary || 0) / totalJobs) * 100).toFixed(1)) : 0;
    const detailedDescriptionPct = totalJobs > 0 ? Number(((Number(qualityRow?.detailed_jobs || 0) / totalJobs) * 100).toFixed(1)) : 0;
    const expiredJobsCount = Number(qualityRow?.expired_jobs || 0);

    const totalCandidates = Number(candidateQualityRow?.total_candidates || 0);
    const cvCoveragePct = totalCandidates > 0
      ? Number(((Number(candidateQualityRow?.candidates_with_cv || 0) / totalCandidates) * 100).toFixed(1))
      : 0;
    const totalApplications = Number(candidateQualityRow?.total_apps || 0);
    const interviewOrAcceptedRatePct = totalApplications > 0
      ? Number(((Number(candidateQualityRow?.advanced_apps || 0) / totalApplications) * 100).toFixed(1))
      : 0;

    const comparisonMetrics = [
      { metric: 'Ứng viên mới', current: Number(curStats?.candidates || 0), previous: Number(prevStats?.candidates || 0) },
      { metric: 'Nhà tuyển dụng mới', current: Number(curStats?.employers || 0), previous: Number(prevStats?.employers || 0) },
      { metric: 'Tin tuyển dụng mới', current: Number(curStats?.jobs || 0), previous: Number(prevStats?.jobs || 0) },
      { metric: 'Lượt ứng tuyển', current: Number(curStats?.applications || 0), previous: Number(prevStats?.applications || 0) },
      { metric: 'Lượt xem tin', current: Number(curStats?.views || 0), previous: Number(prevStats?.views || 0) },
    ].map((m) => ({
      ...m,
      changePct: calcGrowthPct(m.current, m.previous),
    }));

    const cfgStatus = aiService.getConfigStatus();
    let aiMode: 'llm' | 'fallback_rules' = 'llm';
    let aiWarning: string | null = null;
    let llmOut: any = null;

    const topCats = (analytics.jobsByCategory || []).slice(0, 6);
    const systemPrompt = [
      'Bạn là Chuyên gia AI Phân tích Dữ liệu Tuyển dụng cấp cao cho Ban Quản trị Timviec.',
      'Hãy phân tích BỘ SỐ LIỆU SQL SERVER THỰC TẾ bên dưới (xu hướng ngành nghề, chất lượng tin đăng, chất lượng hồ sơ ứng tuyển, so sánh giữa 2 kỳ).',
      'Tuyệt đối chỉ trích dẫn các con số và tên có trong ANALYTICS_SQL_DATA, KHÔNG bịa số liệu.',
      'Trả về JSON hợp lệ tiếng Việt theo schema:',
      '{',
      '  "headline": "string (tiêu đề kết luận 1 câu nổi bật)",',
      '  "recruitmentTrends": ["string (3-4 nhận xét về xu hướng ngành nghề & thị trường)"],',
      '  "jobQualitySummary": "string (đánh giá chất lượng tin đăng dựa trên tỷ lệ duyệt, minh bạch lương, mô tả đầy đủ)",',
      '  "applicationSummary": "string (đánh giá lượng hồ sơ, tỷ lệ CV & tỷ lệ qua vòng phỏng vấn/trúng tuyển)",',
      '  "periodComparisonCommentary": "string (nhận xét biến động tăng/giảm giữa 2 kỳ đối chiếu)",',
      '  "recommendations": ["string (3-4 đề xuất hành động quản trị cụ thể)"],',
      '  "riskWatches": ["string (điểm cần theo dõi/cảnh giác)"]',
      '}',
    ].join('\n');

    const promptData = {
      filterPeriod: period,
      currentLabel,
      previousLabel,
      summaryTotalsInFilter: analytics.summaryTotals,
      periodComparison: comparisonMetrics,
      jobQuality: { totalJobs, approvedRatePct, rejectedRatePct, salaryTransparencyPct, detailedDescriptionPct, expiredJobsCount },
      applicationStats: { totalApplications, cvCoveragePct, interviewOrAcceptedRatePct, byStatus: analytics.applicationsByStatus },
      topCategories: topCats,
      topCompanies: (analytics.topRecruitingCompanies || []).slice(0, 5),
    };

    try {
      llmOut = await aiService.generateJson<any>({
        systemPrompt,
        userPrompt: JSON.stringify(promptData),
        temperature: 0.25,
        maxOutputTokens: 2000,
      });
    } catch (err: any) {
      aiMode = 'fallback_rules';
      aiWarning = err instanceof AIError ? err.message : 'Dịch vụ AI LLM không phản hồi, đang hiển thị báo cáo tổng hợp trực tiếp từ số liệu SQL Server.';
    }

    const appChange = comparisonMetrics.find((m) => m.metric === 'Lượt ứng tuyển');
    const jobChange = comparisonMetrics.find((m) => m.metric === 'Tin tuyển dụng mới');
    const topCat = topCats[0];

    const report: AdminAnalyticsInsightResult = {
      periodLabel: `Chu kỳ ${period} (${filters.year && filters.year !== 'all' ? filters.year : 'Toàn bộ'})`,
      comparisonLabel: `${currentLabel} vs ${previousLabel}`,
      headline:
        llmOut?.headline ||
        `Tổng hợp thực tế: ${analytics.summaryTotals?.jobs?.toLocaleString('vi-VN') || totalJobs} tin tuyển dụng, ${analytics.summaryTotals?.applications?.toLocaleString('vi-VN') || totalApplications} lượt ứng tuyển (${currentLabel} so với ${previousLabel}).`,
      recruitmentTrends:
        Array.isArray(llmOut?.recruitmentTrends) && llmOut.recruitmentTrends.length > 0
          ? llmOut.recruitmentTrends
          : [
              topCat
                ? `Ngành dẫn đầu hiện tại là "${topCat.name}" với ${Number(topCat.count || 0).toLocaleString('vi-VN')} tin và ${Number(topCat.applications_count || 0).toLocaleString('vi-VN')} hồ sơ.`
                : 'Dữ liệu ngành nghề đang được cập nhật liên tục.',
              `Trong ${currentLabel}, số tin mới đạt ${jobChange?.current.toLocaleString('vi-VN') || 0} tin (${(jobChange?.changePct ?? 0) >= 0 ? '+' : ''}${jobChange?.changePct ?? 0}% so với ${previousLabel}).`,
              `Lượt ứng tuyển đạt ${appChange?.current.toLocaleString('vi-VN') || 0} lượt (${(appChange?.changePct ?? 0) >= 0 ? '+' : ''}${appChange?.changePct ?? 0}% so với kỳ trước).`,
            ],
      jobQualityAnalysis: {
        summary:
          llmOut?.jobQualitySummary ||
          `Trong ${totalJobs.toLocaleString('vi-VN')} tin toàn sàn: ${approvedRatePct}% đã duyệt, ${rejectedRatePct}% bị từ chối, ${salaryTransparencyPct}% có mức lương rõ ràng và ${detailedDescriptionPct}% đạt mô tả & yêu cầu chi tiết.`,
        totalJobs,
        approvedRatePct,
        rejectedRatePct,
        salaryTransparencyPct,
        detailedDescriptionPct,
        expiredJobsCount,
      },
      applicationInsights: {
        summary:
          llmOut?.applicationSummary ||
          `Hệ thống ghi nhận ${totalApplications.toLocaleString('vi-VN')} đơn ứng tuyển; ${cvCoveragePct}% ứng viên có tệp CV đính kèm và ${interviewOrAcceptedRatePct}% hồ sơ tiến tới vòng Phỏng vấn hoặc Trúng tuyển.`,
        totalApplications,
        cvCoveragePct,
        interviewOrAcceptedRatePct,
      },
      periodComparison: {
        currentLabel,
        previousLabel,
        metrics: comparisonMetrics,
        commentary:
          llmOut?.periodComparisonCommentary ||
          `Đối chiếu ${currentLabel} với ${previousLabel}: tin tuyển dụng mới biến động ${jobChange?.changePct ?? 0}%, lượt ứng tuyển biến động ${appChange?.changePct ?? 0}%.`,
      },
      recommendations:
        Array.isArray(llmOut?.recommendations) && llmOut.recommendations.length > 0
          ? llmOut.recommendations
          : [
              expiredJobsCount > 0 ? `Rà soát và đóng/gia hạn ${expiredJobsCount} tin tuyển dụng đã hết hạn để giữ chất lượng tìm kiếm.` : 'Duy trì tiến độ kiểm duyệt tin đang chờ hằng ngày.',
              salaryTransparencyPct < 80 ? 'Khuyến khích nhà tuyển dụng công khai khoảng lương rõ ràng để cải thiện tỷ lệ ứng tuyển.' : 'Tiếp tục duy trì tỷ lệ minh bạch lương cao trên các tin mới.',
              cvCoveragePct < 85 ? 'Đẩy mạnh nhắc ứng viên tải lên CV chuẩn hoặc dùng AI Phân tích CV để hoàn thiện hồ sơ.' : 'Tỷ lệ ứng viên có CV đang ở mức tích cực.',
            ],
      riskWatches:
        Array.isArray(llmOut?.riskWatches) && llmOut.riskWatches.length > 0
          ? llmOut.riskWatches
          : [
              rejectedRatePct >= 5 ? `Tỷ lệ tin bị từ chối hiện là ${rejectedRatePct}%, cần kiểm tra các doanh nghiệp lặp lại vi phạm.` : 'Tỷ lệ tin bị từ chối ở mức kiểm soát ổn định.',
            ],
      aiMode,
      aiWarning,
    };

    const record = await AdminAIModel.create<AdminAnalyticsInsightResult>({
      analysis_type: 'analytics_report',
      target_type: 'system',
      target_id: null,
      target_label: `${period} | ${currentLabel}`,
      performed_by: adminUserId,
      ai_mode: aiMode,
      provider: cfgStatus.provider,
      model: cfgStatus.model,
      score: Math.round(approvedRatePct),
      recommendation: 'report',
      summary: report.headline,
      result: report,
      outcome_status: 'generated',
    });

    return { report, record };
  },

  /**
   * 2.3 Live SQL Context builder for Admin AI Chatbot.
   */
  async buildAdminChatContext(question: string): Promise<{
    liveSnapshot: Record<string, any>;
    querySpecificEvidence: Record<string, any>;
  }> {
    const now = new Date();
    const thisMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const lastMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));

    const [
      countsRow,
      growthRow,
      jobStatusRows,
      appStatusRows,
      topCategories,
      topCompanies,
      alerts,
    ] = await Promise.all([
      db.get<any>(
        `SELECT
          (SELECT COUNT(*) FROM dbo.users) AS total_users,
          (SELECT COUNT(*) FROM dbo.users WHERE role = 'candidate') AS total_candidates,
          (SELECT COUNT(*) FROM dbo.users WHERE role = 'employer') AS total_employers,
          (SELECT COUNT(*) FROM dbo.users WHERE status = 'blocked') AS blocked_users,
          (SELECT COUNT(*) FROM dbo.companies) AS total_companies,
          (SELECT COUNT(*) FROM dbo.companies WHERE is_premium = 1) AS vip_companies,
          (SELECT COUNT(*) FROM dbo.categories) AS total_categories,
          (SELECT COUNT(*) FROM dbo.jobs) AS total_jobs,
          (SELECT COUNT(*) FROM dbo.candidate_resumes) AS total_resumes,
          (SELECT COUNT(*) FROM dbo.applications) AS total_applications,
          (SELECT COUNT(*) FROM dbo.saved_jobs) AS total_saved_jobs,
          (SELECT ISNULL(SUM(CAST(views_count AS BIGINT)), 0) FROM dbo.jobs) AS total_views,
          (SELECT COUNT(*) FROM dbo.premium_payments WHERE status = 'waiting_verification') AS waiting_payments,
          (SELECT ISNULL(SUM(CAST(amount AS BIGINT)), 0) FROM dbo.premium_payments WHERE status = 'paid') AS paid_revenue_vnd`
      ),
      db.get<any>(
        `SELECT
          (SELECT COUNT(*) FROM dbo.users WHERE created_at >= ?) AS users_this_month,
          (SELECT COUNT(*) FROM dbo.users WHERE created_at >= ? AND created_at < ?) AS users_last_month,
          (SELECT COUNT(*) FROM dbo.jobs WHERE created_at >= ?) AS jobs_this_month,
          (SELECT COUNT(*) FROM dbo.jobs WHERE created_at >= ? AND created_at < ?) AS jobs_last_month,
          (SELECT COUNT(*) FROM dbo.applications WHERE applied_at >= ?) AS apps_this_month,
          (SELECT COUNT(*) FROM dbo.applications WHERE applied_at >= ? AND applied_at < ?) AS apps_last_month`,
        [
          thisMonthStart, lastMonthStart, thisMonthStart,
          thisMonthStart, lastMonthStart, thisMonthStart,
          thisMonthStart, lastMonthStart, thisMonthStart,
        ]
      ),
      db.all<{ status: string; cnt: number }>('SELECT status, COUNT(*) AS cnt FROM dbo.jobs GROUP BY status'),
      db.all<{ status: string; cnt: number }>('SELECT status, COUNT(*) AS cnt FROM dbo.applications GROUP BY status'),
      db.all<any>(
        `SELECT TOP 8 cat.name, COUNT(DISTINCT j.id) AS jobs_count
         FROM dbo.categories cat
         LEFT JOIN dbo.jobs j ON j.category_id = cat.id
         GROUP BY cat.id, cat.name
         ORDER BY jobs_count DESC`
      ),
      db.all<any>(
        `SELECT TOP 6 c.company_name, c.is_premium, COUNT(j.id) AS jobs_count
         FROM dbo.companies c
         LEFT JOIN dbo.jobs j ON j.company_id = c.id
         GROUP BY c.id, c.company_name, c.is_premium
         ORDER BY jobs_count DESC`
      ),
      this.collectLiveAlerts(),
    ]);

    const tokens = Array.from(tokenizeText(question)).slice(0, 5);
    const querySpecificEvidence: Record<string, any> = {};

    if (tokens.length > 0) {
      const conds = tokens.map(() => '(c.company_name LIKE ? OR c.industry LIKE ?)').join(' OR ');
      const params: any[] = [];
      tokens.forEach((t) => params.push(`%${t}%`, `%${t}%`));
      const matchedCompanies = await db.all<any>(
        `SELECT TOP 5 c.company_name, c.industry, c.is_premium,
                COUNT(j.id) AS total_jobs,
                SUM(CASE WHEN j.status = 'approved' THEN 1 ELSE 0 END) AS approved_jobs,
                SUM(CASE WHEN j.status = 'pending' THEN 1 ELSE 0 END) AS pending_jobs,
                SUM(CASE WHEN j.status = 'rejected' THEN 1 ELSE 0 END) AS rejected_jobs
         FROM dbo.companies c
         LEFT JOIN dbo.jobs j ON j.company_id = c.id
         WHERE ${conds}
         GROUP BY c.id, c.company_name, c.industry, c.is_premium`,
        params
      );
      if (matchedCompanies.length > 0) {
        querySpecificEvidence.matchedCompanies = matchedCompanies;
      }

      const catConds = tokens.map(() => 'cat.name LIKE ?').join(' OR ');
      const matchedCategories = await db.all<any>(
        `SELECT TOP 5 cat.name, COUNT(j.id) AS total_jobs,
                SUM(CASE WHEN j.status = 'approved' THEN 1 ELSE 0 END) AS approved_jobs
         FROM dbo.categories cat
         LEFT JOIN dbo.jobs j ON j.category_id = cat.id
         WHERE ${catConds}
         GROUP BY cat.id, cat.name`,
        tokens.map((t) => `%${t}%`)
      );
      if (matchedCategories.length > 0) {
        querySpecificEvidence.matchedCategories = matchedCategories;
      }
    }

    if (/(chờ duyệt|pending|tồn đọng|cảnh báo|vi phạm|từ chối|bất thường)/i.test(question)) {
      querySpecificEvidence.oldestPendingJobs = await db.all<any>(
        `SELECT TOP 5 j.id, j.title, c.company_name, DATEDIFF(DAY, j.created_at, SYSUTCDATETIME()) AS days_waiting
         FROM dbo.jobs j
         LEFT JOIN dbo.companies c ON j.company_id = c.id
         WHERE j.status = 'pending'
         ORDER BY j.created_at ASC`
      );
    }

    const jobsByStatus = Object.fromEntries(jobStatusRows.map((r) => [r.status, Number(r.cnt)]));
    const applicationsByStatus = Object.fromEntries(appStatusRows.map((r) => [r.status, Number(r.cnt)]));

    const liveSnapshot = {
      overview: {
        totalUsers: Number(countsRow?.total_users || 0),
        candidates: Number(countsRow?.total_candidates || 0),
        employers: Number(countsRow?.total_employers || 0),
        blockedUsers: Number(countsRow?.blocked_users || 0),
        companies: Number(countsRow?.total_companies || 0),
        vipCompanies: Number(countsRow?.vip_companies || 0),
        categories: Number(countsRow?.total_categories || 0),
        jobs: Number(countsRow?.total_jobs || 0),
        resumes: Number(countsRow?.total_resumes || 0),
        applications: Number(countsRow?.total_applications || 0),
        savedJobs: Number(countsRow?.total_saved_jobs || 0),
        totalViews: Number(countsRow?.total_views || 0),
        waitingPayments: Number(countsRow?.waiting_payments || 0),
        paidRevenueVND: Number(countsRow?.paid_revenue_vnd || 0),
      },
      monthlyGrowth: {
        usersThisMonth: Number(growthRow?.users_this_month || 0),
        usersLastMonth: Number(growthRow?.users_last_month || 0),
        usersGrowthPct: calcGrowthPct(Number(growthRow?.users_this_month || 0), Number(growthRow?.users_last_month || 0)),
        jobsThisMonth: Number(growthRow?.jobs_this_month || 0),
        jobsLastMonth: Number(growthRow?.jobs_last_month || 0),
        jobsGrowthPct: calcGrowthPct(Number(growthRow?.jobs_this_month || 0), Number(growthRow?.jobs_last_month || 0)),
        applicationsThisMonth: Number(growthRow?.apps_this_month || 0),
        applicationsLastMonth: Number(growthRow?.apps_last_month || 0),
        applicationsGrowthPct: calcGrowthPct(Number(growthRow?.apps_this_month || 0), Number(growthRow?.apps_last_month || 0)),
      },
      jobsByStatus,
      applicationsByStatus,
      topCategories,
      topCompanies,
      activeAlerts: alerts.map((a) => ({
        severity: a.severity,
        title: a.title,
        reason: a.reason,
        count: a.count,
        actionPath: a.actionPath,
      })),
    };

    return { liveSnapshot, querySpecificEvidence };
  },
};
