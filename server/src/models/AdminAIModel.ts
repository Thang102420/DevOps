import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database';

export type AdminAIAnalysisType =
  | 'job_moderation'
  | 'candidate_audit'
  | 'alerts_briefing'
  | 'analytics_report';

export interface IAdminAIAnalysisRow {
  id: string;
  analysis_type: AdminAIAnalysisType;
  target_type: string | null;
  target_id: string | null;
  target_label: string | null;
  performed_by: string;
  performed_by_email?: string;
  ai_mode: 'llm' | 'fallback_rules';
  provider: string | null;
  model: string | null;
  score: number | null;
  recommendation: string | null;
  summary: string | null;
  signals_json: string;
  outcome_status: string | null;
  created_at: string;
}

export interface ParsedAdminAIAnalysis<T = any> {
  id: string;
  analysis_type: AdminAIAnalysisType;
  target_type: string | null;
  target_id: string | null;
  target_label: string | null;
  performed_by: string;
  performed_by_email?: string;
  ai_mode: 'llm' | 'fallback_rules';
  provider: string | null;
  model: string | null;
  score: number | null;
  recommendation: string | null;
  summary: string | null;
  result: T;
  outcome_status: string | null;
  created_at: string;
}

function parseRecord<T = any>(row: IAdminAIAnalysisRow): ParsedAdminAIAnalysis<T> {
  let parsed: any = {};
  try {
    parsed = JSON.parse(row.signals_json);
  } catch {
    parsed = {};
  }
  return {
    id: row.id,
    analysis_type: row.analysis_type,
    target_type: row.target_type,
    target_id: row.target_id,
    target_label: row.target_label,
    performed_by: row.performed_by,
    performed_by_email: row.performed_by_email,
    ai_mode: row.ai_mode,
    provider: row.provider,
    model: row.model,
    score: row.score,
    recommendation: row.recommendation,
    summary: row.summary,
    result: parsed as T,
    outcome_status: row.outcome_status,
    created_at: row.created_at,
  };
}

export const AdminAIModel = {
  async create<T = any>(data: {
    analysis_type: AdminAIAnalysisType;
    target_type?: string | null;
    target_id?: string | null;
    target_label?: string | null;
    performed_by: string;
    ai_mode: 'llm' | 'fallback_rules';
    provider?: string | null;
    model?: string | null;
    score?: number | null;
    recommendation?: string | null;
    summary?: string | null;
    result: T;
    outcome_status?: string | null;
  }): Promise<ParsedAdminAIAnalysis<T>> {
    const id = uuidv4();
    await db.run(
      `INSERT INTO dbo.ai_admin_analyses
        (id, analysis_type, target_type, target_id, target_label, performed_by, ai_mode, provider, model, score, recommendation, summary, signals_json, outcome_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.analysis_type,
        data.target_type || null,
        data.target_id || null,
        data.target_label ? data.target_label.slice(0, 250) : null,
        data.performed_by,
        data.ai_mode,
        data.provider || null,
        data.model || null,
        data.score !== undefined && data.score !== null ? Math.round(data.score) : null,
        data.recommendation ? data.recommendation.slice(0, 60) : null,
        data.summary ? data.summary.slice(0, 990) : null,
        JSON.stringify(data.result || {}),
        data.outcome_status || null,
      ]
    );
    const created = await this.findById<T>(id);
    return created!;
  },

  async findById<T = any>(id: string): Promise<ParsedAdminAIAnalysis<T> | undefined> {
    const row = await db.get<IAdminAIAnalysisRow>(
      `SELECT a.*, u.email AS performed_by_email
       FROM dbo.ai_admin_analyses a
       LEFT JOIN dbo.users u ON a.performed_by = u.id
       WHERE a.id = ?`,
      [id]
    );
    return row ? parseRecord<T>(row) : undefined;
  },

  async findLatestByTarget<T = any>(
    analysisType: AdminAIAnalysisType,
    targetId: string | null = null
  ): Promise<ParsedAdminAIAnalysis<T> | undefined> {
    const sql = targetId
      ? `SELECT TOP 1 a.*, u.email AS performed_by_email
         FROM dbo.ai_admin_analyses a
         LEFT JOIN dbo.users u ON a.performed_by = u.id
         WHERE a.analysis_type = ? AND a.target_id = ?
         ORDER BY a.created_at DESC`
      : `SELECT TOP 1 a.*, u.email AS performed_by_email
         FROM dbo.ai_admin_analyses a
         LEFT JOIN dbo.users u ON a.performed_by = u.id
         WHERE a.analysis_type = ? AND a.target_id IS NULL
         ORDER BY a.created_at DESC`;
    const params = targetId ? [analysisType, targetId] : [analysisType];
    const row = await db.get<IAdminAIAnalysisRow>(sql, params);
    return row ? parseRecord<T>(row) : undefined;
  },

  async listHistory<T = any>(params: {
    analysis_type?: AdminAIAnalysisType;
    target_id?: string;
    limit?: number;
  }): Promise<ParsedAdminAIAnalysis<T>[]> {
    const limit = Math.min(Math.max(params.limit || 20, 1), 50);
    const where: string[] = ['1=1'];
    const values: any[] = [limit];

    if (params.analysis_type) {
      where.push('a.analysis_type = ?');
      values.push(params.analysis_type);
    }
    if (params.target_id) {
      where.push('a.target_id = ?');
      values.push(params.target_id);
    }

    const rows = await db.all<IAdminAIAnalysisRow>(
      `SELECT TOP (?) a.*, u.email AS performed_by_email
       FROM dbo.ai_admin_analyses a
       LEFT JOIN dbo.users u ON a.performed_by = u.id
       WHERE ${where.join(' AND ')}
       ORDER BY a.created_at DESC`,
      values
    );
    return rows.map((r) => parseRecord<T>(r));
  },

  async updateOutcomeById(id: string, outcomeStatus: string): Promise<boolean> {
    const res = await db.run(
      'UPDATE dbo.ai_admin_analyses SET outcome_status = ? WHERE id = ?',
      [outcomeStatus.slice(0, 60), id]
    );
    return res.changes > 0;
  },

  async updateLatestOutcomeByTarget(
    analysisType: AdminAIAnalysisType,
    targetId: string,
    outcomeStatus: string
  ): Promise<void> {
    await db.run(
      `UPDATE dbo.ai_admin_analyses
       SET outcome_status = ?
       WHERE id IN (
         SELECT TOP 5 id FROM dbo.ai_admin_analyses
         WHERE analysis_type = ? AND target_id = ? AND (outcome_status IS NULL OR outcome_status = '')
         ORDER BY created_at DESC
       )`,
      [outcomeStatus.slice(0, 60), analysisType, targetId]
    );
  },
};
