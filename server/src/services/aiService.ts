export class AIError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.name = 'AIError';
    this.statusCode = statusCode;
  }
}

export type AIProvider = 'gemini' | 'openai';

export interface AIChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

interface GenerateOptions {
  systemPrompt: string;
  userPrompt: string;
  history?: AIChatTurn[];
  temperature?: number;
  maxOutputTokens?: number;
  expectJson?: boolean;
  inlineAttachment?: {
    mimeType: string;
    base64Data: string;
  };
}

function getAIConfig(): {
  provider: AIProvider;
  apiKey: string;
  model: string;
  timeoutMs: number;
  baseUrl?: string;
} {
  const rawProvider = (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase();
  const provider: AIProvider = rawProvider === 'openai' ? 'openai' : 'gemini';
  const apiKey = (process.env.AI_API_KEY || '').trim();
  const defaultModel = provider === 'openai' ? 'gpt-4o-mini' : 'gemini-3.5-flash-lite';
  const model = (process.env.AI_MODEL || defaultModel).trim();
  const timeoutMs = Math.max(5000, parseInt(process.env.AI_TIMEOUT_MS || '45000', 10) || 45000);
  const baseUrl = process.env.AI_BASE_URL ? process.env.AI_BASE_URL.trim().replace(/\/+$/, '') : undefined;

  return { provider, apiKey, model, timeoutMs, baseUrl };
}

function assertConfigured(): ReturnType<typeof getAIConfig> {
  const cfg = getAIConfig();
  if (!cfg.apiKey) {
    throw new AIError(
      'Hệ thống AI chưa được cấu hình AI_API_KEY trên máy chủ. Vui lòng thiết lập AI_PROVIDER, AI_MODEL và AI_API_KEY trong server/.env.',
      503
    );
  }
  return cfg;
}

function parseJsonResponse<T>(rawText: string): T {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Attempt extracting outermost JSON object/array if model wrapped prose around JSON
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        // fall through
      }
    }
    throw new AIError('AI trả về định dạng không hợp lệ. Vui lòng thử lại.', 502);
  }
}

async function callGemini(cfg: ReturnType<typeof getAIConfig>, options: GenerateOptions): Promise<string> {
  const host = cfg.baseUrl || 'https://generativelanguage.googleapis.com/v1beta';

  const contents: Array<{ role: 'user' | 'model'; parts: any[] }> = (options.history || []).map((turn) => ({
    role: turn.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: turn.content }],
  }));

  const currentParts: any[] = [{ text: options.userPrompt }];
  if (options.inlineAttachment?.base64Data) {
    currentParts.push({
      inlineData: {
        mimeType: options.inlineAttachment.mimeType,
        data: options.inlineAttachment.base64Data,
      },
    });
  }
  contents.push({ role: 'user', parts: currentParts });

  const body: any = {
    systemInstruction: {
      parts: [{ text: options.systemPrompt }],
    },
    contents,
    generationConfig: {
      temperature: options.temperature ?? 0.35,
      maxOutputTokens: Math.max(4096, options.maxOutputTokens ?? 4096),
      ...(options.expectJson ? { responseMimeType: 'application/json' } : {}),
    },
  };

  const modelsToTry =
    cfg.provider === 'gemini' && !cfg.baseUrl && cfg.model === 'gemini-3.5-flash-lite'
      ? [cfg.model, 'gemini-flash-lite-latest']
      : [cfg.model];

  let lastError: AIError | null = null;

  for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
    const activeModel = modelsToTry[attempt];
    const endpoint = `${host}/models/${encodeURIComponent(activeModel)}:generateContent`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cfg.apiKey,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new AIError('AI API Key không hợp lệ hoặc chưa được cấp quyền. Vui lòng kiểm tra AI_API_KEY.', 502);
        }
        if (response.status === 429) {
          throw new AIError('Dịch vụ AI đang quá tải hoặc hết hạn mức tạm thời. Vui lòng thử lại sau ít phút.', 429);
        }
        if (response.status === 503) {
          lastError = new AIError('Mô hình AI tạm thời đang quá tải. Vui lòng thử lại sau vài giây.', 503);
          if (attempt < modelsToTry.length - 1) {
            await new Promise((r) => setTimeout(r, 800));
            continue;
          }
          throw lastError;
        }
        throw new AIError(`Dịch vụ AI (Gemini) phản hồi lỗi HTTP ${response.status}.`, 502);
      }

      const payload: any = await response.json();
      const text = payload?.candidates?.[0]?.content?.parts
        ?.filter((p: any) => !p?.thought)
        ?.map((p: any) => p?.text || '')
        .join('')
        .trim();

      if (!text) {
        throw new AIError('AI không trả về nội dung phản hồi. Vui lòng thử lại.', 502);
      }
      return text;
    } catch (err: any) {
      if (err instanceof AIError) {
        if (err.statusCode === 503 && attempt < modelsToTry.length - 1) {
          lastError = err;
          continue;
        }
        throw err;
      }
      if (err?.name === 'AbortError') {
        throw new AIError('Yêu cầu AI vượt quá thời gian chờ. Vui lòng thử lại.', 504);
      }
      throw new AIError('Không thể kết nối đến dịch vụ Gemini AI.', 502);
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new AIError('Mô hình AI tạm thời đang quá tải. Vui lòng thử lại sau vài giây.', 503);
}

