import { db } from '../config/database';
import { AIError, aiService } from './aiService';
import { AICandidateEvaluationModel } from '../models/AIModels';
import { CompanyModel, ICompany } from '../models/Company';
import { JobModel } from '../models/Job';
import { extractCVFromStoredUrl, redactSensitivePII } from '../utils/cvParser';

export interface CandidateEvaluationPayload {
  matchScore: number;
  fitTier: string;
  cvSummary: string;
  strengths: string[];
  gaps: string[];
  interviewFocus: string[];
  disclaimer: string;
}

export interface EmployerPrecheckItem {
  applicationId: string;
  quickMatchScore: number;
  matchedSkills: string[];
  aiEvaluation: CandidateEvaluationPayload | null;
  evaluatedAt: string | null;
}

export interface EmployerJobOptimizationResult {
  companyName: string;
  headline: string;
  metricsSummary: {
    totalJobs: number;
    approvedJobs: number;
    pendingJobs: number;
    expiredJobs: number;
    totalViews: number;
    totalApplications: number;
    pendingApplications: number;
    conversionRatePct: number;
  };
  underperformingJobs: Array<{
    jobId: string;
    title: string;
    views: number;
    applications: number;
    conversionPct: number;
    issue: string;
    suggestion: string;
  }>;
  pipelineRecommendations: string[];
  aiMode: 'llm' | 'fallback_rules';
  aiWarning?: string | null;
}

function safeParseJson<T>(raw: any, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw !== 'string') return raw as T;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function tokenizeLower(raw: string): Set<string> {
  return new Set(
    (raw || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}#+.]/gu, ' ')
      .split(/\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2)
  );
}

