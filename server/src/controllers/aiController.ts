import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { db } from '../config/database';
import { AIError, aiService } from '../services/aiService';
import {
  AICandidateEvaluationModel,
  AIConversationModel,
  AICVAnalysisModel,
  AIInterviewModel,
  AIJobRecommendationModel,
  AIMessageModel,
} from '../models/AIModels';
import { ProfileModel } from '../models/Profile';
import { JobModel } from '../models/Job';
import { ApplicationModel } from '../models/Application';
import { CompanyModel } from '../models/Company';
import { AdminAIModel } from '../models/AdminAIModel';
import { adminAIService } from '../services/adminAIService';
import { employerAIService, resolveEmployerCompany } from '../services/employerAIService';
import { extractCVFromBuffer, extractCVFromStoredUrl, redactSensitivePII } from '../utils/cvParser';

function handleAIError(res: Response, error: any, context: string): void {
  if (error instanceof AIError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }
  console.error(`${context}:`, error?.message || error);
  res.status(500).json({ message: 'Không thể xử lý yêu cầu AI lúc này. Vui lòng thử lại.' });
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

const CHAT_STOP_WORDS = new Set([
  'tìm', 'giúp', 'mình', 'tôi', 'bạn', 'việc', 'làm', 'công', 'cần', 'muốn', 'đang', 'tuyển',
  'trên', 'web', 'website', 'cho', 'với', 'nào', 'của', 'các', 'những', 'tư', 'vấn', 'hãy',
  'về', 'nhé', 'này', 'đó', 'không', 'được', 'hiện', 'tại', 'xin', 'chào', 'nhờ', 'xem',
]);

async function fetchApprovedJobsContext(keyword?: string, limit: number = 25): Promise<any[]> {
  const cleanKw = (keyword || '').trim();
  if (cleanKw) {
    const tokens = cleanKw
      .replace(/[?!.,;:()[\]{}'"]/g, ' ')
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && !CHAT_STOP_WORDS.has(t.toLowerCase()))
      .slice(0, 6);

    if (tokens.length > 0) {
      const likeConds = tokens
        .map(() => '(j.title LIKE ? OR j.requirements LIKE ? OR j.location LIKE ? OR cat.name LIKE ?)')
        .join(' OR ');
      const params: any[] = [limit];
      tokens.forEach((tok) => {
        const pattern = `%${tok}%`;
        params.push(pattern, pattern, pattern, pattern);
      });

      const matched = await db.all(
        `SELECT TOP (?) j.id, j.title, j.description, j.requirements, j.salary_min, j.salary_max,
                j.location, j.job_type, j.level, j.deadline,
                c.id as company_id, c.company_name, c.logo as company_logo, cat.name as category_name
         FROM jobs j
         LEFT JOIN companies c ON j.company_id = c.id
         LEFT JOIN categories cat ON j.category_id = cat.id
         WHERE j.status = 'approved' AND (${likeConds})
         ORDER BY c.is_premium DESC, j.created_at DESC`,
        params
      );
      if (matched.length >= 1) {
        return matched;
      }
    }
  }

  return db.all(
    `SELECT TOP (?) j.id, j.title, j.description, j.requirements, j.salary_min, j.salary_max,
            j.location, j.job_type, j.level, j.deadline,
            c.id as company_id, c.company_name, c.logo as company_logo, cat.name as category_name
     FROM jobs j
     LEFT JOIN companies c ON j.company_id = c.id
     LEFT JOIN categories cat ON j.category_id = cat.id
     WHERE j.status = 'approved'
     ORDER BY c.is_premium DESC, j.created_at DESC`,
    [limit]
  );
}

async function hydrateJobsByIds(ids: string[]): Promise<any[]> {
  const cleanIds = Array.from(new Set((ids || []).filter((id) => typeof id === 'string' && id.trim())));
  if (cleanIds.length === 0) return [];
  const placeholders = cleanIds.map(() => '?').join(',');
  return db.all(
    `SELECT j.id, j.title, j.salary_min, j.salary_max, j.location, j.job_type, j.level,
            c.id as company_id, c.company_name, c.logo as company_logo, cat.name as category_name
     FROM jobs j
     LEFT JOIN companies c ON j.company_id = c.id
     LEFT JOIN categories cat ON j.category_id = cat.id
     WHERE j.status = 'approved' AND j.id IN (${placeholders})`,
    cleanIds
  );
}

function summarizeJobsForPrompt(jobs: any[]): string {
  return JSON.stringify(
    jobs.map((j) => ({
      id: j.id,
      title: j.title,
      company: j.company_name,
      category: j.category_name,
      location: j.location,
      job_type: j.job_type,
      level: j.level,
      salary_min: j.salary_min,
      salary_max: j.salary_max,
      requirements: (j.requirements || '').slice(0, 350),
      description: (j.description || '').slice(0, 300),
    }))
  );
}

export const aiController = {
  /**
   * Public/authenticated safe status endpoint (never reveals API keys).
   */
  async getStatus(_req: AuthRequest, res: Response): Promise<void> {
    res.json(aiService.getConfigStatus());
  },

  /**
   * Feature 1: AI Smart Job Recommendations
   */
  async getJobRecommendations(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { desiredRole = '', industry = '', salaryMin, location = '', consentConfirmed } = req.body;

      if (!consentConfirmed) {
        res.status(400).json({
          message: 'Vui lòng xác nhận đồng ý gửi dữ liệu kỹ năng/hồ sơ (đã ẩn thông tin liên hệ) tới AI.',
        });
        return;
      }

      const [profile, latestCV, appliedRes] = await Promise.all([
        ProfileModel.findByUserId(userId),
        AICVAnalysisModel.findLatestByUser(userId),
        ApplicationModel.findByCandidate(userId, 1, 20),
      ]);

      const skills = safeParseJson<string[]>(profile?.skills, []);
      const experience = safeParseJson<any[]>(profile?.experience, []);
      const appliedTitles = (appliedRes.applications || []).map((a: any) => a.job_title).filter(Boolean);

      let cvSnippet = latestCV?.extracted_text || '';
      if (!cvSnippet && profile?.cv_url) {
        const parsed = await extractCVFromStoredUrl(profile.cv_url).catch(() => null);
        if (parsed?.text) cvSnippet = parsed.text;
      }

      const keywordSeeds = [desiredRole, industry, location, ...skills.slice(0, 4)].filter(Boolean).join(' ');
      const candidateJobs = await fetchApprovedJobsContext(keywordSeeds, 15);

      if (candidateJobs.length === 0) {
        res.json({
          recommendations: [],
          profileSuggestions: ['Hiện chưa có tin tuyển dụng đang mở để gợi ý.'],
        });
        return;
      }

      const candidateContext = {
        desiredRole,
        industry,
        expectedSalaryMinVND: salaryMin ? Number(salaryMin) : null,
        preferredLocation: location || profile?.location || '',
        profileLocation: profile?.location || '',
        bio: redactSensitivePII(profile?.bio || ''),
        skills,
        experience: experience.map((e) => ({
          position: e?.position,
          company: e?.company,
          from: e?.from,
          to: e?.to,
          description: redactSensitivePII(e?.description || ''),
        })),
        recentAppliedJobs: appliedTitles,
        cvSummaryText: redactSensitivePII(cvSnippet).slice(0, 3500),
      };

      const systemPrompt = [
        'Bạn là chuyên gia AI tư vấn tuyển dụng của nền tảng Timviec.',
        'Hãy phân tích hồ sơ ứng viên và CHỈ lựa chọn tối đa 6 công việc phù hợp nhất từ danh sách REAL_JOBS.',
        'Tuyệt đối KHÔNG tự bịa jobId hoặc công việc ngoài REAL_JOBS.',
        'Trả lời hoàn toàn bằng tiếng Việt dưới dạng JSON hợp lệ theo schema:',
        '{',
        '  "recommendations": [',
        '    {',
        '      "jobId": "string (phải khớp đúng id trong REAL_JOBS)",',
        '      "matchScore": number (0-100),',
        '      "explanation": "string (giải thích cụ thể tại sao phù hợp với kỹ năng, kinh nghiệm, lương, địa điểm)",',
        '      "missingSkills": ["string"]',
        '    }',
        '  ],',
        '  "profileSuggestions": ["string (gợi ý cải thiện hồ sơ/kỹ năng cụ thể)"]',
        '}',
      ].join('\n');

      const userPrompt = `HỒ SƠ ỨNG VIÊN:\n${JSON.stringify(candidateContext)}\n\nREAL_JOBS:\n${summarizeJobsForPrompt(candidateJobs)}`;

      const aiResult = await aiService.generateJson<{
        recommendations: Array<{
          jobId: string;
          matchScore: number;
          explanation: string;
          missingSkills: string[];
        }>;
        profileSuggestions: string[];
      }>({ systemPrompt, userPrompt, temperature: 0.25, maxOutputTokens: 2500 });

      const jobMap = new Map(candidateJobs.map((j) => [j.id, j]));
      const hydrated = (aiResult.recommendations || [])
        .filter((rec) => rec?.jobId && jobMap.has(rec.jobId))
        .slice(0, 8)
        .map((rec) => {
          const job = jobMap.get(rec.jobId)!;
          return {
            jobId: rec.jobId,
            matchScore: Math.max(0, Math.min(100, Math.round(Number(rec.matchScore) || 0))),
            explanation: rec.explanation || '',
            missingSkills: Array.isArray(rec.missingSkills) ? rec.missingSkills : [],
            job: {
              id: job.id,
              title: job.title,
              company_id: job.company_id,
              company_name: job.company_name,
              company_logo: job.company_logo,
              category_name: job.category_name,
              location: job.location,
              job_type: job.job_type,
              level: job.level,
              salary_min: job.salary_min,
              salary_max: job.salary_max,
              deadline: job.deadline,
            },
          };
        })
        .sort((a, b) => b.matchScore - a.matchScore);

      const resultPayload = {
        recommendations: hydrated,
        profileSuggestions: Array.isArray(aiResult.profileSuggestions) ? aiResult.profileSuggestions : [],
      };

      const saved = await AIJobRecommendationModel.create({
        user_id: userId,
        preferences: { desiredRole, industry, salaryMin, location },
        recommendations: resultPayload,
      });

      res.json({
        id: saved.id,
        created_at: saved.created_at,
        preferences: { desiredRole, industry, salaryMin, location },
        ...resultPayload,
      });
    } catch (error: any) {
      handleAIError(res, error, 'AI job recommendations error');
    }
  },

  async getLatestJobRecommendations(req: AuthRequest, res: Response): Promise<void> {
    try {
      const latest = await AIJobRecommendationModel.findLatestByUser(req.user!.id);
      if (!latest) {
        res.json({ record: null });
        return;
      }
      const parsedRecs = safeParseJson(latest.recommendations_json, { recommendations: [], profileSuggestions: [] });
      res.json({
        record: {
          id: latest.id,
          created_at: latest.created_at,
          preferences: safeParseJson(latest.preferences_json, {}),
          ...parsedRecs,
        },
      });
    } catch (error: any) {
      handleAIError(res, error, 'Get latest recommendations error');
    }
  },

  /**
   * Feature 2: AI CV Analyzer (Non-destructive: never modifies original profile CV)
   */
  async analyzeCV(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const useProfileCV = req.body.useProfileCV === 'true' || req.body.useProfileCV === true;
      const targetJobId = (req.body.targetJobId || '').trim() || null;
      const consentConfirmed = req.body.consentConfirmed === 'true' || req.body.consentConfirmed === true;

      if (!consentConfirmed) {
        res.status(400).json({
          message: 'Vui lòng xác nhận đồng ý gửi nội dung CV (đã ẩn SĐT/email) đến dịch vụ AI để phân tích.',
        });
        return;
      }

      let cvContent = null;
      if (req.file) {
        cvContent = await extractCVFromBuffer(req.file.buffer, req.file.originalname, req.file.mimetype);
      } else if (useProfileCV) {
        const profile = await ProfileModel.findByUserId(userId);
        if (!profile?.cv_url) {
          res.status(400).json({ message: 'Hồ sơ của bạn chưa có CV đính kèm. Vui lòng tải file CV lên để phân tích.' });
          return;
        }
        cvContent = await extractCVFromStoredUrl(profile.cv_url);
      }

      if (!cvContent || (!cvContent.text && !cvContent.inlineBase64)) {
        res.status(400).json({
          message: 'Vui lòng tải lên file CV hợp lệ (PDF, DOC, DOCX, PNG, JPG) hoặc chọn CV từ hồ sơ.',
        });
        return;
      }

      let targetJob: any = null;
      if (targetJobId) {
        targetJob = await JobModel.findById(targetJobId);
        if (!targetJob) {
          res.status(404).json({ message: 'Không tìm thấy tin tuyển dụng mục tiêu để so sánh.' });
          return;
        }
      }

      const systemPrompt = [
        'Bạn là chuyên gia phân tích CV & nhân sự cao cấp tại Timviec.',
        'Hãy đọc nội dung CV ứng viên (thông tin liên hệ nhạy cảm đã được ẩn) và phân tích trung thực, chi tiết.',
        'KHÔNG tự ý bịa thông tin không có trong CV.',
        'Trả về JSON hợp lệ bằng tiếng Việt theo đúng cấu trúc:',
        '{',
        '  "summary": "string (tóm tắt hồ sơ ứng viên)",',
        '  "completenessScore": number (0-100 đánh giá mức độ đầy đủ của CV),',
        '  "extractedSkills": ["string"],',
        '  "extractedExperience": ["string (tóm tắt từng kinh nghiệm làm việc/dự án nhận diện được)"],',
        '  "strengths": ["string"],',
        '  "weaknesses": ["string (điểm cần cải thiện)"],',
        '  "improvementSuggestions": ["string (đề xuất chỉnh sửa cụ thể để CV nổi bật hơn)"],',
        '  "jobComparison": ',
        targetJob
          ? '{ "matchScore": number (0-100), "matchedRequirements": ["string"], "missingRequirements": ["string"], "tailoringTips": ["string"] }'
          : 'null',
        '}',
      ].join('\n');

      const jdBlock = targetJob
        ? `\n\nTIN TUYỂN DỤNG SO SÁNH:\nTiêu đề: ${targetJob.title}\nCông ty: ${targetJob.company_name}\nCấp bậc: ${targetJob.level}\nMô tả: ${targetJob.description}\nYêu cầu: ${targetJob.requirements}`
        : '';

      const userPrompt = cvContent.text
        ? `NỘI DUNG CV (${cvContent.fileName}):\n${cvContent.text}${jdBlock}`
        : `Hãy đọc file CV đính kèm (${cvContent.fileName}), trích xuất thông tin và phân tích theo JSON yêu cầu.${jdBlock}`;

      const analysis = await aiService.generateJson<any>({
        systemPrompt,
        userPrompt,
        temperature: 0.25,
        maxOutputTokens: 2800,
        inlineAttachment: cvContent.inlineBase64
          ? { mimeType: cvContent.mimeType, base64Data: cvContent.inlineBase64 }
          : undefined,
      });

      const saved = await AICVAnalysisModel.create({
        user_id: userId,
        job_id: targetJobId,
        source_file_name: cvContent.fileName,
        extracted_text: cvContent.text || '[CV dạng hình ảnh / scan đã phân tích trực tiếp]',
        analysis,
      });

      res.json({
        id: saved.id,
        created_at: saved.created_at,
        source_file_name: saved.source_file_name,
        job_id: saved.job_id,
        job_title: targetJob?.title || null,
        analysis,
      });
    } catch (error: any) {
      handleAIError(res, error, 'AI analyze CV error');
    }
  },

  async getCVAnalyses(req: AuthRequest, res: Response): Promise<void> {
    try {
      const rows = await AICVAnalysisModel.listByUser(req.user!.id, 10);
      res.json({
        data: rows.map((r) => ({
          id: r.id,
          job_id: r.job_id,
          job_title: r.job_title,
          company_name: r.company_name,
          source_file_name: r.source_file_name,
          analysis: safeParseJson(r.analysis_json, {}),
          created_at: r.created_at,
        })),
      });
    } catch (error: any) {
      handleAIError(res, error, 'Get CV analyses error');
    }
  },

  /**
   * Feature 3: AI Career & Job Advisor Chatbot (Multi-turn, DB-grounded)
   */
  async listConversations(req: AuthRequest, res: Response): Promise<void> {
    try {
      const conversations = await AIConversationModel.listByUser(req.user!.id, 20);
      res.json({ data: conversations });
    } catch (error: any) {
      handleAIError(res, error, 'List conversations error');
    }
  },

  async getConversationMessages(req: AuthRequest, res: Response): Promise<void> {
    try {
      const conv = await AIConversationModel.findByIdAndUser(req.params.id, req.user!.id);
      if (!conv) {
        res.status(404).json({ message: 'Không tìm thấy cuộc trò chuyện.' });
        return;
      }

      const rawMsgs = await AIMessageModel.listByConversation(conv.id, 60);
      const allJobIds: string[] = [];
      const parsedMsgs = rawMsgs.map((m) => {
        const jobIds = safeParseJson<string[]>(m.recommended_job_ids, []);
        allJobIds.push(...jobIds);
        return { ...m, recommendedJobIds: jobIds };
      });

      const hydratedJobs = await hydrateJobsByIds(allJobIds);
      const jobMap = new Map(hydratedJobs.map((j) => [j.id, j]));

      res.json({
        conversation: conv,
        messages: parsedMsgs.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          recommendedJobs: m.recommendedJobIds.map((id) => jobMap.get(id)).filter(Boolean),
          created_at: m.created_at,
        })),
      });
    } catch (error: any) {
      handleAIError(res, error, 'Get conversation messages error');
    }
  },

  async deleteConversation(req: AuthRequest, res: Response): Promise<void> {
    try {
      const deleted = await AIConversationModel.deleteByUser(req.params.id, req.user!.id);
      if (!deleted) {
        res.status(404).json({ message: 'Không tìm thấy cuộc trò chuyện.' });
        return;
      }
      res.json({ message: 'Đã xóa cuộc trò chuyện.' });
    } catch (error: any) {
      handleAIError(res, error, 'Delete conversation error');
    }
  },

  async chat(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { conversationId, message } = req.body;
      const cleanMessage = (message || '').trim();

      if (!cleanMessage) {
        res.status(400).json({ message: 'Vui lòng nhập nội dung câu hỏi.' });
        return;
      }
      if (cleanMessage.length > 2000) {
        res.status(400).json({ message: 'Tin nhắn không được vượt quá 2000 ký tự.' });
        return;
      }

      let conv = conversationId
        ? await AIConversationModel.findByIdAndUser(conversationId, userId)
        : undefined;

      if (conversationId && !conv) {
        res.status(404).json({ message: 'Không tìm thấy cuộc trò chuyện hoặc bạn không có quyền truy cập.' });
        return;
      }

      if (!conv) {
        const title = cleanMessage.slice(0, 60) + (cleanMessage.length > 60 ? '...' : '');
        conv = await AIConversationModel.create(userId, title);
      }

      const prevMessages = await AIMessageModel.listByConversation(conv.id, 12);
      const historyTurns = prevMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Dedicated live SQL Server Admin Operations Copilot branch
      if (req.user!.role === 'admin') {
        const { liveSnapshot, querySpecificEvidence } = await adminAIService.buildAdminChatContext(cleanMessage);

        const adminSystemPrompt = [
          'Bạn là Trợ lý AI Điều hành Quản trị viên (Admin AI Copilot) của nền tảng tuyển dụng Timviec.',
          'Bạn truy vấn số liệu THỰC TẾ từ cơ sở dữ liệu SQL Server để hỗ trợ Quản trị viên thống kê, giám sát, phát hiện cảnh báo và đề xuất vận hành.',
          'QUY TẮC BẮT BUỘC:',
          '1. Chỉ sử dụng CHÍNH XÁC các con số và tên đối tượng có trong ADMIN_LIVE_SQL_SNAPSHOT và QUERY_SPECIFIC_EVIDENCE bên dưới.',
          '2. TUYỆT ĐỐI KHÔNG tự bịa số liệu, không trả lời chung chung kiểu ước lượng khi đã có dữ liệu thật.',
          '3. Trả lời bằng tiếng Việt súc tích, có cấu trúc gạch đầu dòng, nêu rõ số liệu + nhận xét + đề xuất hành động ưu tiên nếu phù hợp.',
          '4. Trả về JSON hợp lệ theo schema:',
          '{',
          '  "reply": "string (câu trả lời chi tiết bằng tiếng Việt kèm số liệu thực tế)",',
          '  "suggestedRoutes": [',
          '    { "label": "string (tên nút điều hướng nhanh)", "path": "string (đường dẫn hợp lệ bắt đầu bằng /admin/... hoặc /employer/...)" }',
          '  ]',
          '}',
        ].join('\n');

        const adminContextBlock = [
          `ADMIN_LIVE_SQL_SNAPSHOT:\n${JSON.stringify(liveSnapshot)}`,
          Object.keys(querySpecificEvidence).length > 0
            ? `QUERY_SPECIFIC_EVIDENCE:\n${JSON.stringify(querySpecificEvidence)}`
            : '',
          `CÂU HỎI QUẢN TRỊ VIÊN:\n${cleanMessage}`,
        ]
          .filter(Boolean)
          .join('\n\n');

        let aiResp: { reply: string; suggestedRoutes?: Array<{ label: string; path: string }> };
        try {
          aiResp = await aiService.generateJson<{
            reply: string;
            suggestedRoutes?: Array<{ label: string; path: string }>;
          }>({
            systemPrompt: adminSystemPrompt,
            userPrompt: adminContextBlock,
            history: historyTurns,
            temperature: 0.2,
            maxOutputTokens: 2048,
          });
        } catch (err: any) {
          const status = err instanceof AIError ? err.statusCode : 502;
          const msg = err instanceof AIError ? err.message : 'Dịch vụ AI LLM không phản hồi khi phân tích câu hỏi Admin.';
          res.status(status).json({
            message: msg,
            aiServiceUnavailable: true,
            liveDatabaseSnapshot: liveSnapshot,
          });
          return;
        }

        const userMsg = await AIMessageModel.create({
          conversation_id: conv.id,
          role: 'user',
          content: cleanMessage,
        });

        const assistantMsg = await AIMessageModel.create({
          conversation_id: conv.id,
          role: 'assistant',
          content: aiResp.reply || 'Chưa nhận được phản hồi hợp lệ từ mô hình AI.',
          recommended_job_ids: [],
        });

        const safeRoutes = Array.isArray(aiResp.suggestedRoutes)
          ? aiResp.suggestedRoutes
              .filter((r) => r?.label && typeof r?.path === 'string' && (r.path.startsWith('/admin/') || r.path.startsWith('/employer/')))
              .slice(0, 4)
          : [];

        res.json({
          conversation: conv,
          userMessage: userMsg,
          assistantMessage: {
            ...assistantMsg,
            recommendedJobs: [],
            suggestedRoutes: safeRoutes,
            adminSnapshot: liveSnapshot.overview,
          },
        });
        return;
      }

      // Dedicated Employer Hiring Copilot branch (strictly scoped to Employer's own company)
      if (req.user!.role === 'employer') {
        const company = await CompanyModel.findByUserId(userId);
        if (!company) {
          res.status(400).json({ message: 'Tài khoản nhà tuyển dụng chưa có thông tin công ty để phân tích.' });
          return;
        }

        const { liveCompanySnapshot, querySpecificJobs } = await employerAIService.buildEmployerChatContext(
          company,
          cleanMessage
        );

        const employerSystemPrompt = [
          'Bạn là Trợ lý AI Tuyển dụng dành riêng cho Nhà tuyển dụng (Employer Copilot) tại website Timviec.',
          'Bạn truy vấn số liệu THỰC TẾ của chính doanh nghiệp đang đăng nhập để tư vấn tối ưu tin tuyển dụng, xử lý hồ sơ ứng viên và gợi ý câu hỏi phỏng vấn.',
          'QUY TẮC BẮT BUỘC:',
          '1. CHỈ sử dụng các số liệu và tên vị trí có trong EMPLOYER_LIVE_SQL_SNAPSHOT và QUERY_SPECIFIC_JOBS bên dưới.',
          '2. KHÔNG được bịa số liệu hoặc thông tin doanh nghiệp khác.',
          '3. Trả lời bằng tiếng Việt súc tích, gạch đầu dòng rõ ràng kèm khuyến nghị hành động.',
          '4. Trả về JSON hợp lệ theo schema:',
          '{',
          '  "reply": "string (câu trả lời chi tiết bằng tiếng Việt)",',
          '  "suggestedRoutes": [',
          '    { "label": "string", "path": "string (bắt đầu bằng /employer/...)" }',
          '  ]',
          '}',
        ].join('\n');

        const employerContextBlock = [
          `EMPLOYER_LIVE_SQL_SNAPSHOT:\n${JSON.stringify(liveCompanySnapshot)}`,
          querySpecificJobs.length > 0 ? `QUERY_SPECIFIC_JOBS:\n${JSON.stringify(querySpecificJobs)}` : '',
          `CÂU HỎI NHÀ TUYỂN DỤNG:\n${redactSensitivePII(cleanMessage)}`,
        ]
          .filter(Boolean)
          .join('\n\n');

        let aiResp: { reply: string; suggestedRoutes?: Array<{ label: string; path: string }> };
        try {
          aiResp = await aiService.generateJson<{
            reply: string;
            suggestedRoutes?: Array<{ label: string; path: string }>;
          }>({
            systemPrompt: employerSystemPrompt,
            userPrompt: employerContextBlock,
            history: historyTurns,
            temperature: 0.25,
            maxOutputTokens: 2048,
          });
        } catch (err: any) {
          const status = err instanceof AIError ? err.statusCode : 502;
          const msg = err instanceof AIError ? err.message : 'Dịch vụ AI LLM không phản hồi khi phân tích câu hỏi Nhà tuyển dụng.';
          res.status(status).json({
            message: msg,
            aiServiceUnavailable: true,
            liveCompanySnapshot,
          });
          return;
        }

        const userMsg = await AIMessageModel.create({
          conversation_id: conv.id,
          role: 'user',
          content: cleanMessage,
        });

        const assistantMsg = await AIMessageModel.create({
          conversation_id: conv.id,
          role: 'assistant',
          content: aiResp.reply || 'Xin lỗi, tôi chưa thể tạo phản hồi phù hợp.',
          recommended_job_ids: [],
        });

        const safeRoutes = Array.isArray(aiResp.suggestedRoutes)
          ? aiResp.suggestedRoutes
              .filter((r) => r?.label && typeof r?.path === 'string' && r.path.startsWith('/employer/'))
              .slice(0, 4)
          : [];

        res.json({
          conversation: conv,
          userMessage: userMsg,
          assistantMessage: {
            ...assistantMsg,
            recommendedJobs: [],
            suggestedRoutes: safeRoutes,
          },
        });
        return;
      }

      const [realJobs, profile] = await Promise.all([
        fetchApprovedJobsContext(cleanMessage, 15),
        req.user!.role === 'candidate' ? ProfileModel.findByUserId(userId) : Promise.resolve(undefined),
      ]);

      const candidateProfileBrief = profile
        ? {
            skills: safeParseJson<string[]>(profile.skills, []),
            location: profile.location || '',
          }
        : null;

      const systemPrompt = [
        'Bạn là Trợ lý AI Tuyển dụng & Định hướng Nghề nghiệp của website Timviec.',
        'Bạn hỗ trợ: tư vấn định hướng nghề nghiệp, giải đáp tuyển dụng, tìm kiếm việc làm, giải thích yêu cầu JD, hướng dẫn viết CV, chuẩn bị phỏng vấn và đề xuất kỹ năng cần học.',
        'QUY TẮC BẮT BUỘC:',
        '1. Trả lời bằng tiếng Việt rõ ràng, thân thiện, có cấu trúc gạch đầu dòng dễ đọc.',
        '2. Khi gợi ý việc làm trên hệ thống, CHỈ được giới thiệu công việc thực tế có trong danh sách REAL_JOBS_IN_DB bên dưới. Tuyệt đối KHÔNG tự bịa việc làm hoặc công ty không có trong REAL_JOBS_IN_DB.',
        '3. Nếu không có việc phù hợp trong REAL_JOBS_IN_DB, hãy nói thật với người dùng thay vì bịa.',
        '4. NẾU trong "reply" có nhắc đến bất kỳ công việc nào từ REAL_JOBS_IN_DB, BẮT BUỘC phải copy chính xác "id" (UUID) của các công việc đó vào mảng "recommendedJobIds" để người dùng bấm xem trực tiếp.',
        '5. Trả về JSON hợp lệ theo định dạng:',
        '{',
        '  "reply": "string (nội dung câu trả lời chi tiết bằng tiếng Việt)",',
        '  "recommendedJobIds": ["string (tối đa 4 id lấy chính xác từ REAL_JOBS_IN_DB nếu liên quan câu hỏi, hoặc mảng rỗng [])"]',
        '}',
      ].join('\n');

      const contextBlock = [
        candidateProfileBrief ? `THÔNG TIN KỸ NĂNG NGƯỜI DÙNG: ${JSON.stringify(candidateProfileBrief)}` : '',
        `REAL_JOBS_IN_DB:\n${summarizeJobsForPrompt(realJobs)}`,
        `CÂU HỎI NGƯỜI DÙNG:\n${redactSensitivePII(cleanMessage)}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const aiResp = await aiService.generateJson<{ reply: string; recommendedJobIds?: string[] }>({
        systemPrompt,
        userPrompt: contextBlock,
        history: historyTurns,
        temperature: 0.4,
        maxOutputTokens: 2048,
      });

      const validIdSet = new Set(realJobs.map((j) => j.id));
      let matchedJobIds = Array.from(
        new Set((aiResp.recommendedJobIds || []).filter((id) => validIdSet.has(id)))
      ).slice(0, 4);

      if (matchedJobIds.length === 0 && aiResp.reply) {
        const lowerReply = aiResp.reply.toLowerCase();
        matchedJobIds = realJobs
          .filter((j) => j.title && lowerReply.includes(j.title.toLowerCase()))
          .slice(0, 3)
          .map((j) => j.id);
      }

      const userMsg = await AIMessageModel.create({
        conversation_id: conv.id,
        role: 'user',
        content: cleanMessage,
      });

      const assistantMsg = await AIMessageModel.create({
        conversation_id: conv.id,
        role: 'assistant',
        content: aiResp.reply || 'Xin lỗi, tôi chưa thể tạo phản hồi phù hợp.',
        recommended_job_ids: matchedJobIds,
      });

      const recommendedJobs = realJobs
        .filter((j) => matchedJobIds.includes(j.id))
        .map((j) => ({
          id: j.id,
          title: j.title,
          company_id: j.company_id,
          company_name: j.company_name,
          company_logo: j.company_logo,
          location: j.location,
          salary_min: j.salary_min,
          salary_max: j.salary_max,
          job_type: j.job_type,
        }));

      res.json({
        conversation: conv,
        userMessage: userMsg,
        assistantMessage: {
          ...assistantMsg,
          recommendedJobs,
        },
      });
    } catch (error: any) {
      handleAIError(res, error, 'AI chat error');
    }
  },

  /**
   * Feature 4: AI Mock Interview Coach
   */
  async startInterview(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { roleTitle, industry = 'Công nghệ thông tin', level = 'junior', jobId = null } = req.body;

      let effectiveRole = (roleTitle || '').trim();
      let jobContext = '';
      if (jobId) {
        const job = await JobModel.findById(jobId);
        if (job) {
          effectiveRole = effectiveRole || job.title;
          jobContext = `\nTham chiếu tin tuyển dụng thực tế:\nTiêu đề: ${job.title}\nMô tả: ${job.description}\nYêu cầu: ${job.requirements}`;
        }
      }

      if (!effectiveRole) {
        res.status(400).json({ message: 'Vui lòng chọn hoặc nhập vị trí công việc muốn luyện phỏng vấn.' });
        return;
      }

      const systemPrompt = [
        'Bạn là chuyên gia phỏng vấn kỹ thuật & nhân sự cấp cao tại Timviec.',
        'Hãy thiết kế 5 câu hỏi phỏng vấn thực tế bằng tiếng Việt cho vị trí, ngành nghề và cấp bậc được yêu cầu.',
        'Trả về JSON hợp lệ theo schema:',
        '{',
        '  "questions": [',
        '    {',
        '      "index": 1,',
        '      "question": "string (câu hỏi phỏng vấn)",',
        '      "focus": "string (kỹ năng/năng lực câu hỏi đang kiểm tra)",',
        '      "tip": "string (gợi ý ngắn giúp ứng viên định hướng câu trả lời)"',
        '    }',
        '  ]',
        '}',
      ].join('\n');

      const userPrompt = `Vị trí: ${effectiveRole}\nNgành nghề: ${industry}\nCấp bậc: ${level}${jobContext}`;

      const generated = await aiService.generateJson<{ questions: any[] }>({
        systemPrompt,
        userPrompt,
        temperature: 0.5,
        maxOutputTokens: 2048,
      });

      const questions = (generated.questions || []).slice(0, 6).map((q, idx) => ({
        index: idx + 1,
        question: q.question || '',
        focus: q.focus || '',
        tip: q.tip || '',
      }));

      const session = await AIInterviewModel.create({
        user_id: userId,
        job_id: jobId,
        role_title: effectiveRole,
        industry,
        level,
        questions,
      });

      res.status(201).json({
        session: {
          ...session,
          questions,
          answers: [],
        },
      });
    } catch (error: any) {
      handleAIError(res, error, 'AI start interview error');
    }
  },

  async evaluateInterviewAnswer(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { sessionId } = req.params;
      const { questionIndex, answer } = req.body;
      const cleanAnswer = (answer || '').trim();

      if (!cleanAnswer) {
        res.status(400).json({ message: 'Vui lòng nhập câu trả lời trước khi gửi đánh giá.' });
        return;
      }

      const session = await AIInterviewModel.findByIdAndUser(sessionId, userId);
      if (!session) {
        res.status(404).json({ message: 'Không tìm thấy phiên luyện phỏng vấn.' });
        return;
      }

      const questions = safeParseJson<any[]>(session.questions_json, []);
      const targetQuestion = questions.find((q) => Number(q.index) === Number(questionIndex));
      if (!targetQuestion) {
        res.status(400).json({ message: 'Không tìm thấy câu hỏi tương ứng trong phiên luyện tập.' });
        return;
      }

      const systemPrompt = [
        'Bạn là chuyên gia đánh giá phỏng vấn tại Timviec.',
        'Hãy phân tích câu trả lời của ứng viên dựa trên vị trí, cấp bậc và câu hỏi phỏng vấn.',
        'Trả về JSON hợp lệ bằng tiếng Việt với đầy đủ các trường sau:',
        '{',
        '  "score": number (0-100),',
        '  "relevance": "string (đánh giá mức độ phù hợp với trọng tâm câu hỏi)",',
        '  "missingContent": ["string (các ý/nội dung quan trọng còn thiếu)"],',
        '  "presentation": "string (nhận xét về cấu trúc & cách trình bày)",',
        '  "phrasing": "string (nhận xét về khả năng diễn đạt, từ ngữ chuyên môn)",',
        '  "knowledgeGaps": ["string (những kiến thức cần bổ sung)"],',
        '  "improvedAnswer": "string (câu trả lời mẫu cải thiện chi tiết bằng tiếng Việt)"',
        '}',
      ].join('\n');

      const userPrompt = [
        `Vị trí: ${session.role_title} | Ngành: ${session.industry} | Cấp bậc: ${session.level}`,
        `Câu hỏi #${targetQuestion.index}: ${targetQuestion.question}`,
        `Trọng tâm đánh giá: ${targetQuestion.focus}`,
        `Câu trả lời của ứng viên:\n${redactSensitivePII(cleanAnswer)}`,
      ].join('\n\n');

      const feedback = await aiService.generateJson<any>({
        systemPrompt,
        userPrompt,
        temperature: 0.3,
        maxOutputTokens: 2048,
      });

      const existingAnswers = safeParseJson<any[]>(session.answers_json, []).filter(
        (a) => Number(a.questionIndex) !== Number(questionIndex)
      );

      const entry = {
        questionIndex: Number(questionIndex),
        question: targetQuestion.question,
        answer: cleanAnswer,
        score: Math.max(0, Math.min(100, Math.round(Number(feedback.score) || 0))),
        relevance: feedback.relevance || '',
        missingContent: Array.isArray(feedback.missingContent) ? feedback.missingContent : [],
        presentation: feedback.presentation || '',
        phrasing: feedback.phrasing || '',
        knowledgeGaps: Array.isArray(feedback.knowledgeGaps) ? feedback.knowledgeGaps : [],
        improvedAnswer: feedback.improvedAnswer || '',
        evaluatedAt: new Date().toISOString(),
      };

      const updatedAnswers = [...existingAnswers, entry].sort(
        (a, b) => a.questionIndex - b.questionIndex
      );
      await AIInterviewModel.saveAnswers(session.id, userId, updatedAnswers);

      res.json({ evaluation: entry, answers: updatedAnswers });
    } catch (error: any) {
      handleAIError(res, error, 'AI evaluate interview error');
    }
  },

  async listInterviewSessions(req: AuthRequest, res: Response): Promise<void> {
    try {
      const sessions = await AIInterviewModel.listByUser(req.user!.id, 15);
      res.json({
        data: sessions.map((s) => ({
          id: s.id,
          job_id: s.job_id,
          role_title: s.role_title,
          industry: s.industry,
          level: s.level,
          questions: safeParseJson(s.questions_json, []),
          answers: safeParseJson(s.answers_json, []),
          created_at: s.created_at,
          updated_at: s.updated_at,
        })),
      });
    } catch (error: any) {
      handleAIError(res, error, 'List interview sessions error');
    }
  },

  /**
   * Feature 5A & 5B & 5C: Employer JD Assistant (Generate, Rewrite, Suggest Skills)
   */
  async employerJobAssistant(req: AuthRequest, res: Response): Promise<void> {
    try {
      const {
        mode = 'generate',
        title = '',
        category = '',
        level = 'junior',
        location = '',
        jobType = 'full-time',
        description = '',
        requirements = '',
        keywords = '',
      } = req.body;

      if (!title.trim() && !description.trim()) {
        res.status(400).json({ message: 'Vui lòng nhập tiêu đề hoặc thông tin cơ bản về công việc.' });
        return;
      }

      const modeInstructions: Record<string, string> = {
        generate: 'Tạo mới mô tả công việc (description), yêu cầu ứng viên (requirements) và đề xuất kỹ năng cần thiết từ thông tin đầu vào.',
        rewrite: 'Viết lại nội dung mô tả và yêu cầu tuyển dụng hiện có sao cho mạch lạc, thu hút và chuyên nghiệp hơn, đồng thời gợi ý các kỹ năng cốt lõi.',
        skills: 'Phân tích vị trí & nội dung tuyển dụng để đề xuất danh sách kỹ năng chuyên môn & kỹ năng mềm cần thiết nhất.',
      };

      const systemPrompt = [
        'Bạn là chuyên gia AI hỗ trợ Nhà tuyển dụng xây dựng tin tuyển dụng chuyên nghiệp tại Timviec.',
        modeInstructions[mode] || modeInstructions.generate,
        'TUYỆT ĐỐI tránh ngôn từ phân biệt đối xử theo độ tuổi, giới tính, ngoại hình, vùng miền, tôn giáo hay tình trạng sức khỏe.',
        'Trả về JSON hợp lệ bằng tiếng Việt theo schema:',
        '{',
        '  "description": "string (mô tả trách nhiệm & phúc lợi rõ ràng)",',
        '  "requirements": "string (các gạch đầu dòng yêu cầu năng lực, kỹ năng, kinh nghiệm)",',
        '  "suggestedSkills": ["string (8-12 kỹ năng cốt lõi cần có)"]',
        '}',
      ].join('\n');

      const userPrompt = JSON.stringify({
        mode,
        title,
        category,
        level,
        location,
        jobType,
        keywords,
        currentDescription: description,
        currentRequirements: requirements,
      });

      const result = await aiService.generateJson<{
        description: string;
        requirements: string;
        suggestedSkills: string[];
      }>({ systemPrompt, userPrompt, temperature: 0.45, maxOutputTokens: 2400 });

      res.json({
        description: result.description || description,
        requirements: result.requirements || requirements,
        suggestedSkills: Array.isArray(result.suggestedSkills) ? result.suggestedSkills : [],
      });
    } catch (error: any) {
      handleAIError(res, error, 'Employer JD assistant error');
    }
  },

  /**
   * Feature 5D & 5E & 5F: Employer Candidate Fit Evaluation & CV Summary
   * Strictly decision-support only (never auto-rejects or uses protected attributes).
   */
  async evaluateCandidate(req: AuthRequest, res: Response): Promise<void> {
    try {
      const user = req.user!;
      const { applicationId } = req.body;

      if (!applicationId) {
        res.status(400).json({ message: 'Thiếu mã hồ sơ ứng tuyển (applicationId).' });
        return;
      }

      const application = await ApplicationModel.findByIdWithDetails(applicationId);
      if (!application) {
        res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển.' });
        return;
      }

      // Enforce strict employer ownership / admin authorization
      if (user.role !== 'admin') {
        const company = await CompanyModel.findByUserId(user.id);
        if (!company || company.id !== application.company_id) {
          res.status(403).json({ message: 'Bạn không có quyền đánh giá hồ sơ ứng viên này.' });
          return;
        }
      }

      const result = await employerAIService.evaluateApplicationWithAI(application, user.id);
      res.json(result);
    } catch (error: any) {
      handleAIError(res, error, 'AI evaluate candidate error');
    }
  },

  async getCandidateEvaluation(req: AuthRequest, res: Response): Promise<void> {
    try {
      const user = req.user!;
      const { applicationId } = req.params;

      const application = await ApplicationModel.findByIdWithDetails(applicationId);
      if (!application) {
        res.status(404).json({ message: 'Không tìm thấy đơn ứng tuyển.' });
        return;
      }

      if (user.role !== 'admin') {
        const company = await CompanyModel.findByUserId(user.id);
        if (!company || company.id !== application.company_id) {
          res.status(403).json({ message: 'Bạn không có quyền xem đánh giá của ứng viên này.' });
          return;
        }
      }

      const existing = await AICandidateEvaluationModel.findByApplication(applicationId);
      if (!existing) {
        res.json({ evaluation: null });
        return;
      }

      res.json({
        application_id: applicationId,
        evaluation: safeParseJson(existing.evaluation_json, null),
        updated_at: existing.updated_at,
      });
    } catch (error: any) {
      handleAIError(res, error, 'Get candidate evaluation error');
    }
  },

  /**
   * Employer AI Suite additions (reuses ai_candidate_evaluations & scoped SQL telemetry)
   */
  async employerPrecheckApplications(req: AuthRequest, res: Response): Promise<void> {
    try {
      const applicationIds = Array.isArray(req.body?.applicationIds) ? req.body.applicationIds : [];
      const precheckMap = await employerAIService.precheckApplications(
        applicationIds,
        req.user!.id,
        req.user!.role
      );
      res.json({ precheckMap });
    } catch (error: any) {
      handleAIError(res, error, 'Employer precheck applications error');
    }
  },

  async employerBatchEvaluateApplications(req: AuthRequest, res: Response): Promise<void> {
    try {
      const applicationIds = Array.isArray(req.body?.applicationIds) ? req.body.applicationIds : [];
      const force = Boolean(req.body?.force);
      const result = await employerAIService.batchEvaluateApplications(
        applicationIds,
        req.user!.id,
        req.user!.role,
        force
      );
      res.json(result);
    } catch (error: any) {
      handleAIError(res, error, 'Employer batch evaluate error');
    }
  },

  async employerDraftOutreach(req: AuthRequest, res: Response): Promise<void> {
    try {
      const user = req.user!;
      const { applicationId, tone = 'interview_invite', customNote = '' } = req.body || {};

      if (!applicationId) {
        res.status(400).json({ message: 'Thiếu mã hồ sơ ứng tuyển (applicationId).' });
        return;
      }

      const application = await ApplicationModel.findByIdWithDetails(applicationId);
      if (!application) {
        res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển.' });
        return;
      }

      const company = await CompanyModel.findById(application.company_id);
      if (user.role !== 'admin') {
        const userCompany = await CompanyModel.findByUserId(user.id);
        if (!userCompany || userCompany.id !== application.company_id) {
          res.status(403).json({ message: 'Bạn không có quyền soạn thư cho ứng viên này.' });
          return;
        }
      }

      const validTone: 'interview_invite' | 'polite_reject' | 'follow_up' =
        tone === 'polite_reject' || tone === 'follow_up' ? tone : 'interview_invite';

      const draft = await employerAIService.draftOutreachMessage({
        application,
        companyName: company?.company_name || 'Doanh nghiệp tuyển dụng',
        tone: validTone,
        customNote,
      });

      res.json(draft);
    } catch (error: any) {
      handleAIError(res, error, 'Employer draft outreach error');
    }
  },

  async employerJobInsights(req: AuthRequest, res: Response): Promise<void> {
    try {
      const companyId = req.body?.companyId as string | undefined;
      const company = await resolveEmployerCompany(req.user!.id, req.user!.role, companyId);
      if (!company) {
        res.status(404).json({ message: 'Không tìm thấy thông tin doanh nghiệp để phân tích.' });
        return;
      }

      const insights = await employerAIService.getCompanyOptimizationInsights(company);
      res.json({ insights });
    } catch (error: any) {
      handleAIError(res, error, 'Employer job insights error');
    }
  },

  /**
   * Admin AI 2.1: Instant deterministic precheck for pending jobs queue
   */
  async adminPrecheckJobs(req: AuthRequest, res: Response): Promise<void> {
    try {
      const jobIds = Array.isArray(req.body?.jobIds) ? req.body.jobIds : [];
      const precheckMap = await adminAIService.precheckPendingJobs(jobIds);
      res.json({ precheckMap });
    } catch (error: any) {
      handleAIError(res, error, 'Admin precheck jobs error');
    }
  },

  /**
   * Admin AI 2.1: Deep job moderation analysis + duplicate detection + history
   */
  async adminModerateJob(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { jobId } = req.params;
      const result = await adminAIService.moderateJob(jobId, req.user!.id);
      res.json(result);
    } catch (error: any) {
      handleAIError(res, error, 'Admin moderate job error');
    }
  },

  async adminGetJobModerationHistory(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { jobId } = req.params;
      const history = await AdminAIModel.listHistory({
        analysis_type: 'job_moderation',
        target_id: jobId,
        limit: 10,
      });
      res.json({ data: history });
    } catch (error: any) {
      handleAIError(res, error, 'Admin get job moderation history error');
    }
  },

  /**
   * Admin AI 2.2: Bias-free candidate CV & profile audit
   */
  async adminAuditCandidate(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const result = await adminAIService.auditCandidate(userId, req.user!.id);
      res.json(result);
    } catch (error: any) {
      handleAIError(res, error, 'Admin audit candidate error');
    }
  },

  async adminGetCandidateAuditHistory(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const history = await AdminAIModel.listHistory({
        analysis_type: 'candidate_audit',
        target_id: userId,
        limit: 10,
      });
      res.json({ data: history });
    } catch (error: any) {
      handleAIError(res, error, 'Admin get candidate audit history error');
    }
  },

  /**
   * Admin AI 2.4: Live SQL anomaly alerts & prioritized admin tasks
   */
  async adminGetAlerts(req: AuthRequest, res: Response): Promise<void> {
    try {
      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const report = await adminAIService.getAlertsAndRecommendations(req.user!.id, forceRefresh);
      res.json({ report });
    } catch (error: any) {
      handleAIError(res, error, 'Admin get alerts error');
    }
  },

  async adminGetAlertsHistory(_req: AuthRequest, res: Response): Promise<void> {
    try {
      const history = await AdminAIModel.listHistory({
        analysis_type: 'alerts_briefing',
        limit: 15,
      });
      res.json({ data: history });
    } catch (error: any) {
      handleAIError(res, error, 'Admin get alerts history error');
    }
  },

  /**
   * Admin AI 2.5: Recruitment trends, posting quality, and period-to-period analytics report
   */
  async adminGenerateAnalyticsInsights(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { period, year, month } = req.body || {};
      const result = await adminAIService.generateAnalyticsInsights(
        { period, year, month },
        req.user!.id
      );
      res.json(result);
    } catch (error: any) {
      handleAIError(res, error, 'Admin analytics insights error');
    }
  },

  async adminGetAnalyticsHistory(_req: AuthRequest, res: Response): Promise<void> {
    try {
      const history = await AdminAIModel.listHistory({
        analysis_type: 'analytics_report',
        limit: 15,
      });
      res.json({ data: history });
    } catch (error: any) {
      handleAIError(res, error, 'Admin analytics history error');
    }
  },

  async adminUpdateAnalysisOutcome(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { analysisId } = req.params;
      const { outcomeStatus } = req.body || {};
      if (!outcomeStatus || typeof outcomeStatus !== 'string') {
        res.status(400).json({ message: 'Thiếu trạng thái kết quả (outcomeStatus).' });
        return;
      }
      const updated = await AdminAIModel.updateOutcomeById(analysisId, outcomeStatus);
      if (!updated) {
        res.status(404).json({ message: 'Không tìm thấy bản ghi phân tích.' });
        return;
      }
      res.json({ message: 'Đã cập nhật trạng thái theo dõi phân tích.' });
    } catch (error: any) {
      handleAIError(res, error, 'Update analysis outcome error');
    }
  },
};