async function callOpenAI(cfg: ReturnType<typeof getAIConfig>, options: GenerateOptions): Promise<string> {
  if (options.inlineAttachment?.base64Data && !options.inlineAttachment.mimeType.startsWith('image/')) {
    throw new AIError(
      'File PDF dạng ảnh scan yêu cầu provider Gemini hoặc file PDF/DOCX có chứa lớp văn bản.',
      400
    );
  }

  const host = cfg.baseUrl || 'https://api.openai.com/v1';
  const endpoint = `${host}/chat/completions`;

  const messages: any[] = [
    { role: 'system', content: options.systemPrompt },
    ...(options.history || []).map((t) => ({ role: t.role, content: t.content })),
  ];

  if (options.inlineAttachment?.base64Data && options.inlineAttachment.mimeType.startsWith('image/')) {
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: options.userPrompt },
        {
          type: 'image_url',
          image_url: {
            url: `data:${options.inlineAttachment.mimeType};base64,${options.inlineAttachment.base64Data}`,
          },
        },
      ],
    });
  } else {
    messages.push({ role: 'user', content: options.userPrompt });
  }

  const body: any = {
    model: cfg.model,
    messages,
    temperature: options.temperature ?? 0.35,
    max_tokens: options.maxOutputTokens ?? 2048,
    ...(options.expectJson ? { response_format: { type: 'json_object' } } : {}),
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new AIError('OpenAI API Key không hợp lệ hoặc đã hết hạn mức. Vui lòng kiểm tra AI_API_KEY.', 502);
      }
      if (response.status === 429) {
        throw new AIError('Dịch vụ OpenAI đang quá tải hoặc vượt hạn mức. Vui lòng thử lại sau.', 429);
      }
      throw new AIError(`Dịch vụ AI (OpenAI) phản hồi lỗi HTTP ${response.status}.`, 502);
    }

    const payload: any = await response.json();
    const text = payload?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new AIError('AI không trả về nội dung phản hồi. Vui lòng thử lại.', 502);
    }
    return text;
  } catch (err: any) {
    if (err instanceof AIError) throw err;
    if (err?.name === 'AbortError') {
      throw new AIError('Yêu cầu AI vượt quá thời gian chờ. Vui lòng thử lại.', 504);
    }
    throw new AIError('Không thể kết nối đến dịch vụ OpenAI.', 502);
  } finally {
    clearTimeout(timer);
  }
}

export const aiService = {
  getConfigStatus(): { configured: boolean; provider: AIProvider; model: string } {
    const cfg = getAIConfig();
    return {
      configured: Boolean(cfg.apiKey),
      provider: cfg.provider,
      model: cfg.model,
    };
  },

  async generateText(options: Omit<GenerateOptions, 'expectJson'>): Promise<string> {
    const cfg = assertConfigured();
    if (cfg.provider === 'openai') {
      return callOpenAI(cfg, { ...options, expectJson: false });
    }
    return callGemini(cfg, { ...options, expectJson: false });
  },

  async generateJson<T>(options: Omit<GenerateOptions, 'expectJson'>): Promise<T> {
    const cfg = assertConfigured();
    const raw =
      cfg.provider === 'openai'
        ? await callOpenAI(cfg, { ...options, expectJson: true })
        : await callGemini(cfg, { ...options, expectJson: true });
    return parseJsonResponse<T>(raw);
  },
};