function computeQuickSkillMatch(
  candidateSkillsRaw: any,
  candidateBio: string,
  candidateExpRaw: any,
  jobTitle: string,
  jobRequirements: string,
  jobDescription: string,
  jobSkillsRaw: any
): { score: number; matchedSkills: string[] } {
  let skills: string[] = [];
  if (Array.isArray(candidateSkillsRaw)) skills = candidateSkillsRaw;
  else {
    const parsed = safeParseJson<string[]>(candidateSkillsRaw, []);
    skills = Array.isArray(parsed)
      ? parsed
      : String(candidateSkillsRaw || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
  }

  let jobSkills: string[] = [];
  if (Array.isArray(jobSkillsRaw)) jobSkills = jobSkillsRaw;
  else {
    const parsedJobSkills = safeParseJson<string[]>(jobSkillsRaw, []);
    jobSkills = Array.isArray(parsedJobSkills)
      ? parsedJobSkills
      : String(jobSkillsRaw || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
  }

  const jobCorpus = `${jobTitle || ''} ${jobRequirements || ''} ${jobDescription || ''} ${jobSkills.join(' ')}`.toLowerCase();
  const matchedSkills: string[] = [];
  for (const s of skills) {
    const clean = String(s || '').trim();
    if (clean.length >= 2 && jobCorpus.includes(clean.toLowerCase())) {
      matchedSkills.push(clean);
    }
  }

  const expText = safeParseJson<any[]>(candidateExpRaw, [])
    .map((e) => `${e?.position || ''} ${e?.description || ''}`)
    .join(' ');
  const candTokens = tokenizeLower(`${skills.join(' ')} ${candidateBio || ''} ${expText}`);
  const reqTokens = tokenizeLower(`${jobTitle || ''} ${jobRequirements || ''} ${jobSkills.join(' ')}`);

  let overlap = 0;
  for (const tok of candTokens) {
    if (reqTokens.has(tok)) overlap += 1;
  }

  const skillFactor = skills.length > 0 ? (matchedSkills.length / Math.min(skills.length, 6)) * 55 : 0;
  const tokenFactor = reqTokens.size > 0 ? Math.min(45, (overlap / Math.min(reqTokens.size, 18)) * 45) : 15;
  const rawScore = Math.round(Math.min(98, Math.max(skills.length > 0 || expText ? 25 : 15, skillFactor + tokenFactor)));

  return {
    score: rawScore,
    matchedSkills: matchedSkills.slice(0, 6),
  };
}

export async function resolveEmployerCompany(userId: string, role: string, explicitCompanyId?: string): Promise<ICompany | undefined> {
  if (role === 'admin' && explicitCompanyId) {
    return CompanyModel.findById(explicitCompanyId);
  }
  return CompanyModel.findByUserId(userId);
}

export const employerAIService = {
  /**
   * Shared single-application AI evaluation (used by both single modal & batch ranking).
   */
  async evaluateApplicationWithAI(
    application: any,
    evaluatorUserId: string
  ): Promise<{ application_id: string; evaluation: CandidateEvaluationPayload; updated_at: string }> {
    const job = await JobModel.findRawById(application.job_id);
    if (!job) {
      throw new AIError('Không tìm thấy tin tuyển dụng liên quan.', 404);
    }

    let cvText = '';
    let inlineAttachment: { mimeType: string; base64Data: string } | undefined;
    if (application.cv_file) {
      const parsedCV = await extractCVFromStoredUrl(application.cv_file).catch(() => null);
      if (parsedCV?.text) cvText = parsedCV.text;
      else if (parsedCV?.inlineBase64) {
        inlineAttachment = { mimeType: parsedCV.mimeType, base64Data: parsedCV.inlineBase64 };
      }
    }

    const candidateSkills = safeParseJson<string[]>(application.candidate_skills, []);
    const candidateExp = safeParseJson<any[]>(application.candidate_experience, []);

    const systemPrompt = [
      'Bạn là trợ lý AI hỗ trợ sàng lọc & tóm tắt hồ sơ dành cho Nhà tuyển dụng tại Timviec.',
      'NGUYÊN TẮC ĐẠO ĐỨC & BẢO MẬT BẮT BUỘC:',
      '1. CHỈ đánh giá dựa trên kỹ năng chuyên môn, kinh nghiệm làm việc, học vấn và mức độ đáp ứng yêu cầu công việc.',
      '2. TUYỆT ĐỐI KHÔNG suy đoán hoặc đánh giá dựa trên tuổi tác, giới tính, dân tộc, tôn giáo, tình trạng hôn nhân, sức khỏe hay đặc điểm cá nhân.',
      '3. AI chỉ hỗ trợ tổng hợp thông tin; Nhà tuyển dụng là người đưa ra quyết định tuyển dụng cuối cùng.',
      'Trả về JSON hợp lệ bằng tiếng Việt theo schema:',
      '{',
      '  "matchScore": number (0-100),',
      '  "fitTier": "Rất phù hợp" | "Phù hợp" | "Cần xem xét thêm",',
      '  "cvSummary": "string (tóm tắt súc tích năng lực nổi bật của ứng viên để NTD đọc nhanh)",',
      '  "strengths": ["string"],',
      '  "gaps": ["string (kỹ năng/kinh nghiệm cần hỏi thêm khi phỏng vấn)"],',
      '  "interviewFocus": ["string (2-3 gợi ý câu hỏi phỏng vấn cho ứng viên này)"]',
      '}',
    ].join('\n');

    const candidateProfileClean = {
      skills: candidateSkills,
      bio: redactSensitivePII(application.candidate_bio || ''),
      experience: candidateExp.map((e) => ({
        position: e?.position,
        from: e?.from,
        to: e?.to,
        description: redactSensitivePII(e?.description || ''),
      })),
      coverLetter: redactSensitivePII(application.cover_letter || ''),
      cvExtractedText: redactSensitivePII(cvText).slice(0, 6000),
    };

    const jobRequirementsClean = {
      title: job.title,
      level: job.level,
      job_type: job.job_type,
      location: job.location,
      description: job.description,
      requirements: job.requirements,
    };

    const userPrompt = `YÊU CẦU CÔNG VIỆC:\n${JSON.stringify(jobRequirementsClean)}\n\nHỒ SƠ NĂNG LỰC ỨNG VIÊN (ĐÃ ẨN THÔNG TIN ĐỊNH DANH CÁ NHÂN):\n${JSON.stringify(candidateProfileClean)}`;

    const aiEval = await aiService.generateJson<any>({
      systemPrompt,
      userPrompt,
      temperature: 0.2,
      maxOutputTokens: 2048,
      inlineAttachment,
    });

    const normalizedEvaluation: CandidateEvaluationPayload = {
      matchScore: Math.max(0, Math.min(100, Math.round(Number(aiEval.matchScore) || 0))),
      fitTier: aiEval.fitTier || 'Cần xem xét thêm',
      cvSummary: aiEval.cvSummary || '',
      strengths: Array.isArray(aiEval.strengths) ? aiEval.strengths : [],
      gaps: Array.isArray(aiEval.gaps) ? aiEval.gaps : [],
      interviewFocus: Array.isArray(aiEval.interviewFocus) ? aiEval.interviewFocus : [],
      disclaimer:
        'AI chỉ đóng vai trò hỗ trợ tham khảo đánh giá. Nhà tuyển dụng là người đưa ra quyết định tuyển dụng cuối cùng.',
    };

    const saved = await AICandidateEvaluationModel.upsert({
      application_id: application.id,
      company_id: application.company_id,
      evaluated_by: evaluatorUserId,
      evaluation: normalizedEvaluation,
    });

    return {
      application_id: application.id,
      evaluation: normalizedEvaluation,
      updated_at: saved.updated_at,
    };
  },

  /**
   * Instant precheck/ranking map for CandidatesPage table (reuses saved AI evals + deterministic skill matching).
   */
  async precheckApplications(
    applicationIds: string[],
    userId: string,
    role: string
  ): Promise<Record<string, EmployerPrecheckItem>> {
    const cleanIds = Array.from(new Set((applicationIds || []).filter(Boolean))).slice(0, 25);
    if (cleanIds.length === 0) return {};

    let companyId: string | null = null;
    if (role !== 'admin') {
      const company = await CompanyModel.findByUserId(userId);
      if (!company) return {};
      companyId = company.id;
    }

    const placeholders = cleanIds.map(() => '?').join(',');
    const params: any[] = [...cleanIds];
    const companyFilter = companyId ? 'AND j.company_id = ?' : '';
    if (companyId) params.push(companyId);

    const rows = await db.all<any>(
      `SELECT a.id AS application_id, a.job_id,
              j.title AS job_title, j.requirements AS job_requirements, j.description AS job_description, j.skills AS job_skills,
              p.skills AS candidate_skills, p.bio AS candidate_bio, p.experience AS candidate_experience,
              ev.evaluation_json, ev.updated_at AS evaluation_updated_at
       FROM dbo.applications a
       INNER JOIN dbo.jobs j ON a.job_id = j.id
       LEFT JOIN dbo.profiles p ON a.candidate_id = p.user_id
       LEFT JOIN dbo.ai_candidate_evaluations ev ON a.id = ev.application_id
       WHERE a.id IN (${placeholders}) ${companyFilter}`,
      params
    );

    const result: Record<string, EmployerPrecheckItem> = {};
    for (const r of rows) {
      const parsedEval = r.evaluation_json ? safeParseJson<CandidateEvaluationPayload | null>(r.evaluation_json, null) : null;
      const quick = computeQuickSkillMatch(
        r.candidate_skills,
        r.candidate_bio || '',
        r.candidate_experience,
        r.job_title || '',
        r.job_requirements || '',
        r.job_description || '',
        r.job_skills
      );

      result[r.application_id] = {
        applicationId: r.application_id,
        quickMatchScore: parsedEval ? parsedEval.matchScore : quick.score,
        matchedSkills: quick.matchedSkills,
        aiEvaluation: parsedEval,
        evaluatedAt: r.evaluation_updated_at || null,
      };
    }

    return result;
  },

  /**
   * Batch evaluate up to 5 applications cleanly via LLM (skips already evaluated unless forced).
   */
  async batchEvaluateApplications(
    applicationIds: string[],
    userId: string,
    role: string,
    force: boolean = false
  ): Promise<{
    evaluatedCount: number;
    skippedCount: number;
    results: Array<{ application_id: string; evaluation: CandidateEvaluationPayload; updated_at: string }>;
    aiWarning?: string | null;
  }> {
    const cleanIds = Array.from(new Set((applicationIds || []).filter(Boolean))).slice(0, 5);
    if (cleanIds.length === 0) {
      return { evaluatedCount: 0, skippedCount: 0, results: [] };
    }

    let companyId: string | null = null;
    if (role !== 'admin') {
      const company = await CompanyModel.findByUserId(userId);
      if (!company) {
        throw new AIError('Tài khoản nhà tuyển dụng chưa liên kết hồ sơ doanh nghiệp.', 403);
      }
      companyId = company.id;
    }

    const placeholders = cleanIds.map(() => '?').join(',');
    const params: any[] = [...cleanIds];
    if (companyId) params.push(companyId);

    const rows = await db.all<any>(
      `SELECT a.*, j.title AS job_title, j.company_id,
              p.skills AS candidate_skills, p.bio AS candidate_bio, p.experience AS candidate_experience,
              ev.id AS existing_eval_id
       FROM dbo.applications a
       INNER JOIN dbo.jobs j ON a.job_id = j.id
       LEFT JOIN dbo.profiles p ON a.candidate_id = p.user_id
       LEFT JOIN dbo.ai_candidate_evaluations ev ON a.id = ev.application_id
       WHERE a.id IN (${placeholders}) ${companyId ? 'AND j.company_id = ?' : ''}`,
      params
    );

    const results: Array<{ application_id: string; evaluation: CandidateEvaluationPayload; updated_at: string }> = [];
    let skippedCount = 0;
    let aiWarning: string | null = null;

    for (const app of rows) {
      if (app.existing_eval_id && !force) {
        skippedCount += 1;
        continue;
      }
      try {
        const evalRes = await this.evaluateApplicationWithAI(app, userId);
        results.push(evalRes);
      } catch (err: any) {
        aiWarning = err instanceof AIError ? err.message : 'Một số hồ sơ chưa thể đánh giá do dịch vụ AI không phản hồi.';
        if (results.length === 0 && err instanceof AIError && err.statusCode === 503) {
          throw err;
        }
        break;
      }
    }

    return {
      evaluatedCount: results.length,
      skippedCount,
      results,
      aiWarning,
    };
  },

  /**
   * Draft polite outreach email/message (interview invitation / rejection / follow-up) without exposing PII to LLM.
   */
  async draftOutreachMessage(params: {
    application: any;
    companyName: string;
    tone: 'interview_invite' | 'polite_reject' | 'follow_up';
    customNote?: string;
  }): Promise<{ subject: string; body: string; aiMode: 'llm' | 'fallback_rules'; aiWarning?: string | null }> {
    const { application, companyName, tone, customNote = '' } = params;
    const candidateName = application.candidate_name || 'Ứng viên';
    const jobTitle = application.job_title || 'Vị trí tuyển dụng';
    const existingEval = await AICandidateEvaluationModel.findByApplication(application.id);
    const parsedEval = existingEval ? safeParseJson<CandidateEvaluationPayload | null>(existingEval.evaluation_json, null) : null;

    const toneLabel =
      tone === 'interview_invite'
        ? 'Mời phỏng vấn chuyên sâu'
        : tone === 'polite_reject'
        ? 'Cảm ơn & từ chối khéo léo, giữ thiện cảm'
        : 'Trao đổi bổ sung thông tin / Xác nhận lịch hẹn';

    const systemPrompt = [
      'Bạn là Chuyên viên Tuyển dụng chuyên nghiệp tại doanh nghiệp trên Timviec.',
      `Hãy soạn mẫu email/thư phản hồi ứng viên bằng tiếng Việt lịch sự, tôn trọng và chuẩn mực doanh nghiệp theo mục tiêu: ${toneLabel}.`,
      'Dùng placeholder "[Tên ứng viên]" tại vị trí tên người nhận để bảo mật thông tin cá nhân.',
      'Trả về JSON hợp lệ theo schema:',
      '{',
      '  "subject": "string (tiêu đề email ngắn gọn rõ ràng)",',
      '  "body": "string (nội dung thư đầy đủ, chia đoạn rõ ràng)"',
      '}',
    ].join('\n');

    const userPrompt = JSON.stringify({
      companyName,
      jobTitle,
      tone,
      customNote: redactSensitivePII(customNote).slice(0, 500),
      candidateHighlights: parsedEval?.strengths?.slice(0, 3) || [],
    });

    try {
      const res = await aiService.generateJson<{ subject: string; body: string }>({
        systemPrompt,
        userPrompt,
        temperature: 0.4,
        maxOutputTokens: 1200,
      });
      const finalBody = (res.body || '').replace(/\[Tên ứng viên\]/gi, candidateName);
      const finalSubject = (res.subject || '').replace(/\[Tên ứng viên\]/gi, candidateName);
      return {
        subject: finalSubject || `[${companyName}] Phản hồi hồ sơ vị trí ${jobTitle}`,
        body: finalBody,
        aiMode: 'llm',
      };
    } catch (err: any) {
      const warning = err instanceof AIError ? err.message : 'Dịch vụ AI chưa phản hồi, đã tạo mẫu chuẩn tự động.';
      const fallbackTemplates: Record<string, { subject: string; body: string }> = {
        interview_invite: {
          subject: `[${companyName}] Thư mời phỏng vấn vị trí ${jobTitle}`,
          body: `Chào ${candidateName},\n\nCảm ơn bạn đã quan tâm và ứng tuyển vào vị trí ${jobTitle} tại ${companyName}. Sau khi xem xét hồ sơ, chúng tôi rất ấn tượng với nền tảng chuyên môn của bạn và trân trọng mời bạn tham gia buổi trao đổi phỏng vấn.\n\n${customNote ? `Ghi chú lịch hẹn: ${customNote}\n\n` : ''}Vui lòng phản hồi lại thời gian thuận tiện nhất để bộ phận Tuyển dụng sắp xếp lịch chính thức.\n\nTrân trọng,\nBộ phận Tuyển dụng - ${companyName}`,
        },
        polite_reject: {
          subject: `[${companyName}] Phản hồi kết quả hồ sơ vị trí ${jobTitle}`,
          body: `Chào ${candidateName},\n\nCảm ơn bạn đã dành thời gian ứng tuyển vị trí ${jobTitle} tại ${companyName}. Hiện tại hồ sơ của bạn chưa hoàn toàn khớp với tiêu chí ưu tiên của đợt tuyển dụng lần này.\n\nChúng tôi xin phép lưu giữ thông tin để kết nối lại khi có vị trí phù hợp hơn trong tương lai. Chúc bạn nhiều sức khỏe và thành công!\n\nTrân trọng,\nBộ phận Tuyển dụng - ${companyName}`,
        },
        follow_up: {
          subject: `[${companyName}] Trao đổi thêm về hồ sơ ứng tuyển ${jobTitle}`,
          body: `Chào ${candidateName},\n\nBộ phận Tuyển dụng ${companyName} đã tiếp nhận hồ sơ của bạn cho vị trí ${jobTitle}. Chúng tôi muốn trao đổi thêm một số thông tin liên quan đến kinh nghiệm và kỳ vọng công việc.${customNote ? `\n\nNội dung cần trao đổi: ${customNote}` : ''}\n\nRất mong nhận được phản hồi sớm từ bạn.\n\nTrân trọng,\nBộ phận Tuyển dụng - ${companyName}`,
        },
      };
      return {
        ...(fallbackTemplates[tone] || fallbackTemplates.follow_up),
        aiMode: 'fallback_rules',
        aiWarning: warning,
      };
    }
  },

  /**
   * Employer Job Performance Optimization Insights (DB-grounded + AI suggestions).
   */
  async getCompanyOptimizationInsights(company: ICompany): Promise<EmployerJobOptimizationResult> {
    const [statsRow, underperformingRows, pendingCountRow] = await Promise.all([
      db.get<any>(
        `SELECT COUNT(*) AS total_jobs,
                SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved_jobs,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_jobs,
                SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) AS expired_jobs,
                ISNULL(SUM(CAST(views_count AS BIGINT)), 0) AS total_views
         FROM dbo.jobs
         WHERE company_id = ?`,
        [company.id]
      ),
      db.all<any>(
        `SELECT TOP 8 j.id, j.title, j.status, ISNULL(j.views_count, 0) AS views_count,
                j.salary_min, j.salary_max, LEN(ISNULL(j.description, '')) AS desc_len,
                LEN(ISNULL(j.requirements, '')) AS req_len, j.deadline,
                COUNT(a.id) AS apps_count
         FROM dbo.jobs j
         LEFT JOIN dbo.applications a ON a.job_id = j.id
         WHERE j.company_id = ? AND j.status IN ('approved', 'pending', 'expired')
         GROUP BY j.id, j.title, j.status, j.views_count, j.salary_min, j.salary_max, j.description, j.requirements, j.deadline
         ORDER BY ISNULL(j.views_count, 0) DESC, apps_count ASC`,
        [company.id]
      ),
      db.get<any>(
        `SELECT COUNT(*) AS total_apps,
                SUM(CASE WHEN a.status IN ('received', 'reviewing') THEN 1 ELSE 0 END) AS pending_apps
         FROM dbo.applications a
         INNER JOIN dbo.jobs j ON a.job_id = j.id
         WHERE j.company_id = ?`,
        [company.id]
      ),
    ]);

    const totalJobs = Number(statsRow?.total_jobs || 0);
    const approvedJobs = Number(statsRow?.approved_jobs || 0);
    const pendingJobs = Number(statsRow?.pending_jobs || 0);
    const expiredJobs = Number(statsRow?.expired_jobs || 0);
    const totalViews = Number(statsRow?.total_views || 0);
    const totalApplications = Number(pendingCountRow?.total_apps || 0);
    const pendingApplications = Number(pendingCountRow?.pending_apps || 0);
    const conversionRatePct = totalViews > 0 ? Number(((totalApplications / totalViews) * 100).toFixed(2)) : 0;

    const flaggedJobs = underperformingRows
      .map((r) => {
        const views = Number(r.views_count || 0);
        const apps = Number(r.apps_count || 0);
        const conv = views > 0 ? Number(((apps / views) * 100).toFixed(2)) : 0;
        const reasons: string[] = [];
        if (views >= 20 && apps === 0) reasons.push(`Có ${views} lượt xem nhưng chưa có hồ sơ nào`);
        else if (views >= 30 && conv < 2.5) reasons.push(`Tỷ lệ chuyển đổi thấp (${conv}%: ${apps}/${views})`);
        if (Number(r.salary_max || 0) <= 0) reasons.push('Chưa công khai khoảng lương rõ ràng');
        if (Number(r.desc_len || 0) < 120 || Number(r.req_len || 0) < 60) reasons.push('Mô tả hoặc yêu cầu còn ngắn');
        if (r.status === 'expired') reasons.push('Tin đã hết hạn cần gia hạn/đăng mới');

        return {
          jobId: r.id,
          title: r.title,
          views,
          applications: apps,
          conversionPct: conv,
          issue: reasons[0] || 'Có thể tối ưu tiêu đề & bộ kỹ năng để hút thêm ứng viên phù hợp',
          scorePriority: reasons.length * 100 + (views - apps * 10),
        };
      })
      .sort((a, b) => b.scorePriority - a.scorePriority)
      .slice(0, 4);

    let aiMode: 'llm' | 'fallback_rules' = 'llm';
    let aiWarning: string | null = null;
    let llmOut: any = null;

    if (totalJobs > 0) {
      const systemPrompt = [
        'Bạn là Chuyên gia AI Tối ưu Tuyển dụng dành cho Nhà tuyển dụng tại Timviec.',
        'Dựa trên số liệu thực tế của công ty bên dưới, hãy chẩn đoán hiệu quả tin đăng và gợi ý hành động cải thiện tỷ lệ ứng tuyển.',
        'Chỉ trích dẫn tên vị trí và số liệu có trong COMPANY_HIRING_DATA.',
        'Trả về JSON hợp lệ tiếng Việt theo schema:',
        '{',
        '  "headline": "string (nhận định tổng quan 1-2 câu về hiệu quả tuyển dụng của doanh nghiệp)",',
        '  "jobSuggestions": [',
        '    { "jobId": "string", "issue": "string", "suggestion": "string (gợi ý chỉnh JD/lương/tiêu đề cụ thể)" }',
        '  ],',
        '  "pipelineRecommendations": ["string (2-3 khuyến nghị xử lý phễu ứng viên & tin đăng)"]',
        '}',
      ].join('\n');

      try {
        llmOut = await aiService.generateJson<any>({
          systemPrompt,
          userPrompt: JSON.stringify({
            COMPANY_HIRING_DATA: {
              companyName: company.company_name,
              isPremium: Boolean(company.is_premium),
              metricsSummary: { totalJobs, approvedJobs, pendingJobs, expiredJobs, totalViews, totalApplications, pendingApplications, conversionRatePct },
              candidateJobsToOptimize: flaggedJobs,
            },
          }),
          temperature: 0.25,
          maxOutputTokens: 1500,
        });
      } catch (err: any) {
        aiMode = 'fallback_rules';
        aiWarning = err instanceof AIError ? err.message : 'Dịch vụ AI tạm thời không phản hồi, đang hiển thị phân tích từ dữ liệu thực tế.';
      }
    }

    const aiSugMap = new Map<string, { issue?: string; suggestion?: string }>();
    if (Array.isArray(llmOut?.jobSuggestions)) {
      llmOut.jobSuggestions.forEach((s: any) => {
        if (s?.jobId) aiSugMap.set(s.jobId, s);
      });
    }

    const underperformingJobs = flaggedJobs.map((j) => {
      const aiItem = aiSugMap.get(j.jobId);
      return {
        jobId: j.jobId,
        title: j.title,
        views: j.views,
        applications: j.applications,
        conversionPct: j.conversionPct,
        issue: aiItem?.issue || j.issue,
        suggestion:
          aiItem?.suggestion ||
          'Dùng Trợ lý AI viết lại JD ở trang Sửa tin, bổ sung khoảng lương rõ ràng và từ khóa kỹ năng cốt lõi.',
      };
    });

    const fallbackPipeline: string[] = [];
    if (pendingApplications > 0) {
      fallbackPipeline.push(`Hiện có ${pendingApplications} hồ sơ đang chờ xem xét — hãy dùng "AI Đánh giá hàng loạt" để lọc nhanh ứng viên khớp nhất.`);
    }
    if (expiredJobs > 0) {
      fallbackPipeline.push(`Có ${expiredJobs} tin đã hết hạn, nên gia hạn hoặc đóng tin cũ để tập trung hiển thị vị trí trọng tâm.`);
    }
    if (fallbackPipeline.length === 0) {
      fallbackPipeline.push('Duy trì phản hồi sớm trong 48 giờ khi ứng viên nộp hồ sơ để tăng tỷ lệ nhận phỏng vấn.');
    }

    return {
      companyName: company.company_name,
      headline:
        llmOut?.headline ||
        `Doanh nghiệp hiện có ${approvedJobs}/${totalJobs} tin đang mở, thu hút ${totalViews.toLocaleString('vi-VN')} lượt xem và ${totalApplications.toLocaleString('vi-VN')} hồ sơ (chuyển đổi ${conversionRatePct}%).`,
      metricsSummary: {
        totalJobs,
        approvedJobs,
        pendingJobs,
        expiredJobs,
        totalViews,
        totalApplications,
        pendingApplications,
        conversionRatePct,
      },
      underperformingJobs,
      pipelineRecommendations:
        Array.isArray(llmOut?.pipelineRecommendations) && llmOut.pipelineRecommendations.length > 0
          ? llmOut.pipelineRecommendations
          : fallbackPipeline,
      aiMode,
      aiWarning,
    };
  },

  /**
   * Build live SQL context scoped strictly to this Employer's company for AI Chat Copilot.
   */
  async buildEmployerChatContext(company: ICompany, question: string): Promise<{
    liveCompanySnapshot: Record<string, any>;
    querySpecificJobs: any[];
  }> {
    const [jobStatsRows, appStatsRows, topJobs, pendingAppsSample] = await Promise.all([
      db.all<{ status: string; cnt: number; views: number }>(
        `SELECT status, COUNT(*) AS cnt, ISNULL(SUM(views_count), 0) AS views
         FROM dbo.jobs WHERE company_id = ? GROUP BY status`,
        [company.id]
      ),
      db.all<{ status: string; cnt: number }>(
        `SELECT a.status, COUNT(*) AS cnt
         FROM dbo.applications a
         INNER JOIN dbo.jobs j ON a.job_id = j.id
         WHERE j.company_id = ? GROUP BY a.status`,
        [company.id]
      ),
      db.all<any>(
        `SELECT TOP 8 j.id, j.title, j.status, j.level, j.location, j.salary_min, j.salary_max,
                ISNULL(j.views_count, 0) AS views_count, COUNT(a.id) AS applications_count
         FROM dbo.jobs j
         LEFT JOIN dbo.applications a ON a.job_id = j.id
         WHERE j.company_id = ?
         GROUP BY j.id, j.title, j.status, j.level, j.location, j.salary_min, j.salary_max, j.views_count
         ORDER BY applications_count DESC, j.views_count DESC`,
        [company.id]
      ),
      db.all<any>(
        `SELECT TOP 5 j.title AS job_title, a.status, a.applied_at,
                p.skills AS candidate_skills, p.education AS candidate_education
         FROM dbo.applications a
         INNER JOIN dbo.jobs j ON a.job_id = j.id
         LEFT JOIN dbo.profiles p ON a.candidate_id = p.user_id
         WHERE j.company_id = ? AND a.status IN ('received', 'reviewing')
         ORDER BY a.applied_at DESC`,
        [company.id]
      ),
    ]);

    const tokens = Array.from(tokenizeLower(question)).slice(0, 4);
    let querySpecificJobs: any[] = [];
    if (tokens.length > 0) {
      const conds = tokens.map(() => '(j.title LIKE ? OR j.requirements LIKE ?)').join(' OR ');
      const params: any[] = [company.id];
      tokens.forEach((t) => params.push(`%${t}%`, `%${t}%`));
      querySpecificJobs = await db.all<any>(
        `SELECT TOP 5 j.id, j.title, j.status, j.views_count, COUNT(a.id) AS applications_count
         FROM dbo.jobs j
         LEFT JOIN dbo.applications a ON a.job_id = j.id
         WHERE j.company_id = ? AND (${conds})
         GROUP BY j.id, j.title, j.status, j.views_count`,
        params
      );
    }

    const jobsByStatus = Object.fromEntries(jobStatsRows.map((r) => [r.status, Number(r.cnt)]));
    const totalViews = jobStatsRows.reduce((s, r) => s + Number(r.views || 0), 0);
    const applicationsByStatus = Object.fromEntries(appStatsRows.map((r) => [r.status, Number(r.cnt)]));

    return {
      liveCompanySnapshot: {
        company: {
          name: company.company_name,
          industry: company.industry,
          location: company.location,
          size: company.size,
          isPremium: Boolean(company.is_premium),
          premiumPlan: company.premium_plan || 'free',
        },
        jobsByStatus,
        totalViews,
        applicationsByStatus,
        topCompanyJobs: topJobs,
        recentPendingApplicationsBrief: pendingAppsSample.map((a) => ({
          jobTitle: a.job_title,
          status: a.status,
          appliedAt: a.applied_at,
          skills: safeParseJson<string[]>(a.candidate_skills, []),
          education: a.candidate_education || '',
        })),
      },
      querySpecificJobs,
    };
  },
};
